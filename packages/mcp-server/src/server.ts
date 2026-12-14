import { ApiSpec, createApiClient, PRODUCT_NAME } from '@contentskills/api-schema';
import { bearerToken, isLocalHost, isLocalOrigin, type TokenVerifier } from '@contentskills/shared';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import Fastify, { type FastifyInstance } from 'fastify';
import { createMcpServer } from './mcp';
import type { Tool } from './tools/tool';

export interface McpHttpOptions {
  verifier: TokenVerifier;
  tools: Tool[];
  apiUrl: string;
  /** Public address of this server, for example `https://mcp.example.com`. */
  publicUrl: string;
  /** Address of the web app, for links tools hand to the user. */
  webUrl: string;
  /** Local mode only: the token used for a request that brings none. Never set on a hosted service. */
  localToken?: string;
  /** The OAuth authorization server clients are sent to: the Supabase auth project. */
  authorizationServer: string;
  fetch?: typeof fetch;
  logLevel?: string;
  isDev?: boolean;
}

const API_KEY_PREFIX = 'csk_';
const METADATA_PATH = '/.well-known/oauth-protected-resource';

/**
 * A stateless Streamable HTTP MCP server: every POST carries the user's access
 * token and gets its own short-lived MCP server, so any instance can answer.
 */
export function buildMcpHttpServer(options: McpHttpOptions): FastifyInstance {
  const app = Fastify({
    logger: {
      level: options.logLevel ?? 'info',
      redact: ['req.headers.authorization'],
      ...(options.isDev ? { transport: { target: 'pino-pretty' } } : {}),
    },
    trustProxy: true,
  });

  // On a person's own computer a request needs no token, so where it comes from is the only check there is: it
  // must name this computer, and if a web page sent it, that page must be served from this computer too.
  if (options.localToken) {
    app.addHook('onRequest', async (request, reply) => {
      if (isLocalHost(request.headers.host) && isLocalOrigin(request.headers.origin)) return;
      request.log.warn({ host: request.headers.host, origin: request.headers.origin }, 'refused a request that is not from this computer');
      return reply.status(403).send({
        jsonrpc: '2.0',
        error: { code: -32003, message: `Este ${PRODUCT_NAME} funciona en una sola computadora y solo responde en ${options.publicUrl}/mcp, desde esa computadora.` },
        id: null,
      });
    });
  }

  // Tells MCP clients where to send the user to sign in (RFC 9728).
  const metadata = {
    resource: `${options.publicUrl}/mcp`,
    authorization_servers: [options.authorizationServer],
    bearer_methods_supported: ['header'],
    resource_name: PRODUCT_NAME,
  };
  app.get(METADATA_PATH, async () => metadata);
  app.get(`${METADATA_PATH}/mcp`, async () => metadata);

  app.get('/health', async () => ({ status: 'ok' }));

  app.post('/mcp', async (request, reply) => {
    // Running on the user's own machine there are no accounts: an agent that sends no token is their agent.
    const token = bearerToken(request.headers.authorization) ?? options.localToken ?? null;
    const api = createApiClient(ApiSpec, { baseUrl: options.apiUrl, getToken: () => token, fetch: options.fetch });

    // Two ways in: an OAuth access token from the auth project, verified here; or
    // one of the user's API keys, which only the API can vouch for.
    let userId: string | null = null;
    if (token?.startsWith(API_KEY_PREFIX)) {
      const me = await api.me.get();
      if (me.ok) userId = me.data.id;
      else if (me.status !== 401) {
        request.log.error({ status: me.status, code: me.error.code }, 'could not check API key');
        return reply.status(503).send({ jsonrpc: '2.0', error: { code: -32002, message: `${PRODUCT_NAME} no está disponible. Inténtalo de nuevo en un momento.` }, id: null });
      }
    } else if (token) {
      const verified = await options.verifier.verify(token);
      if (verified.t === 'ok') userId = verified.identity.userId;
    }

    if (!token || !userId) {
      const error = token ? ', error="invalid_token"' : '';
      return reply
        .status(401)
        .header(
          'www-authenticate',
          `Bearer resource_metadata="${options.publicUrl}${METADATA_PATH}/mcp"${error}`,
        )
        .send({
          jsonrpc: '2.0',
          error: { code: -32001, message: `Inicia sesión en ${PRODUCT_NAME} para usar este servidor.` },
          id: null,
        });
    }

    const log = request.log.child({ userId });
    const server = createMcpServer(options.tools, { api, webUrl: options.webUrl.replace(/\/+$/, '') }, (error, tool) =>
      log.error({ err: error, tool }, 'tool failed'),
    );
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    reply.hijack();
    reply.raw.on('close', () => {
      void transport.close();
      void server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(request.raw, reply.raw, request.body);
    return reply;
  });

  // Stateless: there is no stream to open and no session to end.
  const notAllowed = { jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed.' }, id: null };
  app.get('/mcp', async (_request, reply) => reply.status(405).header('allow', 'POST').send(notAllowed));
  app.delete('/mcp', async (_request, reply) => reply.status(405).header('allow', 'POST').send(notAllowed));

  return app;
}
