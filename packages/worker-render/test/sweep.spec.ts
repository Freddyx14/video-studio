import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { builtinThemesOf, sweep } from '../src/workspace';

let dir: string;
const theme = (name: string) => {
  mkdirSync(join(dir, 'library/themes', name), { recursive: true });
  writeFileSync(join(dir, 'library/themes', name, 'theme.json'), '{}');
};
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'sweep-'));
  mkdirSync(join(dir, 'projects'), { recursive: true });
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('what the worker clears before a job', () => {
  it('keeps the themes the library lists, even one added since the worker started, and removes anything else', async () => {
    theme('glass');
    theme('blank');
    theme('someones-private-theme');
    writeFileSync(join(dir, 'library/themes/index.json'), '["glass", "blank"]');
    // The worker started when the library had only "glass".
    await sweep({ pipelineDir: dir, builtinThemes: new Set(['glass']) });
    expect(existsSync(join(dir, 'library/themes/glass'))).toBe(true);
    expect(existsSync(join(dir, 'library/themes/blank'))).toBe(true);
    expect(existsSync(join(dir, 'library/themes/someones-private-theme'))).toBe(false);
    expect([...(await builtinThemesOf(dir))].sort()).toEqual(['blank', 'glass']);
  });

  it('falls back to the folders it found at the start when the library has no list', async () => {
    theme('glass');
    theme('leftover');
    await sweep({ pipelineDir: dir, builtinThemes: new Set(['glass']) });
    expect(existsSync(join(dir, 'library/themes/glass'))).toBe(true);
    expect(existsSync(join(dir, 'library/themes/leftover'))).toBe(false);
  });
});
