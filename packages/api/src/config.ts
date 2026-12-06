import { readEnv } from '@contentskills/shared';

export function loadConfig(source: Record<string, string | undefined> = process.env) {
  const env = readEnv(
    {
      SUPABASE_AUTH_URL: { required: true },
      SUPABASE_AUTH_JWT_SECRET: { required: false },
      SUPABASE_DB_POSTGRES_URL: { required: true },
      SUPABASE_DB_URL: { required: true },
      SUPABASE_DB_SECRET_KEY: { required: true },
      REDIS_URL: { required: false, default: 'redis://127.0.0.1:6379' },
      REDIS_TLS_REJECT_UNAUTHORIZED: { required: false, default: 'true' },
      LIBRARY_ASSETS_URL: { required: false },
      ALLOW_CUSTOM_CODE: { required: false, default: 'true' },
      ALLOW_THEME_PYTHON: { required: false, default: 'false' },
      SECRETS_KEY: { required: false },
      PREVIEW_URL: { required: false },
      PREVIEW_SECRET: { required: false },
      API_PORT: { required: false, default: '4000' },
      API_HOST: { required: false, default: '0.0.0.0' },
      WEB_URL: { required: false, default: 'http://localhost:3000' },
      TRUST_PROXY: { required: false, default: 'false' },
      LOG_LEVEL: { required: false, default: 'info' },
      NODE_ENV: { required: false, default: 'development' },
    },
    source,
  );
  return {
    auth: { url: env.SUPABASE_AUTH_URL, jwtSecret: env.SUPABASE_AUTH_JWT_SECRET },
    db: {
      /** Postgres connection string of the database project. */
      connectionString: env.SUPABASE_DB_POSTGRES_URL,
      /** REST address and secret key of the same project, for its file storage. */
      url: env.SUPABASE_DB_URL,
      secretKey: env.SUPABASE_DB_SECRET_KEY,
    },
    redisUrl: env.REDIS_URL,
    /** False only for a Redis with a self-signed certificate (Heroku Key-Value Store): still encrypted, the server not verified. */
    redisTlsRejectUnauthorized: env.REDIS_TLS_REJECT_UNAUTHORIZED !== 'false',
    /** Seals users' own service keys (32 bytes, base64). */
    secretsKey: env.SECRETS_KEY,
    /** The live preview service, when it is deployed. */
    preview: env.PREVIEW_URL && env.PREVIEW_SECRET ? { url: env.PREVIEW_URL, secret: env.PREVIEW_SECRET } : undefined,
    /** Accept pieces (JavaScript) and shaders (GLSL) written by users' agents. The render workers run them. */
    allowCustomCode: env.ALLOW_CUSTOM_CODE === 'true',
    /** Accept Python effects and transitions in a user's own theme. They run inside the worker's pipeline process: only with per-job isolation. */
    allowThemePython: env.ALLOW_THEME_PYTHON === 'true',
    /** Public base URL of the hosted library files (previews, fonts, pieces). */
    libraryAssetsUrl: env.LIBRARY_ASSETS_URL,
    port: Number(env.API_PORT),
    host: env.API_HOST,
    /** Origins allowed to call the API from a browser. */
    webOrigins: env.WEB_URL.split(',').map((origin) => origin.trim()),
    /** Set to true only when the API sits behind a proxy that sets X-Forwarded-For. */
    trustProxy: env.TRUST_PROXY === 'true',
    logLevel: env.LOG_LEVEL,
    isDev: env.NODE_ENV === 'development',
  };
}

export type Config = ReturnType<typeof loadConfig>;
