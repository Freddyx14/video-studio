#!/usr/bin/env node
// One-time setup: installs the pipeline's own tools into .tools/ .
//   npm run setup
// - Python environment for the local voice (Kokoro)      -> .tools/venv-voice
// - Python environment for effects and transitions (OpenCV, moderngl, Pillow) -> .tools/venv-effects
// - Python environment for transcribing footage (faster-whisper) -> .tools/venv-transcribe
// - The Kokoro voice model, with Spanish and English voices (about 350 MB) -> .tools/voice-models
// - The Whisper "small" speech model, Spanish and English (about 480 MB) -> .tools/transcribe-models
// - A headless Chrome for combining video                -> .tools/browser
// - The example and gallery videos, when the clone only has their Git LFS placeholders
// Needs `uv` and FFmpeg on PATH. Safe to run again: finished steps are skipped.
//
//   npm run setup -- --lite    about 1 GB instead of about 2.5 GB (with a shallow clone that skips the LFS videos): everything a video from a topic or script needs
//                              (voice, effects, browser), without the example and gallery videos and without the footage
//                              tools (transcriber), and with no package download cache kept. A plain `npm run setup`
//                              later adds what was left out.
//   npm run setup -- --media   only the example and gallery videos (for a lite install that wants the gallery)
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cpSync, createReadStream, createWriteStream, existsSync, mkdirSync, openSync, readSync, closeSync, renameSync, rmSync, statSync} from 'node:fs';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {join} from 'node:path';
import {root, tools, paths, voiceModelFiles, findFile, browserName} from './tools.mjs';
import {settings} from './settings.mjs';

const WIN = process.platform === 'win32';
const LITE = process.argv.includes('--lite'), MEDIA_ONLY = process.argv.includes('--media');
// Windows on ARM: OpenCV, the speech tools and the voice runtime publish no ARM builds for Windows, so the environments
// use the x64 Python there (Windows runs it through its built-in emulation). Everywhere else: the machine's own Python.
const WIN_ARM = WIN && [process.arch, process.env.PROCESSOR_ARCHITECTURE, process.env.PROCESSOR_ARCHITEW6432].some(a => /arm64/i.test(a ?? ''));
const PYTHON = WIN_ARM ? 'cpython-3.13-windows-x86_64-none' : '3.13';
// Windows: keep uv's Python inside the project. uv's default place is AppData, and an app installed as a Windows package (the
// Claude desktop app) has its AppData writes redirected, so the folder link uv makes there points at nothing and every
// environment fails ("Missing expected target directory for Python minor version link"). And trust the certificates Windows
// trusts: with an antivirus or company proxy that checks downloads, uv's own list refuses them ("UnknownIssuer").
// A value the user has set themselves is left alone.
if (WIN) {
  process.env.UV_PYTHON_INSTALL_DIR ??= join(tools, 'uv-python');
  process.env.UV_SYSTEM_CERTS ??= '1'; process.env.UV_NATIVE_TLS ??= '1';      // the newer and the older name of the same setting
}
const run = (command, args) => { if (spawnSync(command, args, {stdio: 'inherit', shell: WIN && command === 'npx'}).status !== 0) throw Error(`${command} ${args[0]} failed`); };
const has = command => spawnSync(WIN ? 'where' : 'which', [command]).status === 0;
const sha256 = async file => { const hash = createHash('sha256'); await pipeline(createReadStream(file), hash); return hash.digest('hex'); };

