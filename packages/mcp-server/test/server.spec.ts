import { createTokenVerifier } from '@contentskills/shared';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { FastifyInstance } from 'fastify';
import { SignJWT } from 'jose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildMcpHttpServer } from '../src/server';
import { tools } from '../src/tools';

const AUTH_URL = 'http://auth.test';
const SECRET = 'test-secret-that-is-at-least-32-bytes-long';
const USER_ID = '7b0b6a7e-5d1c-4a0e-9a53-0d6c3a1f2b10';

const sign = () =>
  new SignJWT({ email: 'a@example.com' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(`${AUTH_URL}/auth/v1`)
    .setAudience('authenticated')
    .setSubject(USER_ID)
    .setExpirationTime('5m')
    .sign(new TextEncoder().encode(SECRET));

let app: FastifyInstance;
let url: string;
/** What the fake API saw, to prove the user's token is forwarded. */
const apiCalls: { url: string; authorization: string | null }[] = [];

beforeAll(async () => {
  const fakeApi: typeof fetch = async (input, init) => {
    apiCalls.push({
      url: String(input),
      authorization: new Headers(init?.headers).get('authorization'),
    });
    return Response.json({ id: USER_ID, email: 'a@example.com', displayName: null, createdAt: '2026-01-01T00:00:00.000Z' });
  };
  app = buildMcpHttpServer({
    verifier: createTokenVerifier({ authUrl: AUTH_URL, jwtSecret: SECRET }),
    tools,
    apiUrl: 'http://api.test',
    publicUrl: 'http://mcp.test',
    webUrl: 'http://web.test',
    authorizationServer: `${AUTH_URL}/auth/v1`,
    fetch: fakeApi,
    logLevel: 'silent',
  });
  url = `${await app.listen({ port: 0, host: '127.0.0.1' })}/mcp`;
});

afterAll(() => app.close());

describe('MCP server', () => {
  it('sends unauthenticated clients to the auth project', async () => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toContain(
      'resource_metadata="http://mcp.test/.well-known/oauth-protected-resource/mcp"',
    );

    const metadata = await (await fetch(url.replace('/mcp', '/.well-known/oauth-protected-resource'))).json();
    expect(metadata).toMatchObject({
      resource: 'http://mcp.test/mcp',
      authorization_servers: ['http://auth.test/auth/v1'],
    });
  });

  it('lets a real MCP client list and call tools as the signed-in user', async () => {
    const token = await sign();
    const client = new Client({ name: 'test', version: '0' });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(url), {
        requestInit: { headers: { authorization: `Bearer ${token}` } },
      }),
    );

    const listed = await client.listTools();
    expect(listed.tools.map((tool) => tool.name)).toContain('contentskills_whoami');

    const result = await client.callTool({ name: 'contentskills_whoami', arguments: {} });
    expect(result.isError).toBeFalsy();
    const [first] = result.content as { type: string; text: string }[];
    expect(JSON.parse(first!.text)).toMatchObject({ id: USER_ID, email: 'a@example.com' });
    expect(apiCalls.at(-1)).toEqual({ url: 'http://api.test/v1/me', authorization: `Bearer ${token}` });

    const invalid = await client.callTool({ name: 'contentskills_whoami', arguments: { extra: 1 } });
    expect(invalid.isError).toBe(true);
    await client.close();
  });

  it('answers whatever name a hosted service is reached by', async () => {
    const response = await app.inject({ method: 'GET', url: '/health', headers: { host: 'mcp.example.com' } });
    expect(response.statusCode).toBe(200);
  });
});

describe('MCP server on a person’s own computer', () => {
  let local: FastifyInstance;
  let localUrl: string;
  let localToken: string;
  const seen: (string | null)[] = [];
  const whoami = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'contentskills_whoami', arguments: {} } });
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };

  beforeAll(async () => {
    localToken = await sign();
    local = buildMcpHttpServer({
      verifier: createTokenVerifier({ authUrl: AUTH_URL, jwtSecret: SECRET }),
      tools,
      apiUrl: 'http://api.test',
      publicUrl: 'http://localhost:4100',
      webUrl: 'http://localhost:3000',
      authorizationServer: 'http://localhost:4000',
      localToken,
      fetch: async (_input, init) => {
        seen.push(new Headers(init?.headers).get('authorization'));
        return Response.json({ id: USER_ID, email: 'a@example.com', displayName: null, createdAt: '2026-01-01T00:00:00.000Z' });
      },
      logLevel: 'silent',
    });
    localUrl = `${await local.listen({ port: 0, host: '127.0.0.1' })}/mcp`;
  });

  afterAll(() => local.close());

  it('needs no key from an agent on this computer, and acts as this install’s agent', async () => {
    const response = await fetch(localUrl, { method: 'POST', headers, body: whoami });
    expect(response.status).toBe(200);
    expect(JSON.stringify(await response.json())).toContain(USER_ID);
    expect(seen.at(-1)).toBe(`Bearer ${localToken}`);

    // A page served from this computer (an MCP inspector, say) may call it too.
    const fromHere = await fetch(localUrl, { method: 'POST', headers: { ...headers, origin: 'http://localhost:6274' }, body: whoami });
    expect(fromHere.status).toBe(200);
  });

  it('refuses a request sent through another name, or by a page from elsewhere, and does nothing for it', async () => {
    const before = seen.length;
    for (const host of ['evil.example', 'evil.example:4100', 'localhost.evil.example:4100']) {
      const response = await local.inject({ method: 'POST', url: '/mcp', headers: { ...headers, host }, payload: whoami });
      expect(response.statusCode, host).toBe(403);
      expect(response.json().error.message).toContain('http://localhost:4100/mcp');
    }
    for (const origin of ['https://evil.example', 'null']) {
      const response = await fetch(localUrl, { method: 'POST', headers: { ...headers, origin }, body: whoami });
      expect(response.status, origin).toBe(403);
    }
    // Not even the page that says where to sign in.
    expect((await local.inject({ method: 'GET', url: '/health', headers: { host: 'evil.example' } })).statusCode).toBe(403);
    expect(seen.length).toBe(before);
  });

  it('refuses a call a web page could send without asking first, from any port of this computer', async () => {
    const before = seen.length;
    // A browser sends these without a preflight: plain text, or a type whose parameters merely mention JSON.
    for (const type of ['text/plain', 'text/plain; charset=application/json', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=application/json']) {
      for (const origin of [undefined, 'http://localhost:9999', 'http://127.0.0.1:4100']) {
        const response = await fetch(localUrl, { method: 'POST', headers: { ...headers, 'content-type': type, ...(origin ? { origin } : {}) }, body: whoami });
        expect(response.status, `${type} from ${origin}`).not.toBe(200);
        expect(JSON.stringify(await response.json().catch(() => ({}))), `${type} from ${origin}`).not.toContain(USER_ID);
      }
    }
    // And it never tells a browser that a page on another port may send JSON (no answer to the preflight).
    const preflight = await fetch(localUrl, { method: 'OPTIONS', headers: { origin: 'http://localhost:9999', 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' } });
    expect(preflight.headers.get('access-control-allow-origin')).toBeNull();
    expect(seen.length).toBe(before);
  });
});
