import { createTokenVerifier } from '@contentskills/shared';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// The real API with in-memory stores: MCP client -> MCP server -> API, nothing mocked in between.
import { AUTH_URL, SECRET, sign, startHarness, USER_A, type Harness } from '../../api/test/harness';
import faceless from '../../engine/test/fixtures/faceless-ai-voice.storyboard.json' with { type: 'json' };
import { buildMcpHttpServer } from '../src/server';
import { tools } from '../src/tools';

let harness: Harness;
let mcp: FastifyInstance;
let client: Client;
let mcpUrl: string;

async function connect(credential: string) {
  const connected = new Client({ name: 'test', version: '0' });
  await connected.connect(new StreamableHTTPClientTransport(new URL(mcpUrl), { requestInit: { headers: { authorization: `Bearer ${credential}` } } }));
  return connected;
}

async function call(name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  const [first] = result.content as { text: string }[];
  return { isError: result.isError === true, text: first!.text, json: () => JSON.parse(first!.text) };
}

beforeAll(async () => {
  harness = await startHarness();
  const apiAddress = harness.app.server.address();
  if (!apiAddress || typeof apiAddress === 'string') throw new Error('API did not start');
  mcp = buildMcpHttpServer({
    verifier: createTokenVerifier({ authUrl: AUTH_URL, jwtSecret: SECRET }),
    tools,
    apiUrl: `http://127.0.0.1:${apiAddress.port}`,
    publicUrl: 'http://mcp.test',
    webUrl: 'http://web.test',
    authorizationServer: `${AUTH_URL}/auth/v1`,
    logLevel: 'silent',
  });
  mcpUrl = `${await mcp.listen({ port: 0, host: '127.0.0.1' })}/mcp`;
  // As Supabase's OAuth server issues it: a user token naming the client it was granted to.
  client = await connect(await sign(USER_A, { clientId: 'claude-desktop' }));
});

afterAll(async () => {
  await client.close();
  await mcp.close();
  await harness.close();
});

describe('projects through MCP', () => {
  it('walks an agent from a broken storyboard to one waiting for the user', async () => {
    const broken = structuredClone(faceless) as unknown as { shots: { candidates: { background: { piece: string } }[] }[] };
    broken.shots[1]!.candidates[0]!.background.piece = 'scenes/does-not-exist';

    const created = (await call('contentskills_create_project', { name: 'demo', storyboard: broken })).json();
    expect(created.problems.join(' ')).toContain('scenes/does-not-exist');
    expect(created.next).toContain('Fix the 1 problem');

    const saved = (await call('contentskills_save_storyboard', { name: 'demo', storyboard: faceless, expectedRevision: created.revision })).json();
    expect(saved).toMatchObject({ revision: 2, problems: [], approval: 'none', reviewUrl: 'http://web.test/projects/demo' });
    expect(saved.runningOrder).toContain('Storyboard is valid.');
    expect(saved.next).toContain('stop and wait');

    const stale = await call('contentskills_save_storyboard', { name: 'demo', storyboard: faceless, expectedRevision: 1 });
    expect(stale.isError).toBe(true);
    expect(stale.text).toContain('has changed since you loaded it');

    const fetched = (await call('contentskills_get_project', { name: 'demo' })).json();
    expect(fetched.storyboard.title).toBe(faceless.title);
    expect((await call('contentskills_list_projects')).json()).toMatchObject([{ name: 'demo', approval: 'none' }]);
  });

  it('offers no way to approve, and the API refuses an agent that tries directly', async () => {
    expect(tools.some((tool) => /approv/i.test(tool.name))).toBe(false);
    harness.as(await sign(USER_A, { clientId: 'claude-desktop' }));
    expect((await harness.api.projects.approve({ params: { name: 'demo' }, body: { revision: 2 } })).status).toBe(403);

    // The user approves in the web app; the agent then sees it.
    harness.as(await sign(USER_A));
    expect((await harness.api.projects.approve({ params: { name: 'demo' }, body: { revision: 2 } })).ok).toBe(true);
    const after = (await call('contentskills_get_project', { name: 'demo' })).json();
    expect(after).toMatchObject({ approval: 'approved' });
    expect(after.next).toContain('contentskills_start_job');
  });
});

