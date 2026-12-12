// npm run clip <project> <url> [-- --name nature --quote "the key sentence" --selector "article header" --width 900]
// Captures a source for the source-clip piece: a screenshot of the headline block of an article (or of a post), saved to
// projects/<project>/sources/<name>.png, with <name>.json beside it recording where every word is. A storyboard can then
// mark a passage by quoting it ({"quotes": [{"text": "…"}]}), and this tool prints the boxes for the quotes it is given.
//   --name      file name (default: from the site's name)
//   --selector  CSS selector of the block to capture (default: the headline with its standfirst; a post: the post)
//   --quote     a passage to find (repeatable): prints its boxes, one per line of text, ready for "marks"
//   --width     page width in CSS pixels (default 900); --scale device pixels per CSS pixel (default 2)
//   --wait      seconds to let the page settle (default 3); --max-height of the capture in CSS pixels (default 900)
// Only the page you name is opened, with no login: a page behind a login or a paywall is captured as a visitor sees it.
// A link to a post on X is opened as its public embed. Keep the source's name on screen ("label" on the piece).
import {spawn} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {browserBinary, root} from './tools.mjs';
import {quoteMarks} from '../library/_shared/quote-marks.js';
import {guardBrowser, guardPage, refusal} from './net-guard.mjs';

const args = process.argv.slice(2), flags = {quote: []}, rest = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (!a.startsWith('--')) { rest.push(a); continue; }
  const key = a.slice(2), value = args[++i];
  if (value === undefined) fail(`--${key} needs a value.`);
  if (key === 'quote') flags.quote.push(value); else flags[key] = value;
}
const [project, address] = rest;
if (!project || !address) fail('Usage: npm run clip <project> <url> [-- --name <name> --quote "<passage>" --selector "<css>"]');
if (!/^[a-z0-9-]+$/.test(project) || !existsSync(join(root, 'projects', project))) fail(`No project "${project}" in projects/.`);
let url; try { url = new URL(address); } catch { fail(`Not a web address: ${address}`); }
if (!/^https?:$/.test(url.protocol)) fail('Only http and https addresses can be captured.');
{ const why = await refusal(url.href); if (why) fail(`${url.host} cannot be captured: ${why}. Only pages on the internet can.`); }
const post = /^(?:www\.|mobile\.)?(?:x|twitter)\.com$/.test(url.hostname) && /\/status\/(\d+)/.exec(url.pathname);
const open = post ? `https://platform.twitter.com/embed/Tweet.html?id=${post[1]}&theme=light&dnt=true` : url.href;
const site = url.hostname.replace(/^www\./, ''), name = (flags.name ?? (post ? `x-${url.pathname.split('/')[1]}` : site.split('.').slice(-2, -1)[0])).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
const width = Number(flags.width ?? (post ? 620 : 900)), scale = Number(flags.scale ?? 2), wait = Number(flags.wait ?? 3) * 1000, maxHeight = Number(flags['max-height'] ?? 900);

function fail(message) { console.error(message); process.exit(1); }

