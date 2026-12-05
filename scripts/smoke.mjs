#!/usr/bin/env node
// End-to-end check of a running local stack, as a brand-new user would use it:
// sign up, connect an agent with an API key, let the "agent" write a storyboard
// over MCP, draw stills, approve as the person, make the video with the built-in
// voice, leave and answer a note, and finish. Removes what it made.
//   npm start          (in another terminal; or npm run dev for the hosted stack)
//   npm run smoke
// On this computer's own install (npm start) there are no accounts: it uses the install's own user and agent.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
if (existsSync(resolve(root, '.env'))) process.loadEnvFile(resolve(root, '.env'));
const { SUPABASE_AUTH_URL: AUTH, SUPABASE_AUTH_PUBLISHABLE_KEY: PUBLISHABLE } = process.env;
const API = process.env.API_URL ?? 'http://localhost:4000';
const MCP = `${process.env.MCP_URL ?? 'http://localhost:4100'}/mcp`;
const PROJECT = 'smoke-test';
// The local install's identity, when that is what is running (see packages/local).
const localFile = resolve(process.env.CONTENTSKILLS_DATA ?? resolve(root, '.data'), 'local.json');
const LOCAL = process.argv.includes('--stack') || !existsSync(localFile) ? null : JSON.parse(readFileSync(localFile, 'utf8'));

let step = '';
const ok = (text) => console.log(`  ✓ ${text}`);
const expect = (condition, text) => {
  if (!condition) throw new Error(text);
  ok(text);
};

async function api(method, path, { token, body } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json().catch(() => null) };
}

