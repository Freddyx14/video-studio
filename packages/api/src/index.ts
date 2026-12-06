import { createDb } from '@contentskills/db';
import { createJobQueue } from '@contentskills/queue';
import { createTokenVerifier } from '@contentskills/shared';
import { createSupabaseStorage } from '@contentskills/storage';
import { loadConfig } from './config';
import { makeDeps } from './deps';
import { buildServer } from './server';

const config = loadConfig();
const db = createDb(config.db.connectionString);
const queue = createJobQueue(config.redisUrl, { rejectUnauthorized: config.redisTlsRejectUnauthorized });

const app = await buildServer(
  makeDeps({
    db,
    verifier: createTokenVerifier({ authUrl: config.auth.url, jwtSecret: config.auth.jwtSecret }),
    storage: createSupabaseStorage({ url: config.db.url, secretKey: config.db.secretKey }),
    queue,
    libraryAssetsUrl: config.libraryAssetsUrl,
    allowCustomCode: config.allowCustomCode,
    secretsKey: config.secretsKey,
  }),
  { webOrigins: config.webOrigins, logLevel: config.logLevel, isDev: config.isDev, preview: config.preview, trustProxy: config.trustProxy },
);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    app.log.info({ signal }, 'shutting down');
    void app
      .close()
      .then(() => Promise.all([db.destroy(), queue.close()]))
      .then(() => process.exit(0));
  });
}

await app.listen({ port: config.port, host: config.host });
