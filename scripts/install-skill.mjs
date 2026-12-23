#!/usr/bin/env node
// Puts the editar-video skill in the user's Claude Code, so "edita este video" works from any folder, in the same
// session that installed it. `npm run setup` runs it; safe to run again (after moving this folder, for example).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const DEFAULT = '~/.claude/skills/editar-video';

// The command stays in this folder; the skill only holds the way to it, at an address that is the same for everyone.
const LAUNCHER = `// Written by Video Studio's setup: runs the command in the folder it was installed in.\nawait import(${JSON.stringify(pathToFileURL(join(root, 'scripts/studio.mjs')).href)});\n`;
const targetOf = (custom) => join(custom ?? join(homedir(), '.claude'), 'skills/editar-video');

export function installSkill() {
  const custom = process.env.CLAUDE_CONFIG_DIR;
  const target = targetOf(custom);
  const file = join(target, 'SKILL.md');
  // Someone else's skill of the same name is theirs: leave it.
  if (existsSync(file) && !readFileSync(file, 'utf8').includes('Video Studio')) return { target, installed: false };
  mkdirSync(target, { recursive: true });
  const skill = readFileSync(join(root, '.claude/skills/editar-video/SKILL.md'), 'utf8');
  writeFileSync(file, custom ? skill.replaceAll(DEFAULT, target.replaceAll('\\', '/')) : skill);
  writeFileSync(join(target, 'studio.mjs'), LAUNCHER);
  return { target, installed: true };
}

/** Brings the installed skill up to date after this folder was updated. Only the one this very folder installed: another copy of the studio, or someone else's skill, is left as it is. */
export function refreshSkill() {
  const launcher = join(targetOf(process.env.CLAUDE_CONFIG_DIR), 'studio.mjs');
  return existsSync(launcher) && readFileSync(launcher, 'utf8') === LAUNCHER && installSkill().installed;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const { target, installed } = installSkill();
  console.log(installed ? `The editar-video skill is in ${target}` : `Not installed: ${target} already has another skill with that name.`);
}
