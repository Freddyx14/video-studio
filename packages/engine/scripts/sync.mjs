// Copies the pure storyboard code of this repository's pipeline/ into vendor/, unchanged,
// so the hosted app times and checks a storyboard exactly as the local pipeline does.
//
//   npm run engine:sync            (reads this repository's pipeline/, settings/ and examples/)
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const here = import.meta.dirname;
const sourceDir = resolve(process.env.CONTENTSKILLS_DIR ?? join(here, '../../..'));
if (!existsSync(join(sourceDir, 'pipeline/timeline.js'))) {
  console.error(`No pipeline found at ${sourceDir}. It should be this repository's own pipeline/ folder.`);
  process.exit(1);
}

// These files import nothing outside this list and touch neither files nor the DOM.
const MODULES = ['timeline.js', 'sections.js'];
for (const name of MODULES) {
  const source = readFileSync(join(sourceDir, 'pipeline', name), 'utf8');
  const header = `// COPIED from pipeline/${name} in this repository.\n// Do not edit here. Change pipeline/${name}, then run: npm run engine:sync\n`;
  writeFileSync(join(here, '../vendor', name), header + source);
}

// The defaults every user's settings are laid over.
copyFileSync(join(sourceDir, 'settings/defaults.json'), join(here, '../vendor/settings-defaults.json'));

// Real storyboards, as test fixtures.
const fixtures = join(here, '../test/fixtures');
mkdirSync(fixtures, { recursive: true });
for (const example of ['faceless-ai-voice', 'talking-head']) {
  copyFileSync(join(sourceDir, 'examples', example, 'storyboard.json'), join(fixtures, `${example}.storyboard.json`));
}
copyFileSync(join(sourceDir, 'examples/talking-head/words.json'), join(fixtures, 'talking-head.words.json'));

console.log(`Vendored ${MODULES.join(', ')} and 2 example storyboards from pipeline/ and examples/`);