// The repository keeps its theme art, videos and sounds in Git LFS. A clone made without git-lfs installed gets a three-line text
// placeholder in place of each one, so the gallery and the examples show nothing. Fetch the real files here, so nobody has
// to install git-lfs: each placeholder names its file's SHA-256, and GitHub serves the file itself over plain HTTPS.
const THEME_ART = /^library\/themes\/[^/]+\/art\//;
function placeholder(file) {
  try {
    if (statSync(file).size > 400) return null;
    const buffer = Buffer.alloc(400), handle = openSync(file, 'r'), length = readSync(handle, buffer, 0, 400, 0); closeSync(handle);
    const text = buffer.toString('utf8', 0, length);
    return text.startsWith('version https://git-lfs') ? text.match(/oid sha256:([0-9a-f]{64})/)?.[1] ?? null : null;
  } catch { return null; }
}
async function media(artOnly = false) {
  const source = process.env.CONTENTSKILLS_MEDIA_ROOT ?? root;
  const label = artOnly ? 'theme art' : 'theme art, videos and sounds';
  const git = (...args) => spawnSync('git', args, {cwd: source, encoding: 'utf8', maxBuffer: 1 << 26});
  const listed = git('ls-files', '-z', ':(attr:filter=lfs)');
  if (listed.status !== 0) return;                                             // not a git clone (a downloaded zip has the same placeholders, but no commit to ask for)
  const all = listed.stdout.split('\0').filter(f => f && (!artOnly || THEME_ART.test(f)));
  const missing = all.map(f => ({file: f, oid: placeholder(join(source, f))})).filter(m => m.oid);
  const lfs = spawnSync('git', ['lfs', 'version']).status === 0;
  // Without git-lfs, git would list every fetched file as changed: tell it to leave them alone. With git-lfs they are ordinary again.
  const settle = () => { for (let i = 0; i < all.length; i += 40) git('update-index', lfs ? '--no-skip-worktree' : '--skip-worktree', '--', ...all.slice(i, i + 40)); };
  if (!missing.length) { settle(); console.log(`✓ ${label}`); return; }
  if (lfs) {
    console.log(`… fetching ${missing.length} files for ${label} (git lfs pull)`);
    if (git('lfs', 'pull', ...(artOnly ? ['--include=library/themes/*/art/**'] : [])).status === 0 && !missing.some(m => placeholder(join(source, m.file)))) { settle(); console.log(`✓ ${label}`); return; }
  }
  const origin = git('remote', 'get-url', 'origin').stdout.trim().match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/)?.[1] ?? 'blotato/contentskills';
  const commit = git('rev-parse', 'HEAD').stdout.trim();
  console.log(`… downloading ${missing.length} files for ${label}`);
  let failed = 0;
  for (const {file, oid} of missing) {
    const target = join(source, file), part = target + '.part';
    try {
      const response = await fetch(`https://media.githubusercontent.com/media/${origin}/${commit}/${file.split('/').map(encodeURIComponent).join('/')}`);
      if (!response.ok) throw Error(String(response.status));
      await pipeline(Readable.fromWeb(response.body), createWriteStream(part));
      if (await sha256(part) !== oid) throw Error('checksum');
      renameSync(part, target);
    } catch (error) { failed++; rmSync(part, {force: true}); console.log(`  could not fetch ${file} (${error.message})`); }
  }
  if (!lfs) settle();
  console.log(failed ? `· ${failed} of ${missing.length} files for ${label} could not be fetched. Run setup again to retry.` : `✓ ${label}`);
}

function venv(name, python, requirements, probe) {
  const imports = () => spawnSync(python, ['-c', probe]).status === 0;
  if (existsSync(python) && imports()) { refuseIfBlocked(name, python); console.log(`✓ ${name} environment`); return; }
  console.log(`… installing ${name} environment`);
  const dir = join(python, '../..');
  rmSync(dir, {recursive: true, force: true});
  run('uv', ['venv', '--python', PYTHON, '--quiet', dir]);
  refuseIfBlocked(name, python);      // before the packages: a blocked Python cannot install them, and uv's error would not say why
  run('uv', ['pip', 'install', '--quiet', ...(LITE ? ['--no-cache'] : []), '--python', python, '-r', join(root, 'pipeline', requirements)]);
  if (!imports()) { refuseIfBlocked(name, python); throw Error(`${name} environment installed but does not import correctly`); }
  console.log(`✓ ${name} environment`);
}

/** With Smart App Control on, stops setup and says so when this Python shows its block: it does not start at all (the
 *  launcher itself is blocked), or it starts without the two modules that downloads and checksums need (an import probe
 *  passes without them). Does nothing when Smart App Control is off or the Python is healthy. */
function refuseIfBlocked(name, python) {
  if (smartAppControl() !== 1) return;
  const starts = spawnSync(python, ['-c', 'pass']).status === 0;
  if (starts && spawnSync(python, ['-c', 'import _socket, _hashlib']).status === 0) return;
  const tail = 'Setup stopped and changed none of your security settings; see "Windows" in docs/GUIDE.md.';
  throw Error(starts
    ? `Windows Smart App Control blocked part of the Python that uv installed for the ${name} environment. ${tail}`
    : `Windows Smart App Control is on and the Python that uv installed for the ${name} environment does not start, which is how its block shows. ${tail}`);
}