// What runs in the page: clear what floats over the article (banners, sticky bars), pick the block, list its words.
const inPage = `(async (selector, maxHeight, post) => {
  for (const el of [...document.querySelectorAll('body *')]) {
    const s = getComputedStyle(el);
    if ((s.position === 'fixed' || s.position === 'sticky') && el.offsetHeight > 0) el.style.setProperty('display', 'none', 'important');
  }
  for (const el of [document.documentElement, document.body]) { el.style.setProperty('overflow', 'visible', 'important'); el.style.setProperty('position', 'static', 'important'); }
  await new Promise(r => setTimeout(r, 300));
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 40 && r.height > 10 && getComputedStyle(el).visibility !== 'hidden'; };
  let box;
  if (selector) {
    const els = [...document.querySelectorAll(selector)].filter(visible);
    if (!els.length) return {error: 'Nothing on the page matches ' + selector};
    const rs = els.slice(0, 6).map(e => e.getBoundingClientRect());
    box = {left: Math.min(...rs.map(r => r.left)), top: Math.min(...rs.map(r => r.top)), right: Math.max(...rs.map(r => r.right)), bottom: Math.max(...rs.map(r => r.bottom))};
  } else if (post) {
    const el = document.querySelector('article') ?? document.body.firstElementChild, r = el.getBoundingClientRect();
    box = {left: r.left, top: r.top, right: r.right, bottom: r.bottom};
  } else {
    const h1 = [...document.querySelectorAll('h1')].filter(visible).sort((a, b) => parseFloat(getComputedStyle(b).fontSize) - parseFloat(getComputedStyle(a).fontSize))[0];
    if (!h1) return {error: 'No headline (h1) found. Name the block with --selector.'};
    const r = h1.getBoundingClientRect(); box = {left: r.left, top: r.top, right: r.right, bottom: r.bottom};
    // the standfirst: the first paragraph-like block that starts just under the headline; the kicker or date: just above it
    const ownText = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').length;      // any block that holds words itself
    const near = [...document.querySelectorAll('body *')].filter(e => !/^(SCRIPT|STYLE|NOSCRIPT|BUTTON|NAV)$/.test(e.tagName) && !e.closest('nav, button, aside') && ownText(e) >= 4 && visible(e)).map(e => [e, e.getBoundingClientRect()]);
    for (let pass = 0; pass < 2; pass++) {      // the standfirst, then at most one more line under it (a second paragraph of it, or the byline)
      const under = near.filter(([e, q]) => !h1.contains(e) && q.top >= box.bottom - 4 && q.top < box.bottom + (pass ? 40 : 90) && q.height > 14 && q.height < 400).sort((a, b) => b[1].bottom - a[1].bottom)[0];
      if (!under) break;
      box.bottom = under[1].bottom; box.left = Math.min(box.left, under[1].left); box.right = Math.max(box.right, under[1].right);
    }
    const over = near.filter(([e, q]) => !h1.contains(e) && q.bottom <= r.top + 4 && q.bottom > r.top - 70 && q.height < 80).sort((a, b) => b[1].bottom - a[1].bottom)[0];
    if (over) { box.top = over[1].top; box.left = Math.min(box.left, over[1].left); }
  }
  const pad = post ? 0 : 28, sx = scrollX, sy = scrollY;
  const x = Math.max(0, box.left + sx - pad), y = Math.max(0, box.top + sy - pad), w = Math.min(document.documentElement.scrollWidth - x, box.right - box.left + 2 * pad), h = Math.min(maxHeight, box.bottom - box.top + 2 * pad);
  // every word inside the block, with its box
  const words = [], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const parent = n.parentElement; if (!parent || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName)) continue;
    const s = getComputedStyle(parent); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) continue;
    for (const m of n.textContent.matchAll(/\\S+/g)) {
      range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      const q = range.getBoundingClientRect(); if (q.width < 1 || q.height < 1) continue;
      const wx = q.left + sx - x, wy = q.top + sy - y;
      if (wx < -1 || wy < -1 || wx + q.width > w + 1 || wy + q.height > h + 1) continue;
      words.push({text: m[0], x: wx, y: wy, width: q.width, height: q.height});
    }
  }
  return {x, y, width: w, height: h, words, title: document.title};
})(${JSON.stringify(flags.selector ?? null)}, ${maxHeight}, ${Boolean(post)})`;