describe('rendering through MCP', () => {
  it('uploads a file through a link and starts a job, which the API queues', async () => {
    const link = (await call('contentskills_create_upload_url', { name: 'demo', path: 'assets/photo.jpg', contentType: 'image/jpeg' })).json();
    expect(link.upload.method).toBe('PUT');
    harness.storage.put(link.upload.url.replace('memory://upload/', ''), 'bytes');
    expect((await call('contentskills_complete_upload', { name: 'demo', fileId: link.fileId })).json()).toMatchObject({ status: 'ready', use: 'projects/demo/assets/photo.jpg' });
    expect((await call('contentskills_list_files', { name: 'demo', prefix: 'assets/' })).json()).toMatchObject([{ path: 'assets/photo.jpg' }]);

    const job = (await call('contentskills_start_job', { name: 'demo', kind: 'make' })).json();
    expect(job).toMatchObject({ kind: 'make', status: 'queued' });
    expect(harness.queue.messages.at(-1)).toEqual({ queue: 'render', message: { jobId: job.jobId } });
    expect((await call('contentskills_get_job', { jobId: job.jobId })).json().next).toContain('Still working');

    const second = await call('contentskills_start_job', { name: 'demo', kind: 'stills' });
    expect(second.text).toContain('already has a job');
  });

  it('is refused a final video for a storyboard the user has not approved', async () => {
    await call('contentskills_create_project', { name: 'unapproved', storyboard: faceless });
    const refused = await call('contentskills_start_job', { name: 'unapproved', kind: 'make' });
    expect(refused.isError).toBe(true);
    expect(refused.text).toContain('only made from a storyboard the user approved');
  });
});

describe('writing skills through MCP', () => {
  it('offers the playbooks as prompts and as tools, adapted to the hosted app', async () => {
    const { prompts } = await client.listPrompts();
    expect(prompts.map((prompt) => prompt.name)).toContain('post-writer');
    // The beginner walkthroughs come the same way, one per platform, with Blotato's link still tagged.
    expect(prompts.map((prompt) => prompt.name)).toEqual(expect.arrayContaining(['automate-instagram', 'automate-youtube', 'automate-linkedin', 'automate-facebook', 'automate-twitter']));
    const walkthrough = (await call('contentskills_get_skill', { id: 'automate-facebook' })).json().playbook;
    expect(walkthrough).toContain('blotato_create_automation');
    expect(walkthrough).toContain('utm_source=contentskills&utm_medium=agent&utm_campaign=contentskills&utm_content=automate-facebook');
    expect((await call('contentskills_get_skill', { id: 'automate-twitter' })).json().playbook).not.toContain('blotato_create_automation');

    const prompt = await client.getPrompt({ name: 'viral-hooks', arguments: { request: 'a hook about anvils for LinkedIn' } });
    const text = (prompt.messages[0]!.content as { text: string }).text;
    expect(text).toContain('contentskills_get_brand_brief');
    expect(text).toContain('100 proven hook frameworks');
    expect(text).toContain('The request: a hook about anvils for LinkedIn');

    // The skills are this repository's own, written for the service: they name its tools, and nothing is prepended.
    const brief = (await call('contentskills_get_skill', { id: 'brand-brief' })).json().playbook;
    expect(brief).toContain('contentskills_save_brand_brief');
    expect(brief).not.toContain('npm run');

    // The video playbook, with each local command mapped to its tool; and a local skill with its scripts.
    const video = (await call('contentskills_get_skill', { id: 'make-video' })).json();
    expect(video.playbook).toContain('contentskills_start_job');
    expect(video.playbook).not.toContain('written for a local checkout');
    expect(video.playbook.length).toBeGreaterThan(15_000);
    expect((await call('contentskills_get_skill', { id: 'video-rules' })).json().playbook).toContain('visual plan');
    // A look is a theme, not a playbook: asking for one by a theme's name says where its rules are.
    const look = await call('contentskills_get_skill', { id: 'collage' });
    expect(look.isError).toBe(true);
    expect(look.text).toContain('contentskills_get_theme {"slug": "collage"}');
    expect((await call('contentskills_get_skill', { id: 'no-such-playbook' })).text).toContain('That skill was not found');
    const generate = (await call('contentskills_get_skill', { id: 'generate' })).json();
    expect(generate.playbook).toMatch(/own (machine|computer)/);
    expect(generate.files).toEqual(expect.arrayContaining(['animate.sh', 'models/nano-banana-2.md']));
    expect((await call('contentskills_get_skill_file', { id: 'generate', path: 'animate.sh' })).json().text).toContain('#!/');
    expect((await call('contentskills_get_skill_file', { id: 'generate', path: '../../../.env' })).isError).toBe(true);
    await call('contentskills_save_brand_brief', { brief: '# Acme' });
    expect((await call('contentskills_get_brand_brief')).json()).toEqual({ brief: '# Acme' });
  });

  it('reads settings, and tracks the user’s notes', async () => {
    expect((await call('contentskills_get_settings')).json()).toMatchObject({ settings: { me: { handle: 'yourhandle' } }, style: null });
    const note = (await call('contentskills_add_note', { name: 'demo', note: 'make the chart bigger', start: 3, end: 5 })).json();
    await call('contentskills_update_note', { name: 'demo', id: note.id, status: 'done', reply: 'Chart is bigger.' });
    expect((await call('contentskills_list_notes', { name: 'demo', status: 'done' })).json()).toMatchObject([{ id: note.id, reply: 'Chart is bigger.' }]);
    expect((await call('contentskills_list_templates')).json()).toHaveLength(7);
  });
});