/** Smart App Control on Windows 11: 1 = on (it blocks code Windows cannot verify, which the Python uv installs is), 2 = evaluating, 0 = off, null = not Windows or unknown. */
function smartAppControl() {
  if (!WIN) return null;
  const found = /VerifiedAndReputablePolicyState\s+REG_DWORD\s+0x([0-9a-f]+)/i.exec(spawnSync('reg', ['query', 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\CI\\Policy', '/v', 'VerifiedAndReputablePolicyState'], {encoding: 'utf8'}).stdout ?? '');
  return found ? parseInt(found[1], 16) : null;
}

try {
  if (WIN_ARM) console.log('Windows on ARM: using the x64 Python for the environments (the video tools have no ARM builds for Windows).');
  if (smartAppControl() === 1) console.log('! Windows Smart App Control is on. It may block parts of the Python that setup installs; if Windows reports a block, setup stops. Keep your protections on (docs/GUIDE.md, "Windows").');
  if (MEDIA_ONLY) { await media(); process.exit(0); }
  if (LITE) console.log('Lite setup: the voice, effects and browser for videos from a topic or script (about 1 GB).');
  await media(LITE);
  for (const command of ['uv', 'ffmpeg']) if (!has(command)) throw Error(`"${command}" is required and was not found on PATH.`);
  mkdirSync(tools, {recursive: true});
  venv('voice', paths.voicePython, 'requirements-voice.txt', 'import kokoro_onnx, phonemizer, soundfile');
  venv('effects', paths.effectsPython, 'requirements-effects.txt', 'import cv2, numpy, moderngl, PIL');
  if (!LITE) venv('transcribe', paths.transcribePython, 'requirements-transcribe.txt', 'import faster_whisper, av');
  else if (!existsSync(paths.transcribePython)) console.log('· footage tools left out (to edit your own clips later: npm run setup, about 600 MB more)');

  // The speech model (settings: transcribe.model, "small" unless changed): fetched now, so the first transcription does not wait for a download.
  mkdirSync(paths.transcribeModels, {recursive: true});
  const model = settings().transcribe?.model || 'small', speech = join(paths.transcribeModels, `faster-whisper-${model}`);
  if (existsSync(join(speech, 'model.bin'))) console.log(`✓ speech model: ${model}`);
  else if (existsSync(paths.transcribePython)) {
    console.log(`… downloading the ${model} speech model`);
    run(paths.transcribePython, ['-c', 'import sys; from faster_whisper.utils import download_model; download_model(sys.argv[1], output_dir=sys.argv[2])', model, speech]);
    console.log(`✓ speech model: ${model}`);
  }

  mkdirSync(paths.voiceModels, {recursive: true});
  for (const file of voiceModelFiles) {
    const target = join(paths.voiceModels, file.name);
    if (!existsSync(target) || await sha256(target) !== file.sha256) {
      console.log(`… downloading ${file.name}`);
      const response = await fetch(file.url);
      if (!response.ok) throw Error(`Could not download ${file.url} (${response.status})`);
      await pipeline(Readable.fromWeb(response.body), createWriteStream(target));
      if (await sha256(target) !== file.sha256) { rmSync(target); throw Error(`${file.name} does not match its expected checksum; removed it.`); }
    }
    console.log(`✓ voice model: ${file.name}`);
  }

  if (!findFile(paths.browser, browserName)) {
    console.log('… downloading headless browser'); run('npx', ['--yes', '@puppeteer/browsers', 'install', 'chrome-headless-shell@stable', '--path', paths.browser]);
  }
  console.log(`✓ headless browser`);
  console.log('\nSetup complete. Next: npm run dashboard, then ask your agent for a video (docs/REFERENCE.md has two walkthroughs).');
  if (LITE) console.log('Lite setup: the gallery and example videos are placeholders (npm run setup -- --media fetches them), and editing your own clips or narrating with your own recording needs a full npm run setup.');
} catch (error) { console.error('Setup failed: ' + error.message); process.exitCode = 1; }
