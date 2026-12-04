import type { Static, TSchema } from 'typebox';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * One endpoint, declared once. The API registers it, the web and MCP clients
 * call it, and the OpenAPI document is generated from it.
 */
export interface RouteSpec {
  method: HttpMethod;
  /** Fastify-style path, for example `/v1/projects/:projectId`. */
  path: string;
  /**
   * `public`: no credentials. `user`: a web session, an OAuth client or an API key.
   * `session`: only the person signed in to the web app. Used where a human must
   * decide, such as approving a storyboard or creating API keys.
   */
  auth: 'public' | 'user' | 'session';
  summary: string;
  tags: readonly string[];
  params?: TSchema;
  querystring?: TSchema;
  body?: TSchema;
  /** Body of the 200 response. Every failure uses `ErrorResponse`. */
  response: TSchema;
}

export const defineRoute = <const R extends RouteSpec>(route: R): R => route;

type Part<S, K extends string> = S extends TSchema ? { [P in K]: Static<S> } : unknown;

/** What a caller passes: only the parts the route declares. */
export type RouteInput<R extends RouteSpec> = Part<R['params'], 'params'> &
  Part<R['querystring'], 'query'> &
  Part<R['body'], 'body'>;

export type RouteOutput<R extends RouteSpec> = Static<R['response']>;

/** A module is a flat group of routes; the spec is a group of modules. */
export type ModuleSpec = Record<string, RouteSpec>;
export type Spec = Record<string, ModuleSpec>;
