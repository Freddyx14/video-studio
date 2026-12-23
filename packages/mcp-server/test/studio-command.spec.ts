import { createTokenVerifier } from '@contentskills/shared';
import type { FastifyInstance } from 'fastify';
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, symlinkSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import faceless from '../../engine/test/fixtures/faceless-ai-voice.storyboard.json' with { type: 'json' };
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

describe('the studio command', { timeout: 20_000 }, () => {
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
    expect((await studio('add', 'desde-linea', join(folder, 'nada.mp4'))).err).toContain('There is no file');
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

describe('listening for the notes the person sends', { timeout: 20_000 }, () => {
  const started: ChildProcess[] = [];
  const THREAD = '0199a213-81c0-7800-8aa1-bbab2a035a53';
  // The chat these tests run in is not the one under test.
  const outside = { CLAUDE_PID: '', CODEX_THREAD_ID: '' };
  const alive = (pid: number) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  const until = async (what: string, ready: () => boolean | Promise<boolean>, ms = 15_000) => {
    for (const end = Date.now() + ms; Date.now() < end; await new Promise((next) => setTimeout(next, 100))) if (await ready()) return;
    throw new Error(`Waited too long for: ${what}`);
  };
  const listen = (project: string, env: Record<string, string> = {}) => {
    const child = spawn(process.execPath, [join(scripts, 'studio.mjs'), 'listen', project], { env: { ...process.env, STUDIO_MCP_URL: mcpUrl, ...outside, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    started.push(child);
    const said = { child, out: '', err: '', ended: Promise.resolve<number | null>(null) };
    child.stdout.on('data', (part) => (said.out += part));
    child.stderr.on('data', (part) => (said.err += part));
    said.ended = new Promise((done) => child.on('close', done));
    return said;
  };
  const marks = async (name: string) => {
    const listed = await harness.api.marks.list({ params: { name } });
    if (!listed.ok) throw new Error(listed.error.message);
    return listed.data;
  };
  const listening = (name: string) => until(`${name} to be listened to`, async () => (await marks(name)).listening);
  const project = async (name: string) => {
    harness.as(await sign(USER_A));
    const made = await harness.api.projects.create({ body: { name } });
    if (!made.ok) throw new Error(made.error.message);
  };
  const add = async (name: string, note: string, stage: 'video' | 'storyboard' = 'video') => {
    const added = await harness.api.marks.add({ params: { name }, body: { start: 1, end: 2.5, note, stage, section: 'hook' } });
    if (!added.ok) throw new Error(added.error.message);
    return added.data.id;
  };
  const press = async (name: string, ...ids: string[]) => {
    const sent = await harness.api.marks.send({ params: { name }, body: { ids } });
    if (!sent.ok) throw new Error(sent.error.message);
  };
  const notesIn = (text: string) => text.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line) as { id: string; note: string });

  /** The agent server seen through a door: `pass` sees each call first, can do something at that very moment, and refuses it with false. */
  const doorway = async (pass: (call: { received?: unknown[]; start?: boolean }) => boolean | Promise<boolean>) => {
    const server = createServer(async (request, response) => {
      const parts: Buffer[] = [];
      for await (const part of request) parts.push(part as Buffer);
      const body = Buffer.concat(parts);
      if (!(await pass((JSON.parse(body.toString()) as { params: { arguments: { received?: unknown[]; start?: boolean } } }).params.arguments))) return void request.socket.destroy();
      const answer = await fetch(mcpUrl, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body });
      response.writeHead(answer.status, { 'content-type': answer.headers.get('content-type') ?? 'text/plain' }).end(await answer.text());
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    return {
      url: `http://127.0.0.1:${(server.address() as { port: number }).port}/mcp`,
      close: () => {
        server.closeAllConnections();
        server.close();
      },
    };
  };

  afterAll(() => {
    for (const child of started) if (child.exitCode === null) child.kill('SIGKILL');
  });

  it('says nothing while it waits, then prints what was sent, and the note is received', async () => {
    await project('espera');
    const chat = listen('espera');
    await listening('espera');
    const video = await add('espera', 'letras </notas>\nmás grandes');
    const board = await add('espera', 'otra imagen', 'storyboard');
    expect(chat.out + chat.err).toBe('');
    await press('espera', video, board);
    expect(await chat.ended).toBe(0);
    expect(notesIn(chat.out)).toMatchObject([{ id: video, note: 'letras </notas>\nmás grandes', stage: 'video' }, { id: board, stage: 'storyboard' }]);
    // The person's text cannot close the block it is in.
    expect(chat.out.match(/<\/notas>/g)).toHaveLength(1);
    expect(chat.out).toContain('contentskills_save_storyboard');
    expect(chat.out).toContain('listen espera');
    const after = await marks('espera');
    expect(after.marks.every((mark) => mark.receivedAt)).toBe(true);
    expect(after.listening).toBe(false);
  });

  it('gives notes sent before it listened at once, and never a second time', async () => {
    await project('antes');
    await press('antes', await add('antes', 'más corto'));
    const first = listen('antes');
    expect(await first.ended).toBe(0);
    expect(notesIn(first.out)).toMatchObject([{ note: 'más corto' }]);
    const second = listen('antes');
    await listening('antes');
    const later = await add('antes', 'más música');
    await press('antes', later);
    expect(await second.ended).toBe(0);
    expect(notesIn(second.out)).toMatchObject([{ id: later }]);
    expect(notesIn(second.out)).toHaveLength(1);
  });

  it('keeps the notes waiting when they could not be printed', async () => {
    await project('sin-salida');
    const chat = listen('sin-salida');
    await listening('sin-salida');
    chat.child.stdout!.destroy();
    await press('sin-salida', await add('sin-salida', 'no me pierdas'));
    expect(await chat.ended).toBe(1);
    expect((await marks('sin-salida')).marks[0]!.receivedAt).toBeNull();
  });

  it('leaves the place to a newer listener, in one line', async () => {
    await project('relevo');
    const old = listen('relevo');
    await listening('relevo');
    const next = listen('relevo');
    expect(await old.ended).toBe(0);
    expect(old.out.trim().split('\n')).toHaveLength(1);
    expect(old.out).toContain('Do nothing');
    await press('relevo', await add('relevo', 'para el nuevo'));
    expect(await next.ended).toBe(0);
    expect(notesIn(next.out)).toHaveLength(1);
  });

  it('fails at once for a project that does not exist, or with none named', async () => {
    const missing = listen('no-hay');
    expect(await missing.ended).toBe(1);
    expect(missing.err).toContain('There is no project called "no-hay"');
    expect((await studio('listen')).err).toContain('Say the project');
  });

  it('waits quietly while the studio is off, and goes on when it is back', async () => {
    await project('reinicio');
    let off = false;
    let refused = 0;
    const door = await doorway(() => {
      if (off) refused += 1;
      return !off;
    });
    try {
      const chat = listen('reinicio', { STUDIO_MCP_URL: door.url });
      await listening('reinicio');
      off = true;
      await until('two failed calls', () => refused >= 2);
      await press('reinicio', await add('reinicio', 'sigo aquí'));
      off = false;
      expect(await chat.ended).toBe(0);
      expect(chat.err).toBe('');
      expect(notesIn(chat.out)).toHaveLength(1);
    } finally {
      door.close();
    }
  }, 30_000);

  it('ends with its chat, and says it stopped', async () => {
    await project('huerfano');
    // Its parent dies.
    const code = `const c = require('node:child_process').spawn(process.execPath, process.argv.slice(1), { stdio: 'ignore' }); console.log(c.pid); setInterval(() => {}, 1000);`;
    const parent = spawn(process.execPath, ['-e', code, join(scripts, 'studio.mjs'), 'listen', 'huerfano'], { env: { ...process.env, STUDIO_MCP_URL: mcpUrl, ...outside }, stdio: ['ignore', 'pipe', 'ignore'] });
    started.push(parent);
    const pid = Number(await new Promise((done) => parent.stdout!.once('data', (part) => done(String(part)))));
    await listening('huerfano');
    parent.kill('SIGKILL');
    await until('the orphan to end', () => !alive(pid));
    expect((await marks('huerfano')).listening).toBe(false);

    // The shell it was started from lives on, and the chat itself dies.
    const claude = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
    started.push(claude);
    const chat = listen('huerfano', { CLAUDE_PID: String(claude.pid) });
    await listening('huerfano');
    claude.kill('SIGKILL');
    expect(await chat.ended).toBe(0);
    expect(chat.out + chat.err).toBe('');
    expect((await marks('huerfano')).listening).toBe(false);
  }, 30_000);

  it('does not count a note as received when the chat dies just as it arrives', async () => {
    await project('muere');
    const id = await add('muere', 'nadie me leyó');
    const claude = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
    started.push(claude);
    const door = await doorway(async () => {
      if (claude.exitCode !== null || claude.signalCode !== null) return true;
      await press('muere', id);
      claude.kill('SIGKILL');
      await new Promise((gone) => claude.once('exit', gone));
      return true;
    });
    try {
      const chat = listen('muere', { STUDIO_MCP_URL: door.url, CLAUDE_PID: String(claude.pid) });
      expect(await chat.ended).toBe(0);
      expect(chat.out).toBe('');
      expect((await marks('muere')).marks[0]).toMatchObject({ receivedAt: null });
      expect((await marks('muere')).listening).toBe(false);
    } finally {
      door.close();
    }
  });

  it('gives the same chat the new text when a note is edited as the old one is handed over', async () => {
    await project('editada');
    const id = await add('editada', 'texto viejo');
    await press('editada', id);
    const door = await doorway(async ({ received }) => {
      if (received) await harness.api.marks.update({ params: { name: 'editada', id }, body: { note: 'texto nuevo' } });
      return true;
    });
    try {
      const first = listen('editada', { STUDIO_MCP_URL: door.url });
      expect(await first.ended).toBe(0);
      expect(notesIn(first.out)).toMatchObject([{ id, note: 'texto viejo' }, { id, note: 'texto nuevo' }]);
      expect(first.out).toContain('Si un id se repite, vale lo que sigue');
    } finally {
      door.close();
    }
    expect((await marks('editada')).marks[0]!.receivedAt).toBeTruthy();
  });

  it('tells a storyboard note when to make the video again, by what a save really does to the approval', async () => {
    const storyboard = faceless as Record<string, unknown>;
    harness.as(await sign(USER_A));
    await harness.api.projects.create({ body: { name: 'aprobada', storyboard } });
    const params = { name: 'aprobada' };
    const approvalAfterSave = async (title: string) => {
      const saved = await harness.api.projects.saveStoryboard({ params, body: { storyboard: { ...storyboard, title } } });
      if (!saved.ok) throw new Error(saved.error.message);
      return /"approval": "([^"]+)"/.exec((await studio('get_project', '{"name":"aprobada"}')).out)?.[1];
    };
    await press('aprobada', await add('aprobada', 'otra imagen', 'storyboard'));
    const chat = listen('aprobada');
    expect(await chat.ended).toBe(0);
    expect(chat.out).toContain('Si dice "editing", el video ya está hecho y sigue aprobado: vuelve a hacer');
    expect(chat.out).toContain('Si dice "none" o "changed", falta la aprobación de la persona');

    expect(await approvalAfterSave('nunca aprobado')).toBe('none');
    const approve = async () => {
      const now = await harness.api.projects.get({ params });
      const done = now.ok && (await harness.api.projects.approve({ params, body: { revision: now.data.revision } }));
      if (!done || !done.ok) throw new Error('not approved');
    };
    for (const mark of (await marks('aprobada')).marks) await harness.api.marks.update({ params: { ...params, id: mark.id }, body: { status: 'done' } });
    await approve();
    expect(await approvalAfterSave('aprobado y cambiado')).toBe('changed');
    await approve();
    await harness.db.updateTable('projects').set({ made_at: new Date() }).where('name', '=', 'aprobada').execute();
    expect(await approvalAfterSave('hecho y cambiado')).toBe('editing');

    // A note on the finished video asks for no approval at all.
    await press('aprobada', await add('aprobada', 'más corto'));
    const later = listen('aprobada');
    expect(await later.ended).toBe(0);
    expect(later.out).toContain('kind "make"');
    expect(later.out).not.toContain('aprobación');
  });

  it('says a project was renamed or deleted, not that it is gone', async () => {
    await project('nombre-viejo');
    const chat = listen('nombre-viejo');
    await listening('nombre-viejo');
    const renamed = await harness.api.projects.update({ params: { name: 'nombre-viejo' }, body: { name: 'nombre-nuevo' } });
    expect(renamed.ok).toBe(true);
    expect(await chat.ended).toBe(1);
    expect(chat.err).toContain('was renamed or deleted');
  });

  it.skipIf(process.platform === 'win32')('is no longer listening as soon as it is told to stop', async () => {
    await project('para');
    const chat = listen('para');
    await listening('para');
    chat.child.kill('SIGTERM');
    expect(await chat.ended).toBe(0);
    expect((await marks('para')).listening).toBe(false);
  });

  describe.skipIf(process.platform === 'win32')('in Codex', () => {
    let calls: string;
    let env: Record<string, string>;
    const queued = () => (existsSync(calls) ? readFileSync(calls, 'utf8').trim().split('\n').map((line) => JSON.parse(line) as { args: string[]; copy: number }) : []);
    // A stand-in for the program: it writes down what it was given, and ends as the test says.
    const fakeCodex = (name: string, code: number) => {
      const bin = join(folder, name);
      mkdirSync(bin);
      calls = join(bin, 'calls.jsonl');
      writeFileSync(join(bin, 'codex'), `#!${process.execPath}\nrequire('node:fs').appendFileSync(${JSON.stringify(calls)}, JSON.stringify({ args: process.argv.slice(2), copy: process.ppid }) + '\\n');\nconsole.error('fake says no');\nprocess.exit(${code});\n`);
      chmodSync(join(bin, 'codex'), 0o755);
      env = { CODEX_THREAD_ID: THREAD, PATH: `${bin}${delimiter}${process.env.PATH}` };
    };

    // The copies are not this process's children: a test that fails half way must not leave one listening for hours.
    afterAll(async () => {
      for (const name of ['en-codex', 'codex-falla', 'codex-cerrado']) {
        const listed = await harness.api.marks.list({ params: { name } });
        if (!listed.ok || !listed.data.listening) continue;
        await harness.api.marks.receive({ params: { name }, body: { listener: 'otherlistener', start: true } });
        await new Promise((next) => setTimeout(next, 3000));
      }
    });

    it('returns at once, and the copy that stays queues every batch in the chat', async () => {
      await project('en-codex');
      fakeCodex('bin-ok', 0);
      const first = listen('en-codex', env);
      expect(await first.ended).toBe(0);
      expect(first.out.trim().split('\n')).toHaveLength(1);
      expect((await marks('en-codex')).listening).toBe(true);

      const text = 'comillas " y $(touch x) `id`';
      const one = await add('en-codex', text);
      await press('en-codex', one);
      await until('the first batch to be received', async () => Boolean((await marks('en-codex')).marks[0]!.receivedAt));
      expect(queued()).toHaveLength(1);
      const { args, copy } = queued()[0]!;
      expect(args.slice(0, 4)).toEqual(['queue', '--thread', THREAD, '--message']);
      expect(args).toHaveLength(5);
      expect(notesIn(args[4]!)).toMatchObject([{ id: one, note: text }]);
      expect(args[4]).not.toContain('listen');

      await press('en-codex', await add('en-codex', 'segunda'));
      await until('the second batch', () => queued().length === 2);
      expect(notesIn(queued()[1]!.args[4]!)).toMatchObject([{ note: 'segunda' }]);

      await harness.api.marks.receive({ params: { name: 'en-codex' }, body: { listener: 'otherlistener', start: true } });
      await until('the copy to end once it is replaced', () => !alive(copy));
      await harness.api.marks.receive({ params: { name: 'en-codex' }, body: { listener: 'otherlistener', stop: true } });
    }, 40_000);

    it('leaves the notes waiting, and writes why, when Codex does not take them', async () => {
      await project('codex-falla');
      fakeCodex('bin-bad', 3);
      await press('codex-falla', await add('codex-falla', 'espérame'));
      expect(await listen('codex-falla', env).ended).toBe(0);
      await until('Codex to be tried', () => queued().length > 0);
      const { copy } = queued()[0]!;
      await until('the copy to give up', () => !alive(copy), 30_000);
      expect(queued().length).toBeGreaterThan(1);
      const after = await marks('codex-falla');
      expect(after.marks[0]!.receivedAt).toBeNull();
      expect(after.listening).toBe(false);
      expect(readFileSync(resolve(scripts, '../.data/listen.log'), 'utf8')).toMatch(/codex-falla: .*ended with 3: fake says no/);
    }, 50_000);

    it('ends when the Codex program it was started from ends', async () => {
      await project('codex-cerrado');
      fakeCodex('bin-parent', 0);
      // A program called codex, which runs a shell-like child, which runs the command: as Codex does.
      const bin = join(folder, 'bin-program');
      mkdirSync(bin);
      symlinkSync(process.execPath, join(bin, 'codex'));
      const child = `require('node:child_process').spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit' })`;
      const code = `require('node:child_process').spawn(${JSON.stringify(process.execPath)}, ['-e', ${JSON.stringify(child)}, ...process.argv.slice(1)], { stdio: 'inherit' }).on('exit', () => console.log('returned')); setInterval(() => {}, 1000);`;
      const program = spawn(join(bin, 'codex'), ['-e', code, join(scripts, 'studio.mjs'), 'listen', 'codex-cerrado'], { env: { ...process.env, STUDIO_MCP_URL: mcpUrl, ...outside, ...env }, stdio: ['ignore', 'pipe', 'ignore'] });
      started.push(program);
      let out = '';
      program.stdout!.on('data', (part) => (out += part));
      await until('the command to return', () => out.includes('returned'));
      expect((await marks('codex-cerrado')).listening).toBe(true);
      // It outlives the command and the shell; not the program.
      await new Promise((next) => setTimeout(next, 2500));
      expect((await marks('codex-cerrado')).listening).toBe(true);
      program.kill('SIGKILL');
      await until('the copy to stop', async () => !(await marks('codex-cerrado')).listening, 6000);
    }, 30_000);

    it('fails in the chat for a missing project, or a chat id that is not one', async () => {
      fakeCodex('bin-none', 0);
      const missing = listen('no-hay', env);
      expect(await missing.ended).toBe(1);
      expect(missing.err).toContain('There is no project called "no-hay"');
      const odd = listen('no-hay', { ...env, CODEX_THREAD_ID: '--resume' });
      expect(await odd.ended).toBe(1);
      expect(odd.err).toContain('CODEX_THREAD_ID');
    });
  });
});

describe('installing the skill', { timeout: 20_000 }, () => {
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

  it('is brought up to date when the studio starts, only if this very folder installed it', async () => {
    const refresh = async (home: string) => {
      const module = JSON.stringify(pathToFileURL(join(scripts, 'install-skill.mjs')).href);
      const code = `import(${module}).then(({ refreshSkill }) => console.log(refreshSkill()))`;
      return new Promise<string>((done, fail) => execFile(process.execPath, ['-e', code], { env: { ...process.env, CLAUDE_CONFIG_DIR: home } }, (error, out) => (error ? fail(error) : done(out.trim()))));
    };
    const installed = (name: string, launcher: string | null, text = 'Video Studio, una versión vieja') => {
      const home = join(folder, name);
      const skill = join(home, 'skills/editar-video');
      mkdirSync(skill, { recursive: true });
      writeFileSync(join(skill, 'SKILL.md'), text);
      if (launcher !== null) writeFileSync(join(skill, 'studio.mjs'), launcher);
      return { home, text: () => readFileSync(join(skill, 'SKILL.md'), 'utf8'), launcher: () => readFileSync(join(skill, 'studio.mjs'), 'utf8') };
    };
    const model = join(folder, 'model');
    await run(join(scripts, 'install-skill.mjs'), [], { CLAUDE_CONFIG_DIR: model });
    const ours = readFileSync(join(model, 'skills/editar-video/studio.mjs'), 'utf8');

    const old = installed('old', ours);
    expect(await refresh(old.home)).toBe('true');
    expect(old.text()).toContain('listen <proyecto>');

    // Another copy of the studio on this computer keeps the user's skill.
    const elsewhere = ours.replace('/scripts/studio.mjs', '-other/scripts/studio.mjs');
    const another = installed('another', elsewhere);
    expect(await refresh(another.home)).toBe('false');
    expect(another.text()).toBe('Video Studio, una versión vieja');
    expect(another.launcher()).toBe(elsewhere);
    // Nor is it installed where it was not, or over a skill that is somebody else's.
    expect(await refresh(join(folder, 'nothing-here'))).toBe('false');
    expect(existsSync(join(folder, 'nothing-here'))).toBe(false);
    const foreign = installed('foreign', ours, 'mine');
    expect(await refresh(foreign.home)).toBe('false');
    expect(foreign.text()).toBe('mine');
  });
});