async function tool(key, name, args = {}) {
  const response = await fetch(MCP, {
    method: 'POST',
    headers: { ...(key ? { authorization: `Bearer ${key}` } : {}), 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  });
  const { result } = await response.json();
  const text = result.content[0].text;
  if (result.isError) return { error: text };
  return JSON.parse(text);
}

async function finished(key, jobId, minutes = 12) {
  const until = Date.now() + minutes * 60_000;
  let last = '';
  while (Date.now() < until) {
    const job = await tool(key, 'contentskills_get_job', { jobId });
    if (job.step && job.step !== last) console.log(`    … ${(last = job.step)}`);
    if (job.status === 'succeeded' || job.status === 'failed') return job;
    await new Promise((done) => setTimeout(done, 3000));
  }
  throw new Error('the job did not finish in time');
}

const storyboard = {
  title: 'Smoke test',
  theme: 'minimal',
  visuals: 'minimal',
  voice: { provider: 'kokoro' },
  music: { name: 'smoke-bed', gain: -12, duck: 7 },
  shots: [
    { id: 'one', narration: 'This is a test of the whole system.', candidates: [{ background: { piece: 'scenes/backdrop' }, status: 'usable' }] },
    { id: 'two', narration: 'If you can hear this, it works.', transition: { name: 'punch_zoom', seconds: 0.2 }, candidates: [{ background: { piece: 'scenes/backdrop', props: { mode: 'light' } }, status: 'usable' }] },
  ],
};

try {
  let session, key, created = null;
  if (LOCAL) {
    step = 'Opening this computer’s own install';
    console.log(step);
    session = LOCAL.userToken;
    expect((await api('GET', '/v1/me', { token: session })).status === 200, 'the web app is the person, with no account or sign-in');
    // The agent connects with no key at all.
    key = null;
    expect(Boolean((await tool(key, 'contentskills_whoami')).id), 'an agent connects over MCP without a key');
    expect((await api('POST', '/v1/api-keys', { token: LOCAL.agentToken, body: { name: 'x' } })).status === 403, 'the agent cannot make keys of its own');
  } else {
    step = 'Signing up a new user';
    console.log(step);
    const email = `smoke-${Date.now()}@example.com`;
    const signup = await fetch(`${AUTH}/auth/v1/signup`, { method: 'POST', headers: { apikey: PUBLISHABLE, 'content-type': 'application/json' }, body: JSON.stringify({ email, password: `smoke-${Math.random().toString(36).slice(2)}-Aa1` }) });
    session = (await signup.json()).access_token;
    expect(Boolean(session), 'a new account can sign up and gets a session');
    expect((await api('GET', '/v1/me', { token: session })).data?.email === email, 'the API knows them');

    step = 'Connecting an agent';
    console.log(step);
    created = await api('POST', '/v1/api-keys', { token: session, body: { name: 'smoke test' } });
    key = created.data?.key;
    expect(key?.startsWith('csk_'), 'the person can create an API key');
    expect((await tool(key, 'contentskills_whoami')).email === email, 'the agent connects over MCP with it');
    expect((await api('POST', '/v1/api-keys', { token: key, body: { name: 'x' } })).status === 403, 'the agent cannot make keys of its own');
  }

  step = 'The agent reads the library and the playbook';
  console.log(step);
  const themes = await tool(key, 'contentskills_list_themes');
  expect(themes.filter((theme) => theme.kind === 'theme').length >= 17, 'all the themes are there');
  expect((await tool(key, 'contentskills_list_library_items', { slug: 'minimal', category: 'scenes', search: 'backdrop' })).items.length > 0, 'it can look up a piece');
  expect((await tool(key, 'contentskills_get_skill', { id: 'make-video' })).playbook.length > 10_000, 'it can read the make-video playbook');

  step = 'Adding a music bed of the person’s own';
  console.log(step);
  // Twelve seconds of a quiet two-note hum, written here so the test needs no file.
  const rate = 22050, samples = rate * 12, wav = Buffer.alloc(44 + samples * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + samples * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) wav.writeInt16LE(Math.round(6000 * (Math.sin((2 * Math.PI * 220 * i) / rate) + Math.sin((2 * Math.PI * 330 * i) / rate))), 44 + i * 2);
  // On this computer's own install the person is the same one every time: take away the bed an earlier run left.
  for (const old of (await api('GET', '/v1/music', { token: session })).data?.beds ?? []) {
    if (old.slug === 'smoke-bed') await api('DELETE', `/v1/music/${old.id}`, { token: session });
  }
  const bed = await tool(key, 'contentskills_add_music', { slug: 'smoke-bed', name: 'Smoke bed', fileName: 'hum.wav', seconds: 12, beatAt: 0 });
  expect((await fetch(bed.upload.url, { method: 'PUT', headers: bed.upload.headers, body: wav })).ok, 'the track goes to storage');
  expect((await tool(key, 'contentskills_complete_music', { id: bed.id })).status === 'ready', 'and the agent can name it in a storyboard');

  step = 'The agent writes a storyboard';
  console.log(step);
  await tool(key, 'contentskills_delete_project', { name: PROJECT });
  const broken = structuredClone(storyboard);
  broken.shots[0].candidates[0].background.piece = 'scenes/no-such-piece';
  const first = await tool(key, 'contentskills_create_project', { name: PROJECT, storyboard: broken });
  expect(first.problems?.some((problem) => problem.includes('no-such-piece')), 'a piece that does not exist is reported');
  const saved = await tool(key, 'contentskills_save_storyboard', { name: PROJECT, storyboard, expectedRevision: first.revision });
  expect(saved.problems?.length === 0, `the fixed storyboard is valid${saved.problems?.length ? `: ${saved.problems[0]}` : ''}`);
  expect(saved.next.includes('stop and wait'), 'the agent is told to stop for the user’s approval');

  step = 'Uploading a file';
  console.log(step);
  const upload = await tool(key, 'contentskills_create_upload_url', { name: PROJECT, path: 'assets/dot.png', contentType: 'image/png' });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const put = await fetch(upload.upload.url, { method: 'PUT', headers: upload.upload.headers, body: png });
  expect(put.ok, 'the file goes straight to storage through the signed link');
  expect((await tool(key, 'contentskills_complete_upload', { name: PROJECT, fileId: upload.fileId })).status === 'ready', 'and is confirmed');

  step = 'Drawing stills (no approval needed)';
  console.log(step);
  const stills = await finished(key, (await tool(key, 'contentskills_start_job', { name: PROJECT, kind: 'stills' })).jobId);
  expect(stills.status === 'succeeded' && stills.outputs.some((file) => file.path.startsWith('out/review/')), `the stills are drawn${stills.error ? `: ${stills.error.slice(-300)}` : ''}`);
  expect((await fetch(stills.outputs.find((file) => file.path.endsWith('.jpg')).url)).ok, 'and can be opened through their links');

  step = 'Approval belongs to the person';
  console.log(step);
  const refused = await tool(key, 'contentskills_start_job', { name: PROJECT, kind: 'make' });
  expect(refused.error?.includes('approved'), 'the video is refused before approval');
  expect((await api('POST', `/v1/projects/${PROJECT}/approval`, { token: key ?? LOCAL.agentToken, body: { revision: saved.revision } })).status === 403, 'the agent cannot approve');
  expect((await api('POST', `/v1/projects/${PROJECT}/approval`, { token: session, body: { revision: saved.revision } })).data?.approval?.approved, 'the person can');

  step = 'Making the video with the built-in voice';
  console.log(step);
  const make = await finished(key, (await tool(key, 'contentskills_start_job', { name: PROJECT, kind: 'make' })).jobId);
  const cut = make.outputs.find((file) => file.path === 'out/cut.mp4');
  if (make.status === 'failed') console.log(`    (the quality check did not pass: ${(make.error ?? '').split('\n').filter((line) => /FAIL/.test(line)).join(' | ').slice(0, 300)})`);
  expect(Boolean(cut) && cut.bytes > 20_000, `a video comes out${make.error ? ` (the quality check said: ${make.error.split('\n').find((line) => line.includes('FAIL')) ?? 'failed'})` : ''}`);
  expect((await fetch(cut.url)).ok, 'and can be downloaded through its link');
  expect((await tool(key, 'contentskills_list_music')).some((item) => item.slug === 'smoke-bed'), 'with the person’s music under the voice');

  step = 'Review notes';
  console.log(step);
  const mark = await api('POST', `/v1/projects/${PROJECT}/marks`, { token: session, body: { start: 0.5, end: 1.5, note: 'make this brighter' } });
  expect(mark.data?.id === 'm1', 'the person leaves a note on the video');
  expect((await tool(key, 'contentskills_list_notes', { name: PROJECT, status: 'open' })).length === 1, 'the agent sees it');
  await tool(key, 'contentskills_update_note', { name: PROJECT, id: 'm1', status: 'done', reply: 'Made it brighter.' });
  expect((await api('GET', `/v1/projects/${PROJECT}/marks`, { token: session })).data.marks[0].reply === 'Made it brighter.', 'and answers it');

  step = 'Finishing';
  console.log(step);
  const project = await api('GET', `/v1/projects/${PROJECT}`, { token: session });
  expect(Boolean(project.data.madeAt) && project.data.approval.approved && project.data.sections.length > 0, 'the project knows a video exists and lays out its sections');
  expect(Boolean((await api('POST', `/v1/projects/${PROJECT}/final`, { token: session, body: {} })).data?.finishedAt), 'the person marks it finished');

  step = 'Cleaning up';
  console.log(step);
  expect((await api('DELETE', `/v1/projects/${PROJECT}`, { token: session })).status === 200, 'the test project is deleted');
  expect((await api('DELETE', `/v1/music/${bed.id}`, { token: session })).status === 200, 'and its music bed');
  if (created) await api('DELETE', `/v1/api-keys/${created.data.record.id}`, { token: session });
  console.log('\nEverything works.');
} catch (error) {
  console.error(`\n  ✗ ${step}: ${error.message}`);
  process.exit(1);
}
