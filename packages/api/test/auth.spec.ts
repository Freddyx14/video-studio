import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sign, startHarness, USER_A, USER_B, type Harness } from './harness';

let h: Harness;
let api: Harness['api'];
let session: string;

beforeAll(async () => {
  h = await startHarness();
  api = h.api;
  session = await sign(USER_A, { email: 'ada@example.com' });
});
afterAll(() => h.close());

describe('users', () => {
  it('copies a user in from the auth project when their row is inserted there', async () => {
    await h.pg.query(`insert into auth.users (id, email) values ($1, 'grace@example.com')`, [USER_B]);
    const row = await h.db.selectFrom('users').selectAll().where('id', '=', USER_B).executeTakeFirst();
    expect(row?.email).toBe('grace@example.com');
  });

  it('creates the row from the token when auth lives in another project', async () => {
    h.as(session);
    expect(await api.me.get()).toMatchObject({ ok: true, data: { id: USER_A, email: 'ada@example.com' } });
    const rows = await h.db.selectFrom('users').select('id').where('id', '=', USER_A).execute();
    expect(rows).toHaveLength(1);
  });
});

describe('API keys', () => {
  let key: string;
  let keyId: string;

  it('makes a key, shows it once and stores only its hash', async () => {
    h.as(session);
    const created = await api.apiKeys.create({ body: { name: 'Claude Desktop' } });
    if (!created.ok) throw new Error(created.error.message);
    key = created.data.key;
    keyId = created.data.record.id;
    expect(key).toMatch(/^csk_[A-Za-z0-9_-]{43}$/);
    expect(created.data.record.prefix).toBe(key.slice(0, 12));

    const stored = await h.db.selectFrom('api_keys').selectAll().execute();
    expect(stored).toHaveLength(1);
    expect(JSON.stringify(stored)).not.toContain(key);

    const listed = await api.apiKeys.list();
    expect(listed.ok && listed.data.keys.map((entry) => entry.name)).toEqual(['Claude Desktop']);
    expect(JSON.stringify(listed)).not.toContain(key);
  });

  it('signs in with the key as its owner, and records that it was used', async () => {
    h.as(key);
    expect(await api.me.get()).toMatchObject({ ok: true, data: { id: USER_A, email: 'ada@example.com' } });
    expect((await api.library.listThemes()).ok).toBe(true);
    const stored = await h.db.selectFrom('api_keys').select('last_used_at').executeTakeFirstOrThrow();
    expect(stored.last_used_at).not.toBeNull();
  });

  it('refuses a made-up key', async () => {
    h.as('csk_this-key-was-never-issued-by-anyone-at-all-0000');
    expect(await api.me.get()).toMatchObject({ ok: false, status: 401 });
  });

  it('lets only the person in the web app manage keys: not a key, not an OAuth client', async () => {
    h.as(key);
    expect(await api.apiKeys.create({ body: { name: 'self-made' } })).toMatchObject({ status: 403, error: { code: 'session_required' } });
    expect((await api.apiKeys.list()).status).toBe(403);

    h.as(await sign(USER_A, { clientId: 'some-mcp-client' }));
    expect((await api.apiKeys.create({ body: { name: 'self-made' } })).status).toBe(403);
    expect((await api.me.get()).ok).toBe(true);
  });

  it('keeps one user from revoking another’s key, and stops a revoked key working', async () => {
    h.as(await sign(USER_B));
    expect((await api.apiKeys.revoke({ params: { id: keyId } })).status).toBe(404);

    h.as(session);
    expect(await api.apiKeys.revoke({ params: { id: keyId } })).toMatchObject({ ok: true });
    h.as(key);
    expect((await api.me.get()).status).toBe(401);
  });
});

describe('the user’s own service keys', () => {
  const elKey = 'sk_el_0123456789abcdefWXYZ';

  it('stores a key sealed, and only ever shows its last four characters', async () => {
    h.as(session);
    expect(await api.secrets.get()).toMatchObject({ ok: true, data: { elevenlabs: null } });
    expect(await api.secrets.setElevenLabs({ body: { value: elKey } })).toMatchObject({ ok: true, data: { elevenlabs: { hint: 'WXYZ' } } });

    const stored = await h.db.selectFrom('user_secrets').selectAll().executeTakeFirstOrThrow();
    expect(stored.sealed).not.toContain(elKey);
    expect(stored.sealed.startsWith('v1.')).toBe(true);
    expect(JSON.stringify(await api.secrets.get())).not.toContain(elKey);
  });

  it('takes a key only from the person in the web app', async () => {
    const created = await api.apiKeys.create({ body: { name: 'agent' } });
    h.as(created.ok ? created.data.key : null);
    expect((await api.secrets.setElevenLabs({ body: { value: elKey } })).status).toBe(403);
    expect((await api.secrets.get()).status).toBe(403);
    h.as(session);
  });

  it('will not start a video in the paid voice until its owner has added their key', async () => {
    const storyboard = { title: 'Voice', theme: 'minimal', visuals: 'minimal', voice: { provider: 'elevenlabs' }, shots: [{ id: 'one', narration: 'Hello there.', candidates: [{ background: { piece: 'scenes/backdrop' }, status: 'usable' }] }] };
    const created = await api.projects.create({ body: { name: 'voiced', storyboard } });
    if (!created.ok || created.data.check.problems.length) throw new Error(JSON.stringify(created));
    await api.projects.approve({ params: { name: 'voiced' }, body: { revision: 1 } });

    await api.secrets.removeElevenLabs();
    const refused = await api.jobs.start({ params: { name: 'voiced' }, body: { kind: 'make' } });
    expect(refused).toMatchObject({ status: 422, error: { code: 'job_input_missing' } });
    expect(!refused.ok && refused.error.message).toContain('ElevenLabs key');

    await api.secrets.setElevenLabs({ body: { value: elKey } });
    expect(await api.jobs.start({ params: { name: 'voiced' }, body: { kind: 'make' } })).toMatchObject({ ok: true });
  });
});
