import { readEnv } from '@contentskills/shared';

export function loadConfig(source: Record<string, string | undefined> = process.env) {
  const env = readEnv(
    {
      SUPABASE_AUTH_URL: { required: true },
      SUPABASE_AUTH_JWT_SECRET: { required: false },
      API_URL: { required: false, default: 'http://localhost:4000' },
      MCP_URL: { required: false, default: 'http://localhost:4100' },
      WEB_URL: { required: false, default: 'http://localhost:3000' },
      MCP_PORT: { required: false, default: '4100' },
      MCP_HOST: { required: false, default: '0.0.0.0' },
      LOG_LEVEL: { required: false, default: 'info' },
      NODE_ENV: { required: false, default: 'development' },
    },
    source,
  );
  return {
    auth: { url: env.SUPABASE_AUTH_URL, jwtSecret: env.SUPABASE_AUTH_JWT_SECRET },
    apiUrl: env.API_URL,
    /** The public address MCP clients connect to. */
    publicUrl: env.MCP_URL.replace(/\/+$/, ''),
    webUrl: env.WEB_URL.split(',')[0]!.trim(),
    port: Number(env.MCP_PORT),
    host: env.MCP_HOST,
    logLevel: env.LOG_LEVEL,
    isDev: env.NODE_ENV === 'development',
  };
}

export type Config = ReturnType<typeof loadConfig>;
