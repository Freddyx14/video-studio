import {themeFile} from './tools.mjs';
import {fileURLToPath} from 'node:url';
// npm run theme:test -- <theme ...|all> [--script script.txt] [--voice] [--stills] [--make]
//
// "Turn this script into a video in that style", as one command, for the classic themes (the ones that share the
// 19 title-card pieces). It writes projects/trial-<theme>/storyboard.json from a plain script (one spoken line per
// shot), runs `check`, and optionally `voice` (free local narration), `stills` (a frame of every candidate) and
// `make` (needs approval; `--make` approves the TRIAL project itself, never anything else).
// Reel looks (collage) have their own world pieces and workflow (see their skills); this script skips them and says so.
//
// The script file is plain text: one line per shot, blank lines ignored. Default: a 5-line sample.
import fs from 'node:fs'; import path from 'node:path'; import {spawnSync} from 'node:child_process';

const here = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2), flag = n => args.includes(`--${n}`);
const opt = n => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : null; };
const targets = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--script');
const DEFAULT = ['New series. Ship it this week.', 'Fast beats perfect, because perfect never ships.', 'Three moves. Pick one idea, cut it short, post it daily.', 'Seven posts in seven days changes everything.', 'Follow for episode two.'];
const lines = (opt('script') ? fs.readFileSync(opt('script'), 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean) : DEFAULT);

const themesDir = path.join(here, 'library/themes');
const rd = f => { const c = JSON.parse(fs.readFileSync(f, 'utf8')); return c.items || c; };
const all = JSON.parse(fs.readFileSync(path.join(themesDir, 'index.json'), 'utf8'));
const themes = !targets.length || targets.includes('all') ? all : targets;
const half = s => { const w = s.replace(/[.!?]+$/, '').split(/\s+/), k = Math.ceil(w.length / 2); return [w.slice(0, k).join(' '), w.slice(k).join(' ') || w[0]]; };
const keyWord = s => s.replace(/[^\w\s]/g, '').split(/\s+/).sort((a, b) => b.length - a.length)[0] || '';
const piece = (id, props) => ({background: {piece: `text/${id}`, props}, status: 'usable'});

function candidates(line, i, n, has) {
  const [a, b] = half(line), out = [];
  if (i === n - 1 && has('end-card')) out.push(piece('end-card', {lines: [a.toUpperCase(), b.toUpperCase()], action: line}));
  else if (i === 0 && has('headline-slam')) out.push(piece('headline-slam', {lines: [a.toUpperCase(), b.toUpperCase()], kicker: 'NEW SERIES', note: line, foot: ''}));
  if (/\d/.test(line) && has('big-number')) out.push(piece('big-number', {value: (line.match(/\d+/) || ['1'])[0], label: line, kicker: ''}));
  const st = has('statement') ? 'statement' : has('ring-statement') ? 'ring-statement' : null;
  if (st) out.push(piece(st, {statement: line.replace(/[.]$/, ''), emphasis: [keyWord(line).toUpperCase()], tag: '', foot: ''}));
  if (has('quote-card')) out.push(piece('quote-card', {quote: line.replace(/[.]$/, ''), by: 'THE RULE', role: ''}));
  if (has('split-stack')) out.push(piece('split-stack', {top: a.toUpperCase(), bottom: b.toUpperCase(), caption: line, note: ''}));
  return out.slice(0, 3);
}