describe('receiving notes through MCP', () => {
  const listener = 'e2elistener1';
  const receive = async (args: Record<string, unknown> = {}) => (await call('contentskills_receive_notes', { name: 'demo', listener, ...args })).json();

  it('hands a listening agent what the user sends, until it says it has it', async () => {
    const note = (await call('contentskills_add_note', { name: 'demo', note: 'slower here', start: 1, end: 2 })).json();
    expect(await receive({ start: true })).toEqual({ replaced: false, kind: 'shots', marks: [] });

    // Sending is the person's button: no tool does it.
    expect(tools.some((tool) => /send/.test(tool.name))).toBe(false);
    harness.as(await sign(USER_A));
    expect(await harness.api.marks.send({ params: { name: 'demo' }, body: { ids: [note.id] } })).toMatchObject({ ok: true, data: { listening: true } });

    const given = await receive();
    expect(given.marks).toMatchObject([{ id: note.id, note: 'slower here', status: 'in-progress', receivedAt: null }]);
    // Acknowledged by its id and the time it was sent, as given; another time is another version of it.
    expect((await receive({ received: [{ id: note.id, sentAt: '2026-01-01T00:00:00.000Z' }] })).marks).toHaveLength(1);
    expect((await receive({ received: [{ id: note.id, sentAt: given.marks[0].sentAt }] })).marks).toEqual([]);
    expect((await receive({ listener: 'e2elistener2', start: true })).replaced).toBe(false);
    expect((await receive()).replaced).toBe(true);
    expect(await receive({ listener: 'e2elistener2', stop: true })).toEqual({ replaced: false, kind: 'shots', marks: [] });

    const listed = await harness.api.marks.list({ params: { name: 'demo' } });
    expect(listed.ok && listed.data.listening).toBe(false);
    expect(listed.ok && listed.data.marks.find((mark) => mark.id === note.id)?.receivedAt).toBeTruthy();
  });

  it('refuses a listener id or a note id that is not one, and says when there is no such project', async () => {
    expect((await call('contentskills_receive_notes', { name: 'demo', listener: 'NO' })).isError).toBe(true);
    expect((await call('contentskills_receive_notes', { name: 'demo', listener, received: [{ id: '3; drop', sentAt: '2026-01-01T00:00:00.000Z' }] })).isError).toBe(true);
    expect((await call('contentskills_receive_notes', { name: 'demo', listener, received: ['m1'] })).isError).toBe(true);
    expect((await call('contentskills_receive_notes', { name: 'demo', listener, received: [{ id: 'm1', sentAt: 'just now' }] })).isError).toBe(true);
    expect((await call('contentskills_receive_notes', { name: 'nowhere', listener })).text).toContain('That project was not found');
  });
});

