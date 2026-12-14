# Ejemplo: video con presentador (talking head)

Este ejemplo todavía no está disponible. Se reconstruye a partir de la grabación en bruto que Freddy graba para el curso: con esa toma se hace el corte, se detecta el rostro, se escribe el storyboard y se guarda aquí.

Mientras tanto, el botón «Abrir un video de ejemplo» de la aplicación solo ofrece `faceless-ai-voice` (un video sin persona en pantalla, con voz local). Este ejemplo no se copia a ningún proyecto.

Cuando exista, debe incluir `storyboard.json`, `faces.json`, `words.json` y `edit/` (`edl.json`, `trims.json`, `words.json`), todos derivados de la grabación del curso. Después hay que devolver `'talking-head'` a los tipos del ejemplo en estos archivos:

- `packages/api-schema/src/modules/jobs.ts`
- `packages/api/src/services/job.service.ts`
- `packages/mcp-server/src/tools/render.tools.ts`
- `packages/web/src/app/(app)/projects/projects.tsx`
- `packages/worker-render/src/run-job.ts`
