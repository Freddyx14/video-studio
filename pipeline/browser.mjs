// A headless Chrome page showing a project's rough draft, driven over the DevTools protocol.
// Used by the combiner (every frame) and the stills tool (one frame per candidate).
import {spawn} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {start} from '../dashboard/serve.mjs';
import {guardBrowser, guardPage} from './net-guard.mjs';
import {browserBinary} from './tools.mjs';

/**
 * @returns {evaluate(js), screenshot() -> Buffer (JPEG, or PNG with alpha when `transparent`), close()}
 * The page is the draft player in render mode: window.draft.seek(t) and window.draft.view(shot, n).
 */
export async function openDraft(project, {width, height, scale = 1, cut = 'all', transparent = false, captions = undefined}) {
  const {server, port} = await start(0), guard = await guardBrowser({ownPort: port});
  const profile = mkdtempSync(join(tmpdir(), 'faceless-chrome-'));
  const chrome = spawn(browserBinary(), ['--headless', '--remote-debugging-port=0', '--hide-scrollbars', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', ...guard.flags, `--user-data-dir=${profile}`, 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
  const close = async () => {
    server.close(); server.closeAllConnections?.();      // do not wait for the browser's idle connections to time out
    chrome.kill(); await new Promise(r => chrome.exitCode === null ? chrome.once('exit', r) : r());
    guard.close();
    try {
      rmSync(profile, {recursive: true, force: true, maxRetries: 10, retryDelay: 200});
    } catch (error) {
      console.warn(`Could not remove temporary Chrome profile: ${error.message}`);
    }
  };
  try {
    let late;      // cleared once Chrome answers: a timer left running keeps the whole script alive for its 20 s after the work is done
    const wsUrl = await new Promise((ok, bad) => {
      let log = '';
      chrome.stderr.on('data', chunk => { log += chunk; const m = /DevTools listening on (ws:\/\/\S+)/.exec(log); if (m) ok(m[1]); });
      chrome.on('exit', () => bad(Error('Chrome exited before it was ready:\n' + log)));
      late = setTimeout(() => bad(Error('Chrome did not start within 20s')), 20000);
    }).finally(() => clearTimeout(late));
    const socket = new WebSocket(wsUrl), pending = new Map();
    let nextId = 0;
    await new Promise((ok, bad) => { socket.onopen = ok; socket.onerror = () => bad(Error('Could not connect to Chrome')); });
    const errors = [], listeners = [];      // uncaught errors on the page, reported if it never gets ready; who hears the page's events
    socket.onmessage = event => {
      const message = JSON.parse(event.data), waiter = pending.get(message.id);
      if (message.method === 'Runtime.exceptionThrown') { const d = message.params.exceptionDetails; errors.push(d.exception?.description ?? d.text); }
      if (message.method) for (const listener of listeners) listener(message);
      if (!waiter) return;
      pending.delete(message.id);
      message.error ? waiter.bad(Error(message.error.message)) : waiter.ok(message.result);
    };
    // Every command has a limit: a page that stops answering (a dialog, an endless loop) fails the render instead of hanging it.
    const send = (method, params = {}, sessionId) => new Promise((ok, bad) => {
      const id = ++nextId, timer = setTimeout(() => { pending.delete(id); bad(Error(`Chrome did not answer ${method} within 120 s.`)); }, 120_000);
      pending.set(id, {ok: value => { clearTimeout(timer); ok(value); }, bad: error => { clearTimeout(timer); bad(error); }});
      socket.send(JSON.stringify({id, method, params, sessionId}));
    });
    const {targetId} = await send('Target.createTarget', {url: 'about:blank'});
    const {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
    const page = (method, params) => send(method, params, sessionId);
    const evaluate = async expression => {
      const {result, exceptionDetails} = await page('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
      if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    };
    await page('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: scale, mobile: false});
    if (transparent) await page('Emulation.setDefaultBackgroundColorOverride', {color: {r: 0, g: 0, b: 0, a: 0}});
    await page('Runtime.enable');
    // A page that opens an alert, confirm or prompt would stop answering: each is dismissed at once.
    await page('Page.enable');
    listeners.push(message => { if (message.method === 'Page.javascriptDialogOpening') page('Page.handleJavaScriptDialog', {accept: false}).catch(() => {}); });
    // The page may load this render's own server and the internet, never another address on this computer or the local network.
    await guardPage(page, listener => listeners.push(listener), {allow: [`http://127.0.0.1:${port}`]});
    await page('Page.navigate', {url: `http://127.0.0.1:${port}/pipeline/draft/?project=${project}&render=1&cut=${cut}${captions === 'off' ? '&captions=off' : ''}`});
    for (let tries = 0; !(await evaluate('window.__ready === true')); tries++) {
      if (errors.length) throw Error(`The draft failed to load: ${errors[0]}`);
      if (tries > 150) throw Error('The draft did not finish loading within 30s.');
      await new Promise(r => setTimeout(r, 200));
    }
    const screenshot = async () => Buffer.from((await page('Page.captureScreenshot', transparent ? {format: 'png'} : {format: 'jpeg', quality: 92})).data, 'base64');
    return {evaluate, screenshot, close: async () => { socket.close(); await close(); }};
  } catch (error) { await close(); throw error; }
}
