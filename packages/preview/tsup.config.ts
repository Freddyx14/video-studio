import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: 'esm',
  target: 'node22',
  clean: true,
  sourcemap: true,
  // Workspace packages ship as TypeScript source, so bundle them in. Everything
  // from npm stays outside the bundle and is loaded from node_modules, including
  // the packages the workspace packages depend on (many are CommonJS).
  noExternal: [/^@contentskills\//],
  external: [/^[a-z]/, /^@(?!contentskills\/)/],
  // The embed pages are read from ../static next to dist/ at run time.
});