// Each step is the pipeline's own script, started with this Node: the run folder that npm run theme:test works in has no
// npm scripts of its own, and nothing here goes through a shell.
const step = (script, ...a) => spawnSync(process.execPath, [path.join(here, 'pipeline', `${script}.mjs`), ...a], {cwd: here, encoding: 'utf8', env: {...process.env, PYTHONUTF8: '1'}});
/** Why a step failed, in its own words: the problems or failed checks it listed, or else its last lines. */
function why(r) {
  const lines = text => (text ?? '').split('\n').map(l => l.trim()).filter(l => l && !/^\(node:\d+\)|^\(Use `node --trace/.test(l));   // not Node's own warnings
  const out = lines(r.stdout), err = lines(r.stderr), short = l => l.length > 240 ? l.slice(0, 240) + '…' : l;
  const listed = [...out, ...err].filter(l => l.startsWith('- ') || /^FAIL\b/.test(l));
  return (listed.length ? listed.slice(0, 2) : (err.length ? err : out).slice(-2)).map(short).join(' | ') || r.error?.message || `it stopped with status ${r.status}`;
}
// Shot videos have no person, so the theme's footage-oriented default caption can sit in the middle of the cards; these themes name one that sits low.
const SHOT_CAPTIONS = {editorial: 'column'};
const rows = [];
for (const t of themes) {
  const tdir = path.join(themesDir, t);
  if (!/^[a-z0-9-]+$/.test(t) || !fs.existsSync(path.join(tdir, 'theme.json'))) { process.exitCode = 1; rows.push([t, 'no such theme']); continue; }
  const textDir = path.join(tdir, 'text/pieces');
  const has = id => fs.existsSync(themeFile(path.join(textDir, `${id}.js`)));
  if (!has('headline-slam') || !(has('statement') || has('ring-statement'))) { rows.push([t, 'skipped: reel look (use its own skill)']); continue; }
  const trans = fs.existsSync(path.join(tdir, 'transitions/catalog.json')) ? rd(path.join(tdir, 'transitions/catalog.json')).map(x => x.id) : [];
  const caps = fs.existsSync(path.join(tdir, 'captions/catalog.json')) ? rd(path.join(tdir, 'captions/catalog.json')).map(x => x.id) : [];
  const shots = lines.map((line, i) => ({id: `s${i + 1}`, narration: line, ...(i && trans.length ? {transition: {name: trans[(i - 1) % Math.min(4, trans.length)], seconds: .6}} : {}), candidates: candidates(line, i, lines.length, has)}));
  // The trial is title cards only, on purpose (it tries the theme's text pieces): "visuals": "minimal" says so to the check.
  const sb = {title: `Theme test: ${t}`, theme: t, visuals: 'minimal', format: {width: 1080, height: 1920, fps: 30}, captions: SHOT_CAPTIONS[t] || caps[0] || 'subtitle', captionPlacement: 'fixed', voice: opt('script') ? {provider: 'kokoro', speed: 1.0} : {provider: 'kokoro', language: 'en', voice: 'af_heart', speed: 1.0}, shots};
  const name = `trial-${t}`, pdir = path.join(here, 'projects', name);
  fs.mkdirSync(pdir, {recursive: true}); fs.writeFileSync(path.join(pdir, 'storyboard.json'), JSON.stringify(sb, null, 2) + '\n');
  const steps = [];
  let r = step('check', name); steps.push(r.status === 0 ? 'check ok' : 'CHECK FAIL: ' + why(r));
  if (r.status === 0 && flag('voice')) { r = step('voice', name); steps.push(r.status === 0 ? 'voice ok' : 'VOICE FAIL: ' + why(r)); }
  if (r.status === 0 && flag('stills')) { r = step('stills', name); steps.push(r.status === 0 ? 'stills ok (projects/' + name + '/out/review)' : 'STILLS FAIL: ' + why(r)); }
  if (r.status === 0 && flag('make')) {
    r = step('approve', name);
    if (r.status !== 0) steps.push('APPROVE FAIL: ' + why(r));
  }
  if (r.status === 0 && flag('make')) { r = step('make', name); steps.push(r.status === 0 ? `made projects/${name}/out/cut.mp4` : 'MAKE FAIL: ' + why(r)); }
  if (r.status !== 0) process.exitCode = 1;
  rows.push([t, steps.join(' · ')]);
}
console.log('\nTheme test results'); for (const [t, s] of rows) console.log(`  ${t.padEnd(18)} ${s}`);
console.log(`\nEach trial is in projects/trial-<theme>/: its storyboard.json, and out/ for the frames and the video.`);