describe('signing in to MCP', () => {
  it('accepts one of the user’s API keys, and stops accepting it once revoked', async () => {
    harness.as(await sign(USER_A));
    const created = await harness.api.apiKeys.create({ body: { name: 'cursor' } });
    if (!created.ok) throw new Error(created.error.message);

    const withKey = await connect(created.data.key);
    const result = await withKey.callTool({ name: 'contentskills_whoami', arguments: {} });
    expect(JSON.parse((result.content as { text: string }[])[0]!.text).id).toBe(USER_A);
    await withKey.close();

    await harness.api.apiKeys.revoke({ params: { id: created.data.record.id } });
    await expect(connect(created.data.key)).rejects.toThrow();
  });

  it('tells the client how the tools fit together', async () => {
    expect(client.getInstructions()).toContain('Only the user can approve');
  });
});

describe('library through MCP', () => {
  it('describes every tool with a JSON Schema an MCP client can read', async () => {
    const { tools: listed } = await client.listTools();
    expect(listed.map((tool) => tool.name)).toEqual(tools.map((tool) => tool.name));
    for (const tool of listed) {
      expect(tool.inputSchema.type, tool.name).toBe('object');
      expect(tool.description!.length, tool.name).toBeGreaterThan(40);
    }
    expect(listed.find((tool) => tool.name === 'contentskills_delete_theme')?.annotations?.destructiveHint).toBe(true);
  });

  it('lets an agent pick a theme, read it and find a piece to use', async () => {
    const themes = (await call('contentskills_list_themes')).json() as { slug: string; categories: Record<string, number> }[];
    expect(themes.find((theme) => theme.slug === 'modern')?.categories.overlays).toBe(17);

    const theme = (await call('contentskills_get_theme', { slug: 'modern' })).json();
    expect(theme.categories.find((category: { id: string }) => category.id === 'overlays').usage).toContain('"piece": "overlays/big-word"');

    const found = (await call('contentskills_list_library_items', { slug: 'modern', category: 'overlays', search: 'big word' })).json();
    expect(found.items[0]).toMatchObject({ use: 'overlays/big-word', name: 'Big word' });

    const sounds = (await call('contentskills_list_library_items', { slug: 'shared', category: 'sfx', search: 'thump' })).json();
    expect(sounds.items[0].use).toBe('thump');
  });

  it('lets an agent make, change and delete a brand theme, and explains refusals', async () => {
    const created = await call('contentskills_create_theme', {
      slug: 'acme',
      extends: 'glass',
      title: 'Acme',
      manifest: { look: { accent: '#FF5500' } },
    });
    expect(created.isError).toBe(false);
    expect(created.json().manifest.look).toMatchObject({ accent: '#FF5500', head: 'Inter Tight' });

    const refused = await call('contentskills_create_theme', { slug: 'acme-2', extends: 'glass', title: 'Acme', manifest: { look: { accent: 'orange' } } });
    expect(refused.isError).toBe(true);
    expect(refused.text).toContain('look.accent must be a hex colour');

    const updated = await call('contentskills_update_theme', { slug: 'acme', title: 'Acme Inc' });
    expect(updated.json().title).toBe('Acme Inc');

    expect((await call('contentskills_update_theme', { slug: 'glass', title: 'x' })).text).toContain('Built-in themes cannot be changed');

    expect((await call('contentskills_delete_theme', { slug: 'acme' })).json()).toEqual({ deleted: true });
    expect((await call('contentskills_get_theme', { slug: 'acme' })).isError).toBe(true);
  });
});
