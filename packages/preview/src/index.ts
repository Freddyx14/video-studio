import { createDb } from '@contentskills/db';
import { readEnv } from '@contentskills/shared';
import { createSupabaseStorage } from '@contentskills/storage';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildPreviewServer } from './server';

const env = readEnv({
  SUPABASE_DB_POSTGRES_URL: { required: true },
  SUPABASE_DB_URL: { required: true },
  SUPABASE_DB_SECRET_KEY: { required: true },
  PREVIEW_SECRET: { required: true },
  PIPELINE_DIR: { required: false, default: '../../.pipeline' },
  PREVIEW_PORT: { required: false, default: '4200' },
  PREVIEW_HOST: { required: false, default: '0.0.0.0' },
  WEB_URL: { required: false, default: 'http://localhost:3000' },
  LOG_LEVEL: { required: false, default: 'info' },
  NODE_ENV: { required: false, default: 'development' },
});

const pipelineDir = resolve(env.PIPELINE_DIR);
if (!existsSync(resolve(pipelineDir, 'pipeline/draft/index.html'))) {
  console.error(`PIPELINE_DIR (${pipelineDir}) is not a checkout of the pipeline.`);
  process.exit(1);
}

const db = createDb(env.SUPABASE_DB_POSTGRES_URL);
const app = buildPreviewServer({
  db,
  storage: createSupabaseStorage({ url: env.SUPABASE_DB_URL, secretKey: env.SUPABASE_DB_SECRET_KEY }),
  pipelineDir,
  secret: env.PREVIEW_SECRET,
  webOrigins: env.WEB_URL.split(',').map((origin) => origin.trim()),
  logLevel: env.LOG_LEVEL,
  isDev: env.NODE_ENV === 'development',
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().then(() => db.destroy()).then(() => process.exit(0)));
}
await app.listen({ port: Number(env.PREVIEW_PORT), host: env.PREVIEW_HOST });
