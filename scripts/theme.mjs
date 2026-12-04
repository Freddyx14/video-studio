#!/usr/bin/env node
// Working on the themes every install ships with (library/themes/<name>/).
//
//   npm run theme:new -- <name> [--from minimal] [--title "My Theme"]
//       A new base theme, started as a copy of an existing one, listed in library/themes/index.json.
//   npm run theme:export -- <private-theme>
//       Turns one of your own private themes (made in the app, kept in your data) into a base theme folder here.
//       ContentSkills must be running (npm start).
//   npm run theme:check -- [name ...]
//       The structure check a base theme must pass (kit, rules, piece counts, previews).
//   npm run theme:test -- <name ...|all> [--script script.txt] [--voice] [--stills] [--make]
//       A trial video in the theme from a plain script, written to .pipeline/projects/trial-<name>/.
//
// After any of them: npm run library:build (the catalog the app and the agents read), and npm test.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { syncPipeline } from './pipeline-sync.mjs';

const root = resolve(import.meta.dirname, '..');
const themes = join(root, 'library/themes');
const [command, ...args] = process.argv.slice(2);
const option = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
const names = args.filter((arg, index) => !arg.startsWith('--') && !['--from', '--title', '--script'].includes(args[index - 1]));
const NAME = /^[a-z0-9][a-z0-9-]{1,39}$/;
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const list = () => JSON.parse(readFileSync(join(themes, 'index.json'), 'utf8'));
const enlist = (name) => {
  const index = list();
  if (!index.includes(name)) writeFileSync(join(themes, 'index.json'), `[${[...index, name].map((entry) => JSON.stringify(entry)).join(', ')}]\n`);
};
const afterwards = (name) => `
Next:
  1. Make it its own: library/themes/${name}/theme.json (colours, fonts, description), kit.js, RULES.md, its pieces.
     The guide is docs/BUILDING-A-THEME.md.
  2. npm run theme:check -- ${name}        what a base theme must have
  3. npm run theme:test -- ${name} --stills     a trial video's frames, to look at
  4. npm run library:build && npm test     the catalog the app and the agents read
  5. Open a pull request with the folder. Videos and audio go through Git LFS (.gitattributes).`;

if (command === 'new') {
  const name = names[0];
  const from = option('from') ?? 'minimal';
  if (!name || !NAME.test(name)) fail('Give the theme a name: lowercase letters, digits and hyphens.  npm run theme:new -- my-theme [--from minimal]');
  if (existsSync(join(themes, name))) fail(`library/themes/${name} already exists.`);
  if (!existsSync(join(themes, from, 'theme.json'))) fail(`There is no theme "${from}" to start from. The themes are: ${list().join(', ')}.`);
  cpSync(join(themes, from), join(themes, name), { recursive: true, filter: (source) => !/[\\/](__pycache__|\.DS_Store)$/.test(source) });
  const file = join(themes, name, 'theme.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  const title = option('title') ?? name.replace(/(^|-)([a-z])/g, (_match, dash, letter) => (dash ? ' ' : '') + letter.toUpperCase());
  writeFileSync(file, `${JSON.stringify({ ...manifest, id: name, title, name: manifest.name === undefined ? undefined : title }, null, 2)}\n`);
  enlist(name);
  console.log(`library/themes/${name} is a copy of "${from}", and is listed in library/themes/index.json.${afterwards(name)}`);
} else if (command === 'export') {
  const name = names[0];
  if (!name || !NAME.test(name)) fail('Name the private theme to export:  npm run theme:export -- my-theme');
  const identityFile = join(resolve(process.env.CONTENTSKILLS_DATA ?? join(root, '.data')), 'local.json');
  if (!existsSync(identityFile)) fail('ContentSkills has not been started on this computer yet. Run: npm start');
  const identity = JSON.parse(readFileSync(identityFile, 'utf8'));
  const api = process.env.API_URL ?? `http://localhost:${process.env.API_PORT ?? 4000}`;
  let response;
  try {
    response = await fetch(`${api}/local/themes/${name}/export`, { method: 'POST', headers: { authorization: `Bearer ${identity.userToken}` } });
  } catch {
    fail(`ContentSkills is not running at ${api}. Start it with: npm start`);
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) fail(result.message ?? `The export was refused (${response.status}).`);
  console.log(`${result.folder} now holds your theme as a base theme (started from "${result.parent}"), and is listed in library/themes/index.json.${afterwards(name)}`);
} else if (command === 'check') {
  process.exit(spawnSync(process.execPath, ['pipeline/check-theme.mjs', ...args], { cwd: root, stdio: 'inherit' }).status ?? 1);
} else if (command === 'test') {
  if (names.length === 0) fail('Name the theme to try:  npm run theme:test -- my-theme --stills');
  const { target } = syncPipeline();
  if (!existsSync(join(target, '.tools'))) fail('The video pipeline is not installed yet. Run: npm run setup');
  const status = spawnSync(process.execPath, ['pipeline/theme-test.mjs', ...args], { cwd: target, stdio: 'inherit' }).status ?? 1;
  if (status === 0) console.log(`\nThe trial projects are in ${join(target, 'projects')} (trial-<theme>/): look at stills/ and out/.`);
  process.exit(status);
} else {
  fail('Usage: npm run theme:new | theme:export | theme:check | theme:test -- <name>   (see the top of scripts/theme.mjs)');
}
