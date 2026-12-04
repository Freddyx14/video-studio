import {fileURLToPath} from 'node:url';
// npm run check-theme [theme ...]   Structure check for theme folders (see library/themes/BUILDING-A-THEME.md).
// Reel looks (theme.json "reel": true) only need the single world kit, so piece-count minimums are skipped for them.
// So are they for a starter ("starter": true, the empty theme a from-scratch theme begins as), which also needs no demo.
import fs from 'node:fs'; import path from 'node:path';
const root = fileURLToPath(new URL('../library/themes/', import.meta.url));
const all = JSON.parse(fs.readFileSync(path.join(root, 'index.json'), 'utf8'));
const wanted = process.argv.slice(2).filter(a => !a.startsWith('-')), themes = wanted.length ? wanted : all;
const MIN = {overlays: 12, text: 19, effects: 6, transitions: 8, fonts: 10, captions: 5, d3: 10, three: 6, lottie: 10};
const count = (d, ext) => { if (!fs.existsSync(d)) return -1; let n = 0; const w = p => { for (const f of fs.readdirSync(p, {withFileTypes: true})) { const q = path.join(p, f.name); if (f.isDirectory()) w(q); else if (!ext || f.name.endsWith(ext)) n++; } }; w(d); return n; };
let bad = 0;
for (const t of themes) {
  const b = path.join(root, t), issues = [], th = fs.existsSync(`${b}/theme.json`) ? JSON.parse(fs.readFileSync(`${b}/theme.json`, 'utf8')) : null;
  if (!th) { console.log(`FAIL ${t}: no theme.json`); bad++; continue; }
  if (!th.colors || !Object.keys(th.colors).length) issues.push('theme.json has no colors');
  if (!th.fonts || !Object.keys(th.fonts).length) issues.push('theme.json has no fonts');
  const kit = ['kit.js', 'hud.js'].find(f => fs.existsSync(`${b}/${f}`)); if (!kit) issues.push('no kit.js (or hud.js)');
  else if (!/theme\.json/.test(fs.readFileSync(`${b}/${kit}`, 'utf8'))) issues.push(`${kit} does not read theme.json (hard-coded palette?)`);
  if (!fs.existsSync(`${b}/RULES.md`)) issues.push('no RULES.md');
  if (fs.existsSync(`${b}/tokens.json`) || fs.existsSync(`${b}/sync-tokens.mjs`)) issues.push('leftover tokens.json / sync-tokens.mjs (theme.json is the only source)');
  if (!th.reel && !th.starter) {
    const ovDir = fs.existsSync(`${b}/overlays`) ? 'overlays' : fs.existsSync(`${b}/hud`) ? 'hud' : 'overlays';
    const n = {overlays: count(`${b}/${ovDir}/pieces`, '.js'), text: count(`${b}/text/pieces`, '.js'), effects: count(`${b}/effects/clips`), transitions: count(`${b}/transitions/clips`), fonts: count(`${b}/fonts/files`), captions: fs.existsSync(`${b}/captions/catalog.json`) ? JSON.parse(fs.readFileSync(`${b}/captions/catalog.json`, 'utf8')).length : -1, d3: count(`${b}/d3/pieces`, '.js'), three: count(`${b}/three/pieces`, '.js'), lottie: count(`${b}/lottie/animations`, '.json')};
    for (const [k, m] of Object.entries(MIN)) if (n[k] < m) issues.push(`${k}: ${n[k]} (minimum ${m})`);
  }
  // Projects are never committed, so a missing demo is a reminder for the theme's author, not a failure.
  const demo = th.demo || `${t}-demo`, note = fs.existsSync(path.join(root, '../../projects', demo, 'storyboard.json')) ? '' : `\n  · no demo project yet: projects/${demo}`;
  console.log((issues.length ? `FAIL ${t}\n  - ${issues.join('\n  - ')}` : `ok   ${t}`) + note); if (issues.length) bad++;
}
process.exit(bad ? 1 : 0);

