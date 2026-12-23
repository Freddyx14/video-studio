#!/usr/bin/env node
// One-time setup: everything needed to run ContentSkills on this computer.
//   npm run setup              the whole thing
//   npm run setup -- --lite    smaller: no tools for editing your own footage (about 2.7 GB instead of 3.4 GB)
//   npm run setup -- --stack   for working on the hosted service itself: also the Supabase stack (needs Docker)
// Safe to run again: finished steps are skipped. It never deletes anything.
//
// It needs what the open-source repo needs, and nothing else: Node 22+, FFmpeg and uv.
// 1. Checks those three, and says exactly how to install any that is missing.
// 2. Installs this repository's packages.
// 3. Copies this repository's video pipeline into .pipeline/ and installs its tools (voice, browser, transcriber).
// Then `npm start` runs everything in one window: no Docker, no account, nothing to sign in to.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const LITE = process.argv.includes('--lite');
const STACK = process.argv.includes('--stack');
const say = (text) => console.log(`\n— ${text}`);
const has = (command, args = ['--version']) => spawnSync(command, args, { stdio: 'ignore', shell: process.platform === 'win32' }).status === 0;
const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32', ...options });
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed`);
};
// How to install a missing tool on this computer, as one line to run.
const os = process.platform === 'darwin' ? 'mac' : process.platform === 'win32' ? 'windows' : 'linux';
const HOW = {
  node: { mac: 'brew install node', windows: 'winget install OpenJS.NodeJS.LTS', linux: 'see https://nodejs.org/en/download (version 22 or newer)' },
  ffmpeg: { mac: 'brew install ffmpeg', windows: 'winget install Gyan.FFmpeg', linux: 'sudo apt install ffmpeg' },
  uv: { mac: 'brew install uv', windows: 'winget install astral-sh.uv', linux: 'curl -LsSf https://astral.sh/uv/install.sh | sh' },
  // Optional: only the style job needs it, and only when it is given a link in place of a file (pipeline/style.mjs).
  ytdlp: { mac: 'brew install yt-dlp', windows: 'winget install yt-dlp.yt-dlp', linux: 'uv tool install yt-dlp' },
};

try {
  say('Checking what is installed');
  const missing = [];
  if (Number(process.versions.node.split('.')[0]) < 22) missing.push(`Node.js 22 or newer:  ${HOW.node[os]}`);
  if (!has('ffmpeg', ['-version'])) missing.push(`FFmpeg:  ${HOW.ffmpeg[os]}`);
  if (!has('uv')) missing.push(`uv:  ${HOW.uv[os]}`);
  if (STACK) {
    if (!has('docker', ['info'])) missing.push(has('docker') ? 'Docker is installed but not running: open Docker Desktop and wait for it to start' : 'Docker Desktop (https://www.docker.com/products/docker-desktop/), then open it');
    if (!has('supabase')) missing.push('the Supabase CLI (macOS: brew install supabase/tap/supabase; others: https://supabase.com/docs/guides/cli)');
  }
  if (missing.length) throw new Error(`Install ${missing.length === 1 ? 'this' : 'these'} first, then run npm run setup again:\n  - ${missing.join('\n  - ')}${os === 'mac' && !has('brew') ? '\n(brew is Homebrew: https://brew.sh)' : ''}`);
  console.log(`Node, FFmpeg and uv${STACK ? ', Docker and the Supabase CLI' : ''} are here.`);
  if (!has('yt-dlp')) console.log(`Optional, not installed: yt-dlp. It is only needed to study a reference video from a link ("reverse engineer this reel: <link>"); a video file dropped into the chat works without it. To add it:  ${HOW.ytdlp[os]}`);

  if (!existsSync(join(root, 'node_modules'))) {
    say('Installing packages (a few minutes the first time)');
    run('npm', ['install']);
  }

  if (STACK) {
    say('Starting the local database and sign-in service (the first time downloads about 2 GB)');
    run('supabase', ['start', '-x', 'vector,logflare,edge-runtime,imgproxy,realtime']);
    const status = Object.fromEntries(
      execFileSync('supabase', ['status', '-o', 'env'], { cwd: root, encoding: 'utf8' })
        .split('\n')
        .map((line) => /^(\w+)="?(.*?)"?$/.exec(line))
        .filter(Boolean)
        .map((match) => [match[1], match[2]]),
    );

    say('Writing .env');
    const envFile = join(root, '.env');
    // The template is env.example (no leading dot, so tools that refuse to open .env files can still read it).
    const template = join(root, 'env.example');
    const existed = existsSync(envFile);
    const lines = readFileSync(existed ? envFile : template, 'utf8').split('\n');
    // Values that are filled in when empty. Anything the person has set is left alone.
    const fill = {
      SUPABASE_AUTH_URL: status.API_URL,
      SUPABASE_AUTH_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
      SUPABASE_DB_POSTGRES_URL: status.DB_URL,
      SUPABASE_DB_URL: status.API_URL,
      SUPABASE_DB_SECRET_KEY: status.SECRET_KEY,
      NEXT_PUBLIC_SUPABASE_AUTH_URL: status.API_URL,
      NEXT_PUBLIC_SUPABASE_AUTH_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
      LIBRARY_ASSETS_URL: `${status.API_URL}/storage/v1/object/public/library`,
      PREVIEW_SECRET: randomBytes(32).toString('base64url'),
      SECRETS_KEY: randomBytes(32).toString('base64'),
    };
    const seen = new Set();
    const next = lines.map((line) => {
      const match = /^([A-Z0-9_]+)=(.*)$/.exec(line);
      if (!match) return line;
      seen.add(match[1]);
      return match[2] === '' && fill[match[1]] ? `${match[1]}=${fill[match[1]]}` : line;
    });
    // Settings added to env.example after this .env was first written.
    for (const line of readFileSync(template, 'utf8').split('\n')) {
      const match = /^([A-Z0-9_]+)=(.*)$/.exec(line);
      if (match && !seen.has(match[1])) next.push(`${match[1]}=${match[2] === '' && fill[match[1]] ? fill[match[1]] : match[2]}`);
    }
    // It holds this deployment's secrets: for this user only.
    writeFileSync(envFile, next.join('\n'), { mode: 0o600 });
    console.log(existed ? '.env is up to date.' : 'Wrote .env.');
  }

  // The pipeline, the library and the templates are this repository's own folders. They are run from a copy
  // (.pipeline/), so that what a job writes while it runs never lands in the tracked files.
  say('Preparing the video pipeline');
  const { syncPipeline } = await import('./pipeline-sync.mjs');
  const synced = syncPipeline();
  console.log(`${synced.copied} file${synced.copied === 1 ? '' : 's'} copied into .pipeline/.`);
  const pipeline = synced.target;
  say(`Installing the pipeline's tools (voice, effects, headless browser${LITE ? '' : ', transcriber'}); finished parts are skipped`);
  // Its own closing lines point at the open-source repo's commands (npm run dashboard), which are not this repo's:
  // everything else it prints is shown as it comes.
  await new Promise((done, fail) => {
    const child = spawn(process.execPath, ['pipeline/setup.mjs', ...(LITE ? ['--lite'] : [])], {
      cwd: pipeline, env: { ...process.env, CONTENTSKILLS_MEDIA_ROOT: root }, stdio: ['inherit', 'pipe', 'inherit'],
    });
    let rest = '';
    child.stdout.on('data', (chunk) => {
      const lines = (rest + chunk.toString('utf8')).split('\n');
      rest = lines.pop() ?? '';
      for (const line of lines) if (!/^(Setup complete\. Next:|Lite setup: the gallery)/.test(line)) console.log(line);
    });
    child.on('error', fail);
    child.on('close', (code) => (code === 0 ? done() : fail(new Error("installing the pipeline's tools failed"))));
  });
  syncPipeline(); // Copy any media that setup restored in the checkout.

  const { installSkill } = await import('./install-skill.mjs');
  const skill = installSkill();
  if (!skill.installed) console.log(`${skill.target} already has another skill with that name, so it was left alone.`);

  if (STACK) {
    say('Uploading the library previews');
    run('npm', ['run', 'library:upload', '--silent']);
  }

  console.log(STACK
    ? `
Setup is complete (the hosted stack, for working on the service itself).

  npm run dev        starts everything against the Supabase stack
  then open          http://localhost:3000   and create your account
`
    : `
Setup is complete.

  Agent: read .claude/skills/editar-video/SKILL.md in this folder and go on in this same conversation. Start the studio with
    node "${join(skill.target, 'studio.mjs')}" open

  The user can say "edita este video" from any folder. By hand: npm start, then http://localhost:3000
`);
} catch (error) {
  console.error(`\nSetup stopped: ${error.message}`);
  process.exit(1);
}
