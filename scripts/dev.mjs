#!/usr/bin/env node
// Starts everything for local use: makes sure the database (Supabase) and the
// queue (Redis) are up, then runs the API, MCP server, preview, web app and worker.
//   npm run dev
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { connect } from 'node:net';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const open = (port) =>
  new Promise((done) => {
    const socket = connect(port, '127.0.0.1');
    socket.once('connect', () => (socket.destroy(), done(true)));
    socket.once('error', () => done(false));
  });

if (!existsSync(join(root, '.env'))) {
  console.error('There is no .env yet. Run: npm run setup');
  process.exit(1);
}

// The worker and the previews run the pipeline from a copy of this repository's folders: bring it up to date.
if (process.env.PIPELINE_DIR === undefined && existsSync(join(root, '.pipeline/.tools'))) {
  const { syncPipeline } = await import('./pipeline-sync.mjs');
  const synced = syncPipeline();
  if (synced.copied + synced.removed > 0) console.log(`Updated .pipeline/ (${synced.copied} files copied, ${synced.removed} removed).`);
}

if (!(await open(55321))) {
  console.log('Starting the local database (Supabase)…');
  if (spawnSync('supabase', ['start', '-x', 'vector,logflare,edge-runtime,imgproxy,realtime'], { cwd: root, stdio: 'inherit' }).status !== 0) {
    console.error('Could not start Supabase. Is Docker running?');
    process.exit(1);
  }
}

let redis = null;
if (!(await open(6379))) {
  if (spawnSync('redis-server', ['--version'], { stdio: 'ignore' }).status === 0) {
    console.log('Starting Redis…');
    redis = spawn('redis-server', ['--port', '6379', '--save', '', '--appendonly', 'no'], { stdio: 'ignore' });
  } else {
    console.log('Starting Redis in Docker…');
    spawnSync('docker', ['rm', '-f', 'contentskills-redis'], { stdio: 'ignore' });
    if (spawnSync('docker', ['run', '-d', '--name', 'contentskills-redis', '-p', '127.0.0.1:6379:6379', 'redis:7-alpine'], { stdio: 'ignore' }).status !== 0) {
      console.error('Could not start Redis. Install it (macOS: brew install redis) or start Docker.');
      process.exit(1);
    }
  }
}

const turbo = spawn('npx', ['turbo', 'run', 'dev'], { cwd: root, stdio: 'inherit' });
const stop = () => {
  turbo.kill('SIGTERM');
  redis?.kill('SIGTERM');
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
turbo.on('exit', (code) => {
  redis?.kill('SIGTERM');
  process.exit(code ?? 0);
});
