import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { NextConfig } from 'next';

// One .env at the repository root feeds every service.
const rootEnv = resolve(import.meta.dirname, '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

/** The `Host` of a request made to this computer by its own name. Next compares the name without its port. */
const NAMES_THIS_COMPUTER = [
  { type: 'host' as const, value: 'localhost' },
  { type: 'host' as const, value: '127\\.0\\.0\\.1' },
];

const config: NextConfig = {
  reactStrictMode: true,
  // Next's development badge sits on top of the sidebar's last control.
  devIndicators: false,
  // Workspace packages ship as TypeScript source.
  transpilePackages: ['@contentskills/api-schema'],
  experimental: { optimizePackageImports: ['@mantine/core', '@mantine/hooks'] },
  // On a person's own computer (npm start) the scripts carry the token the browser calls the API with, and there
  // is no sign-in in front of them. A page on any website can point a name of its own at 127.0.0.1 and would then
  // be served these files as its own. So a request that names anything but this computer gets none of them: a page
  // is sent to the real address, which that website cannot read, and a file under /_next (where the scripts are,
  // and which Next keeps out of redirects) is answered as if it did not exist.
  async redirects() {
    if (!process.env.NEXT_PUBLIC_LOCAL_TOKEN) return [];
    const home = (process.env.WEB_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
    return [{ source: '/:path*', missing: NAMES_THIS_COMPUTER, destination: `${home}/:path*`, permanent: false }];
  },
  async rewrites() {
    if (!process.env.NEXT_PUBLIC_LOCAL_TOKEN) return { beforeFiles: [] };
    return { beforeFiles: [{ source: '/_next/:path*', missing: NAMES_THIS_COMPUTER, destination: '/not-this-computer' }] };
  },
};

export default config;
