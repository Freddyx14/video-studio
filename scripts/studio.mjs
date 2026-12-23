#!/usr/bin/env node
// Every tool of the agent server, as one command. An agent that can run a command needs nothing else: no connection to
// add, nothing to approve in its settings, no new session. It starts the studio by itself when it is off.
//
//   studio.mjs open                          start the studio if it is off, and print its address
//   studio.mjs guide                         how to work: the instructions a connected agent receives
//   studio.mjs tools                         every tool, one line each
//   studio.mjs help <tool>                   what a tool does and what it takes
//   studio.mjs <tool> ['<json>' | @file | -]  run a tool ("-" reads the JSON from stdin)
//   studio.mjs add <project> <file> [path]   copy a file into a project of the studio, on this same computer
//   studio.mjs wait <jobId>                  follow a job until it ends (returns after 8 minutes if it has not)
//   studio.mjs more <id> <part>              the next part of a long answer
//
// `contentskills_` can be left out of a tool's name. No dependencies: it runs from a copy or a link, before npm install.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { closeSync, createReadStream, existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const at = (name, fallback) => `http://localhost:${process.env[name] ?? fallback}`;
const WEB = at('WEB_PORT', 3000);
const MCP = process.env.STUDIO_MCP_URL ?? `${at('MCP_PORT', 4100)}/mcp`;
const PREFIX = 'contentskills_';
const PART = 24_000; // Agents cut the output of a command at about 30,000 characters.
const ANSWERS = join(tmpdir(), 'video-studio-answers');
const TYPES = {
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.json': 'application/json', '.md': 'text/markdown', '.txt': 'text/plain',
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
class Problem extends Error {}

// --- The studio itself
const answers = async (url) => {
  try {
    await fetch(url, { signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
};
const isOn = async () => (await answers(MCP)) && (await answers(WEB));

async function turnOn() {
  // A server named by hand is somebody else's to start.
  if (process.env.STUDIO_MCP_URL || (await isOn())) return;
  if (!existsSync(join(root, 'node_modules')) || !existsSync(join(root, '.pipeline/.tools'))) {
    throw new Problem(`Video Studio is not installed yet. Run this in ${root}:  npm run setup`);
  }
  const data = join(root, '.data');
  mkdirSync(data, { recursive: true });
  const log = join(data, 'studio.log');
  const lock = join(data, 'starting.lock');
  // Two commands at once must not start two studios: they would open the same database.
  if (existsSync(lock) && Date.now() - statSync(lock).mtimeMs > 180_000) rmSync(lock, { force: true });
  let mine = false;
  try {
    closeSync(openSync(lock, 'wx'));
    mine = true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  try {
    let ended = false;
    if (mine) {
      console.error('Starting Video Studio…');
      const out = openSync(log, 'w');
      const child = spawn('npm', ['start'], { cwd: root, detached: true, stdio: ['ignore', out, out], shell: process.platform === 'win32', windowsHide: true });
      child.on('error', () => (ended = true));
      child.on('exit', () => (ended = true));
      child.unref();
    }
    for (const end = Date.now() + 150_000; Date.now() < end; await sleep(1000)) {
      if (await isOn()) return;
      if (ended) break;
    }
    throw new Problem(`Video Studio did not start. The end of ${log}:\n${existsSync(log) ? readFileSync(log, 'utf8').slice(-1500) : ''}`);
  } finally {
    if (mine) rmSync(lock, { force: true });
  }
}

// --- The agent server, over plain HTTP
let nextId = 0;
async function rpc(method, params) {
  const response = await fetch(MCP, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++nextId, method, params }),
  });
  const text = await response.text();
  const body = text.trimStart().startsWith('{') ? text : (text.split('\n').filter((line) => line.startsWith('data:')).at(-1)?.slice(5) ?? '');
  let message;
  try {
    message = JSON.parse(body);
  } catch {
    throw new Problem(`The studio gave an answer that could not be read (HTTP ${response.status}).`);
  }
  if (message.error) throw new Problem(message.error.message ?? JSON.stringify(message.error));
  if (!message.result) throw new Problem(message.message ?? `The studio refused the request (HTTP ${response.status}).`);
  return message.result;
}
const initialize = () => rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'studio-command', version: '1' } });
const fullName = (name) => (name.startsWith(PREFIX) ? name : PREFIX + name);

async function callTool(name, input) {
  const result = await rpc('tools/call', { name: fullName(name), arguments: input });
  const text = (result.content ?? []).map((part) => part.text ?? `[${part.type}]`).join('\n');
  if (result.isError) throw new Problem(text);
  return text;
}
const callJson = async (name, input) => JSON.parse(await callTool(name, input));

