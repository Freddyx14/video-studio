import { createTokenVerifier } from '@contentskills/shared';
import { loadConfig } from './config';
import { buildMcpHttpServer } from './server';
import { tools } from './tools';

const config = loadConfig();

const app = buildMcpHttpServer({
  verifier: createTokenVerifier({ authUrl: config.auth.url, jwtSecret: config.auth.jwtSecret }),
  tools,
  apiUrl: config.apiUrl,
  publicUrl: config.publicUrl,
  webUrl: config.webUrl,
  authorizationServer: `${config.auth.url.replace(/\/+$/, '')}/auth/v1`,
  logLevel: config.logLevel,
  isDev: config.isDev,
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().then(() => process.exit(0)));
}

await app.listen({ port: config.port, host: config.host });
