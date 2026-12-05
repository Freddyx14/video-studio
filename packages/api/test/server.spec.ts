import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sign, startHarness, USER_A, type Harness } from './harness';

const USER_ID = USER_A;
let h: Harness;
let app: Harness['app'];
let api: Harness['api'];

beforeAll(async () => {
  h = await startHarness();
  ({ app, api } = h);
});

afterAll(() => h.close());

describe('API', () => {
  it('answers the public health check without a token', async () => {
    h.as(null);
    const result = await api.system.health();
    expect(result).toMatchObject({ ok: true, data: { status: 'ok' } });
  });

  it('rejects a user route with no token', async () => {
    h.as(null);
    const result = await api.me.get();
    expect(result).toMatchObject({ ok: false, status: 401, error: { code: 'unauthorized' } });
  });

  it('rejects a token signed with another key, and an expired one', async () => {
    h.as(await sign(USER_ID, { secret: 'a-different-secret-of-sufficient-length!' }));
    expect((await api.me.get()).status).toBe(401);
    h.as(await sign(USER_ID, { expires: '-1m' }));
    expect((await api.me.get()).status).toBe(401);
  });

  it('creates the profile on first sight and returns it', async () => {
    h.as(await sign(USER_ID, { email: 'a@example.com' }));
    const result = await api.me.get();
    expect(result).toMatchObject({
      ok: true,
      data: { id: USER_ID, email: 'a@example.com', displayName: null },
    });
  });

  it('updates the display name and validates the body', async () => {
    h.as(await sign(USER_ID, { email: 'a@example.com' }));
    const updated = await api.me.update({ body: { displayName: 'Ada' } });
    expect(updated).toMatchObject({ ok: true, data: { displayName: 'Ada' } });

    const invalid = await api.me.update({ body: { displayName: '' } });
    expect(invalid).toMatchObject({ ok: false, status: 400, error: { code: 'invalid_request' } });
  });

  it('answers unknown routes in the shared error shape', async () => {
    const response = await app.inject({ method: 'GET', url: '/nope' });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: 'route_not_found' });
  });

  it('publishes every spec route in the OpenAPI document', async () => {
    const document = (await app.inject({ method: 'GET', url: '/openapi.json' })).json();
    expect(Object.keys(document.paths)).toEqual(expect.arrayContaining(['/health', '/v1/me', '/v1/library/themes/{slug}']));
  });

  it('answers whatever name a hosted service is reached by', async () => {
    const response = await app.inject({ method: 'GET', url: '/health', headers: { host: 'api.example.com' } });
    expect(response.statusCode).toBe(200);
  });
});

describe('API on a person’s own computer', () => {
  let local: Harness;

  beforeAll(async () => {
    local = await startHarness({ localOnly: true });
  });

  afterAll(() => local.close());

  it('answers a request that names this computer', async () => {
    // The real client, over HTTP, to 127.0.0.1.
    local.as(null);
    expect(await local.api.system.health()).toMatchObject({ ok: true, data: { status: 'ok' } });
    expect((await local.app.inject({ method: 'GET', url: '/health', headers: { host: 'localhost:4000' } })).statusCode).toBe(200);
  });

  it('refuses one sent through any other name, before anything else looks at it', async () => {
    const token = await sign(USER_ID, { email: 'a@example.com' });
    for (const host of ['evil.example', 'evil.example:4000', 'localhost.evil.example', '127.0.0.1.evil.example:4000']) {
      const health = await local.app.inject({ method: 'GET', url: '/health', headers: { host } });
      expect(health.statusCode, host).toBe(403);
      expect(health.json()).toMatchObject({ code: 'not_local' });
      // A good token does not help: the page that sent it is not this computer's.
      const me = await local.app.inject({ method: 'GET', url: '/v1/me', headers: { host, authorization: `Bearer ${token}` } });
      expect(me.statusCode, host).toBe(403);
    }
    expect(await local.db.selectFrom('users').select('id').execute()).toEqual([]);
  });
});