// --- Printing: a long answer is kept, and given in parts
function showPart(id, part) {
  if (!/^[a-f0-9]{8}$/.test(id ?? '')) throw new Problem('Use the id the long answer gave:  more <id> <part>');
  const file = join(ANSWERS, `${id}.txt`);
  if (!existsSync(file)) throw new Problem('That answer is no longer kept. Run the tool again.');
  const text = readFileSync(file, 'utf8');
  const parts = Math.ceil(text.length / PART);
  if (!(part >= 1 && part <= parts)) throw new Problem(`That answer has parts 1 to ${parts}.`);
  console.log(text.slice((part - 1) * PART, part * PART));
  if (part < parts) console.log(`\n[Part ${part} of ${parts}. Read the rest before going on:  more ${id} ${part + 1}]`);
}
function show(text) {
  if (text.length <= PART) return console.log(text);
  mkdirSync(ANSWERS, { recursive: true, mode: 0o700 });
  for (const old of readdirSync(ANSWERS)) if (Date.now() - statSync(join(ANSWERS, old)).mtimeMs > 86_400_000) rmSync(join(ANSWERS, old), { force: true });
  const id = randomBytes(4).toString('hex');
  writeFileSync(join(ANSWERS, `${id}.txt`), text, { mode: 0o600 });
  showPart(id, 1);
}

function readInput(argument) {
  const text = argument === undefined ? '{}' : argument === '-' ? readFileSync(0, 'utf8') : argument.startsWith('@') ? readFileSync(argument.slice(1), 'utf8') : argument;
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Problem(`The input is not valid JSON (${error.message}). For long input or text with quotes, write it to a file and pass @file.`);
  }
}

async function add(project, file, path) {
  if (!project || !file) throw new Problem('Say the project and the file:  add <project> <file> [path]');
  if (!existsSync(file) || !statSync(file).isFile()) throw new Problem(`There is no file at ${file}`);
  const contentType = TYPES[extname(file).toLowerCase()];
  if (!contentType) throw new Problem(`${extname(file) || 'A file with no extension'} cannot be added. Use one of: ${Object.keys(TYPES).join(' ')}`);
  // A name from a phone or a screen recorder has spaces and accents; a project path cannot.
  const plain = basename(file, extname(file)).normalize('NFD').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'file';
  const target = path ?? `${contentType.startsWith('video/') ? 'raw' : contentType.startsWith('audio/') ? 'voice' : 'assets'}/${plain}${extname(file).toLowerCase()}`;
  const { fileId, upload: link } = await callJson('create_upload_url', { name: project, path: target, contentType });
  const sent = await fetch(link.url, { method: 'PUT', headers: { ...link.headers, 'content-length': String(statSync(file).size) }, body: createReadStream(file), duplex: 'half' });
  if (!sent.ok) throw new Problem(`The file could not be copied (HTTP ${sent.status}): ${(await sent.text()).slice(0, 300)}`);
  return callTool('complete_upload', { name: project, fileId });
}

async function wait(jobId) {
  if (!jobId) throw new Problem('Say which job:  wait <jobId>');
  for (const end = Date.now() + 480_000; ; await sleep(3000)) {
    const text = await callTool('get_job', { jobId });
    const { status } = JSON.parse(text);
    if (status === 'failed') throw new Problem(text);
    if ((status !== 'queued' && status !== 'running') || Date.now() > end) return text;
  }
}

const [command, ...rest] = process.argv.slice(2);
try {
  if (command === 'more') showPart(rest[0], Number(rest[1]));
  else if (command === undefined) console.log(readFileSync(import.meta.filename, 'utf8').split('\n').slice(4, 14).map((line) => line.slice(3).trimStart()).join('\n'));
  else {
    await turnOn();
    if (command === 'open') console.log(`Video Studio is on: ${WEB}`);
    else if (command === 'guide') show((await initialize()).instructions ?? '');
    else if (command === 'tools') show((await rpc('tools/list', {})).tools.map((tool) => `${tool.name}: ${tool.title}`).join('\n'));
    else if (command === 'help') {
      const tool = (await rpc('tools/list', {})).tools.find((candidate) => candidate.name === fullName(rest[0] ?? ''));
      if (!tool) throw new Problem(`There is no tool called "${rest[0] ?? ''}". List them with:  tools`);
      show(`${tool.name}\n${tool.description}\n\nInput:\n${JSON.stringify(tool.inputSchema, null, 1)}`);
    } else if (command === 'add') show(await add(...rest));
    else if (command === 'wait') show(await wait(rest[0]));
    else show(await callTool(command, readInput(rest[0])));
  }
} catch (error) {
  console.error(error instanceof Problem ? error.message : `Video Studio did not answer: ${error.message}`);
  process.exitCode = 1;
}
