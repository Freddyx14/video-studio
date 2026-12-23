import { createTokenVerifier } from '@contentskills/shared';
import type { FastifyInstance } from 'fastify';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// The command a student's agent runs, as a process of its own, against the real agent server and API.
import { AUTH_URL, SECRET, sign, startHarness, USER_A, type Harness } from '../../api/test/harness';
import { buildMcpHttpServer } from '../src/server';
import { tools } from '../src/tools';

const scripts = resolve(import.meta.dirname, '../../../scripts');
let harness: Harness;
let mcp: FastifyInstance;
let mcpUrl: string;
let folder: string;

const run = (script: string, args: string[], env: Record<string, string> = {}) =>
  new Promise<{ code: number; out: string; err: string }>((done) => {
    execFile(process.execPath, [script, ...args], { env: { ...process.env, STUDIO_MCP_URL: mcpUrl, ...env } }, (error, out, err) => done({ code: error ? Number(error.code ?? 1) : 0, out, err }));
  });
const studio = (...args: string[]) => run(join(scripts, 'studio.mjs'), args);

beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), 'studio-command-'));
  harness = await startHarness();
  const address = harness.app.server.address();
  if (!address || typeof address === 'string') throw new Error('API did not start');
  mcp = buildMcpHttpServer({
    verifier: createTokenVerifier({ authUrl: AUTH_URL, jwtSecret: SECRET }),
    tools,
    apiUrl: `http://127.0.0.1:${address.port}`,
    publicUrl: 'http://mcp.test',
    webUrl: 'http://web.test',
    authorizationServer: `${AUTH_URL}/auth/v1`,
    localToken: await sign(USER_A, { clientId: 'local-agent' }),
    logLevel: 'silent',
  });
  mcpUrl = `${await mcp.listen({ port: 0, host: '127.0.0.1' })}/mcp`;
});

afterAll(async () => {
  await mcp.close();
  await harness.close();
  rmSync(folder, { recursive: true, force: true });
});

describe('the studio command', () => {
  it('reaches every tool of the agent server, and its instructions', async () => {
    const listed = (await studio('tools')).out;
    for (const tool of tools) expect(listed).toContain(`${tool.name}: `);
    expect((await studio('guide')).out).toContain('Only the user can approve a storyboard');
    expect((await studio('help', 'create_upload_url')).out).toContain('"contentType"');
  });

  it('runs a tool with input from the line or from a file, with or without the prefix', async () => {
    const file = join(folder, 'input.json');
    writeFileSync(file, JSON.stringify({ name: 'desde-archivo' }));
    expect((await studio('create_project', '{"name":"desde-linea"}')).code).toBe(0);
    expect((await studio('contentskills_create_project', `@${file}`)).code).toBe(0);
    const names = (await studio('list_projects')).out;
    expect(names).toContain('desde-linea');
    expect(names).toContain('desde-archivo');
  });

  it('fails, and says why, when the tool, its input or the file is wrong', async () => {
    const missing = await studio('get_project', '{"name":"no-existe"}');
    expect(missing.code).toBe(1);
    expect(missing.err).toMatch(/no-existe|not found/i);
    expect((await studio('get_project', '{name}')).err).toContain('not valid JSON');
    expect((await studio('help', 'approve')).err).toContain('no tool called "approve"');
    expect((await studio('upload', 'desde-linea', join(folder, 'nada.mp4'))).err).toContain('There is no file');
  });

  it('gives a long answer in parts that add up to the whole', async () => {
    const first = await studio('get_skill', '{"id":"video-rules"}');
    const rules = JSON.stringify(readFileSync(resolve(scripts, '../docs/VIDEO-RULES.md'), 'utf8').trim().slice(-200)).slice(1, -1);
    expect(first.out.length).toBeLessThan(30_000);
    const [, total, id] = /\[Part 1 of (\d+)\. .*more ([a-f0-9]{8}) 2\]/.exec(first.out)!;
    let whole = first.out;
    for (let part = 2; part <= Number(total); part += 1) whole = (await studio('more', id!, String(part))).out;
    expect(whole).toContain(rules.slice(-80));
    expect((await studio('more', '../../etc', '1')).code).toBe(1);
  });
});

describe('installing the skill', () => {
  it('works from any folder through the installed copy, and leaves another skill of that name alone', async () => {
    const home = join(folder, 'claude');
    expect((await run(join(scripts, 'install-skill.mjs'), [], { CLAUDE_CONFIG_DIR: home })).code).toBe(0);
    const skill = join(home, 'skills/editar-video');
    expect(readFileSync(join(skill, 'SKILL.md'), 'utf8')).toContain(`node ${skill}/studio.mjs`);
    expect((await run(join(skill, 'studio.mjs'), ['tools'])).out).toContain('contentskills_create_project');

    const other = join(folder, 'other');
    mkdirSync(join(other, 'skills/editar-video'), { recursive: true });
    writeFileSync(join(other, 'skills/editar-video/SKILL.md'), 'mine');
    await run(join(scripts, 'install-skill.mjs'), [], { CLAUDE_CONFIG_DIR: other });
    expect(readFileSync(join(other, 'skills/editar-video/SKILL.md'), 'utf8')).toBe('mine');
  });
});
