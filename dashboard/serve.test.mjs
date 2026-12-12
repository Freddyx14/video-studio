// Tests for serve.mjs, the page server every render starts — run with: node --test dashboard/serve.test.mjs
// It must only read: a page it serves may draw text someone else wrote, so no request may change a file or start a program.
import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {request} from 'node:http';
import {readFileSync, readdirSync, existsSync, mkdirSync, symlinkSync, rmSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {start} from './serve.mjs';
import {themePath} from '../library/_shared/themes.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let server, base;
before(async () => { ({server} = await start(0)); base = `http://127.0.0.1:${server.address().port}`; });
after(() => server.close());

const snapshot = () => existsSync(join(root, 'projects')) ? readdirSync(join(root, 'projects'), {recursive: true}).sort().join('\n') : '';

test('every request that used to write is refused, from any origin, and changes nothing', async () => {
  const before = snapshot();
  const writes = [
    ['POST', '/api/projects/p/review/marks'], ['PATCH', '/api/projects/p/review/marks/m1'], ['DELETE', '/api/projects/p/review/marks/m1'],
    ['POST', '/api/projects/p/review/marks/m1/apply'], ['POST', '/api/projects/p/apply'], ['POST', '/api/projects/p/review/undo'],
    ['POST', '/api/projects/p/review/shots'], ['POST', '/api/projects/p/thumbnails'], ['POST', '/api/projects/p/trim'],
    ['POST', '/api/projects/p/approve'], ['POST', '/api/projects/p/make'], ['POST', '/api/projects/p/final'], ['DELETE', '/api/projects/p/final'],
    ['POST', '/api/projects/p/shots/s/candidates/0'], ['PUT', '/library/_shared/stage.html'], ['POST', '/pipeline/draft/'],
  ];
  for (const origin of [undefined, 'http://localhost:9999', 'http://127.0.0.1:5173']) {
    for (const [method, path] of writes) {
      const headers = {'content-type': 'text/plain', ...(origin ? {origin} : {})};
      const response = await fetch(base + path, {method, headers, body: method === 'DELETE' ? undefined : '{"note": "x", "pick": true}'});
      assert.equal(response.status, 405, `${method} ${path} from ${origin ?? 'no origin'}`);
    }
  }
  assert.equal(snapshot(), before);
});

test('the pages still read settings, projects and whoami', async () => {
  const settings = await (await fetch(`${base}/api/settings`)).json();
  assert.ok(settings.me, 'settings has "me"');
  assert.ok(Array.isArray(await (await fetch(`${base}/api/projects`)).json()));
  assert.equal((await (await fetch(`${base}/api/whoami`)).json()).root, root);
});

test('a page of the library runs only its own script: the policy names its inline script and allows no other inline code', async () => {
  const response = await fetch(`${base}/library/_shared/stage.html`);
  const policy = response.headers.get('content-security-policy') ?? '';
  const script = /script-src ([^;]*)/.exec(policy)?.[1] ?? '';
  assert.ok(script.split(' ').includes("'self'"));
  assert.ok(!script.includes("'unsafe-inline'") && !/(^| )(https?:|\*)( |$)/.test(script), `script-src is strict: ${script}`);
  const html = readFileSync(join(root, 'library/_shared/stage.html'), 'utf8');
  const inline = /<script type="module">([\s\S]*?)<\/script>/.exec(html)[1];
  assert.ok(script.includes(`'sha256-${createHash('sha256').update(inline).digest('base64')}'`), 'its own inline script is allowed by hash');
  assert.match(policy, /object-src 'none'/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
});

test('a page from a folder of files (not code) is served sandboxed, with no script', async () => {
  const response = await fetch(`${base}/gallery/README.md`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-security-policy') ?? '', /^sandbox; default-src 'none'/);
});

test('files outside the served folders and dotfiles stay forbidden; another host is refused', async () => {
  for (const path of ['/package.json', '/settings/defaults.json', '/library/../package.json', '/library/.hidden', '/%2e%2e/package.json'])
    assert.ok([403, 404].includes((await fetch(base + path)).status), path);
  // fetch() keeps its own Host header, so ask the way a rebound DNS name would reach it
  const status = await new Promise((ok, bad) => request(`${base}/api/whoami`, {headers: {host: 'evil.example'}}, response => { response.resume(); ok(response.statusCode); }).on('error', bad).end());
  assert.equal(status, 403);
});

test('a link inside a served folder that leads out of it is not followed', async () => {
  const outside = mkdtempSync(join(tmpdir(), 'serve-outside-')), dir = join(root, 'projects', 'zz-link-test');
  writeFileSync(join(outside, 'secret.txt'), 'not for pages');
  mkdirSync(dir, {recursive: true});
  try {
    symlinkSync(join(outside, 'secret.txt'), join(dir, 'secret.txt'));
    symlinkSync(outside, join(dir, 'out'));
    for (const path of ['/projects/zz-link-test/secret.txt', '/projects/zz-link-test/out/secret.txt']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 403, path);
      assert.ok(!(await response.text()).includes('not for pages'), path);
    }
  } finally {
    rmSync(dir, {recursive: true, force: true}); rmSync(outside, {recursive: true, force: true});
  }
});

test('a theme is only a plain name, so a page cannot be pointed at another folder', () => {
  assert.equal(themePath('minimal'), 'themes/minimal');
  assert.equal(themePath('lines-of-light'), 'themes/lines-of-light');
  assert.equal(themePath('ui/claude'), 'ui/claude');
  for (const bad of ['../../projects/x', 'ui/../../projects/x', 'minimal/../../projects', 'ui/a/b', '', 'Minimal', '-x', 'a?b', 'a#b', '/abs', 'a\\b'])
    assert.throws(() => themePath(bad), /is not a theme name/, bad);
});
