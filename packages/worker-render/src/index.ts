import { createDb } from '@contentskills/db';
import { createJobWorker, RENDER_QUEUE } from '@contentskills/queue';
import { readEnv } from '@contentskills/shared';
import { createSupabaseStorage } from '@contentskills/storage';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import pino from 'pino';
import { startEgressProxy } from './egress-proxy';
import { runPipelineCommand } from './run-command';
import { runJob } from './run-job';
import { builtinThemesOf } from './workspace';

const env = readEnv({
  SUPABASE_DB_POSTGRES_URL: { required: true },
  SUPABASE_DB_URL: { required: true },
  SUPABASE_DB_SECRET_KEY: { required: true },
  REDIS_URL: { required: false, default: 'redis://127.0.0.1:6379' },
  // False only for a Redis with a self-signed certificate (Heroku Key-Value Store). Same value as the API's.
  REDIS_TLS_REJECT_UNAUTHORIZED: { required: false, default: 'true' },
  // Opens users' own sealed keys (their ElevenLabs key) for their own jobs. Same value as the API's.
  SECRETS_KEY: { required: false },
  // The longest one job step may run, in minutes.
  JOB_TIMEOUT_MINUTES: { required: false, default: '45' },
  // A checkout of the open-source repo with `npm run setup` done. In the image it is baked in.
  PIPELINE_DIR: { required: false, default: '../../.pipeline' },
  WORKER_CACHE_DIR: { required: false, default: '../../.pipeline/.worker-cache' },
  // Python in a user's own theme runs inside the pipeline's process: only when every job has a container of its own.
  ALLOW_THEME_PYTHON: { required: false, default: 'false' },
  // End each job's log with how long every step took. For whoever is making the pipeline faster.
  JOB_TIMINGS: { required: false, default: 'false' },
  LOG_LEVEL: { required: false, default: 'info' },
  NODE_ENV: { required: false, default: 'development' },
});

const log = pino({ level: env.LOG_LEVEL, ...(env.NODE_ENV === 'development' ? { transport: { target: 'pino-pretty' } } : {}) });
const pipelineDir = resolve(env.PIPELINE_DIR);
if (!existsSync(resolve(pipelineDir, 'pipeline/make.mjs'))) {
  log.error({ pipelineDir }, 'PIPELINE_DIR is not a checkout of the pipeline');
  process.exit(1);
}

// Pages the renderer draws go out through this, to public sites only. The Chrome
// wrapper in the worker image reads the address from the environment.
const egress = await startEgressProxy();
process.env.CONTENTSKILLS_EGRESS_PROXY = egress.url;

const db = createDb(env.SUPABASE_DB_POSTGRES_URL);
const deps = {
  db,
  storage: createSupabaseStorage({ url: env.SUPABASE_DB_URL, secretKey: env.SUPABASE_DB_SECRET_KEY }),
  pipelineDir,
  cacheDir: resolve(env.WORKER_CACHE_DIR),
  runCommand: runPipelineCommand,
  secretsKey: env.SECRETS_KEY,
  commandTimeoutMs: Number(env.JOB_TIMEOUT_MINUTES) * 60_000,
  allowThemePython: env.ALLOW_THEME_PYTHON === 'true',
  timings: env.JOB_TIMINGS === 'true',
  builtinThemes: await builtinThemesOf(pipelineDir),
  musicCatalog: existsSync(resolve(pipelineDir, 'library/_shared/music/catalog.json')) ? readFileSync(resolve(pipelineDir, 'library/_shared/music/catalog.json'), 'utf8') : undefined,
  log,
};

// One job at a time: a render uses every core, and the pipeline keeps one
// project folder per name. Scale by running more workers.
const worker = createJobWorker(env.REDIS_URL, RENDER_QUEUE, async (message) => runJob(deps, message.data.jobId), {
  concurrency: 1,
  rejectUnauthorized: env.REDIS_TLS_REJECT_UNAUTHORIZED !== 'false',
});
worker.on('ready', () => log.info({ queue: RENDER_QUEUE, pipelineDir, egressProxy: egress.url }, 'render worker ready'));
worker.on('error', (error) => log.error({ err: error }, 'worker error'));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    log.info({ signal }, 'finishing the current job, then stopping');
    void worker
      .close()
      .then(() => Promise.all([db.destroy(), egress.close()]))
      .then(() => process.exit(0));
  });
}