const profile = mkdtempSync(join(tmpdir(), 'contentskills-clip-')), guard = await guardBrowser();
const chrome = spawn(browserBinary(), ['--headless', '--remote-debugging-port=0', '--hide-scrollbars', '--no-first-run', ...guard.flags, `--user-data-dir=${profile}`,
  '--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
const close = async () => { chrome.kill(); await new Promise(r => chrome.exitCode === null ? chrome.once('exit', r) : r()); guard.close(); try { rmSync(profile, {recursive: true, force: true, maxRetries: 10, retryDelay: 200}); } catch {} };
try {
  let late;      // cleared once Chrome answers, so the timer does not keep the script alive after a short capture
  const wsUrl = await new Promise((ok, bad) => {
    let log = '';
    chrome.stderr.on('data', chunk => { log += chunk; const m = /DevTools listening on (ws:\/\/\S+)/.exec(log); if (m) ok(m[1]); });
    chrome.on('exit', () => bad(Error('Chrome exited before it was ready.')));
    late = setTimeout(() => bad(Error('Chrome did not start within 20s')), 20000);
  }).finally(() => clearTimeout(late));
  const socket = new WebSocket(wsUrl), pending = new Map(); let nextId = 0;
  await new Promise((ok, bad) => { socket.onopen = ok; socket.onerror = () => bad(Error('Could not connect to Chrome')); });
  const listeners = [];
  socket.onmessage = event => { const message = JSON.parse(event.data), waiter = pending.get(message.id); if (message.method) for (const listener of listeners) listener(message); if (!waiter) return; pending.delete(message.id); message.error ? waiter.bad(Error(message.error.message)) : waiter.ok(message.result); };
  const send = (method, params = {}, sessionId) => new Promise((ok, bad) => { const id = ++nextId; pending.set(id, {ok, bad}); socket.send(JSON.stringify({id, method, params, sessionId})); });
  const {targetId} = await send('Target.createTarget', {url: 'about:blank'}), {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
  const page = (method, params) => send(method, params, sessionId);
  await page('Emulation.setDeviceMetricsOverride', {width, height: 1400, deviceScaleFactor: scale, mobile: false});
  await page('Page.enable');
  // The address was checked once above; a redirect, or anything the page loads, is checked again on the way.
  await guardPage(page, listener => listeners.push(listener), {log: message => console.error(message)});
  await page('Page.navigate', {url: open});
  await new Promise(r => setTimeout(r, wait));
  const {result, exceptionDetails} = await page('Runtime.evaluate', {expression: inPage, awaitPromise: true, returnByValue: true});
  if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
  const got = result.value;
  if (got.error) throw Error(got.error);
  if (got.width < 80 || got.height < 40) throw Error('The block found is too small to be the article. Name it with --selector.');
  const shot = await page('Page.captureScreenshot', {format: 'png', captureBeyondViewport: true, clip: {x: got.x, y: got.y, width: got.width, height: got.height, scale: 1}});
  socket.close();
  const dir = join(root, 'projects', project, 'sources'); mkdirSync(dir, {recursive: true});
  const words = got.words.map(w => ({text: w.text, x: Math.round(w.x * scale), y: Math.round(w.y * scale), width: Math.round(w.width * scale), height: Math.round(w.height * scale)}));
  const size = {width: Math.round(got.width * scale), height: Math.round(got.height * scale)};
  const quotes = flags.quote.map(text => ({text, marks: quoteMarks(words, text)}));
  writeFileSync(join(dir, name + '.png'), Buffer.from(shot.data, 'base64'));
  writeFileSync(join(dir, name + '.json'), JSON.stringify({url: url.href, site, title: got.title, captured: new Date().toISOString(), ...size, scale, words, ...(quotes.length ? {quotes} : {})}, null, 1) + '\n');
  console.log(`Captured ${site}: projects/${project}/sources/${name}.png (${size.width}×${size.height}, ${words.length} words)`);
  console.log(`In a storyboard: {"piece": "overlays/source-clip", "props": {"src": "/projects/${project}/sources/${name}.png", "label": "${post ? 'X' : site}", "quotes": [{"text": "…", "at": 0.6}]}}`);
  for (const q of quotes) console.log(q.marks.length ? `"${q.text}"\n  "marks": ${JSON.stringify(q.marks.map(m => ({...m, at: .6, style: 'marker'})))}` : `"${q.text}": NOT FOUND on the captured block (check the wording, or capture a larger block with --selector).`);
  if (!words.length) console.log('No words were found in the block: the page may be an image, or blocked. Look at the picture before using it.');
} catch (error) { console.error(`Could not capture ${address}: ${error.message}`); process.exitCode = 1; } finally { await close(); }
