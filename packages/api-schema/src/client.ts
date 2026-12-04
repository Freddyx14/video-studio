import type { ErrorResponse } from './common';
import type { ModuleSpec, RouteInput, RouteOutput, RouteSpec, Spec } from './route';

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: ErrorResponse };

type Call<R extends RouteSpec> = (
  ...args: unknown extends RouteInput<R>
    ? [input?: undefined, init?: CallInit]
    : [input: RouteInput<R>, init?: CallInit]
) => Promise<ApiResult<RouteOutput<R>>>;

export type ApiClient<S extends Spec> = {
  [M in keyof S]: { [K in keyof S[M]]: Call<S[M][K]> };
};

export interface CallInit {
  signal?: AbortSignal;
}

export interface ApiClientOptions {
  baseUrl: string;
  /** Returns the access token to send, or null to call without one. */
  getToken?: () => Promise<string | null> | string | null;
  fetch?: typeof fetch;
}

interface AnyInput {
  params?: Record<string, string | number>;
  query?: Record<string, unknown>;
  body?: unknown;
}

/** Fills `:name` segments and appends the query string. */
export function buildUrl(baseUrl: string, path: string, input: AnyInput = {}): string {
  const filled = path.replace(/:([A-Za-z0-9_]+)/g, (_, name: string) => {
    const value = input.params?.[name];
    if (value === undefined) throw new Error(`Missing path parameter "${name}" for ${path}`);
    return encodeURIComponent(String(value));
  });
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(input.query ?? {})) {
    if (value === undefined || value === null) continue;
    for (const item of Array.isArray(value) ? value : [value]) search.append(key, String(item));
  }
  const query = search.toString();
  return `${baseUrl.replace(/\/+$/, '')}${filled}${query ? `?${query}` : ''}`;
}

async function call(
  options: ApiClientOptions,
  route: RouteSpec,
  input: AnyInput | undefined,
  init: CallInit | undefined,
): Promise<ApiResult<unknown>> {
  const headers: Record<string, string> = { accept: 'application/json' };
  const token = await options.getToken?.();
  if (token) headers.authorization = `Bearer ${token}`;
  const hasBody = route.body !== undefined;
  if (hasBody) headers['content-type'] = 'application/json';

  let response: Response;
  try {
    response = await (options.fetch ?? fetch)(buildUrl(options.baseUrl, route.path, input), {
      method: route.method,
      headers,
      body: hasBody ? JSON.stringify(input?.body ?? {}) : undefined,
      signal: init?.signal,
    });
  } catch (error) {
    if (init?.signal?.aborted) throw error;
    return {
      ok: false,
      status: 0,
      error: { statusCode: 0, code: 'network_error', message: 'Could not reach the server.' },
    };
  }

  const text = await response.text();
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }

  if (response.ok) return { ok: true, status: response.status, data: json };

  const error =
    json && typeof json === 'object' && 'code' in json && 'message' in json
      ? (json as ErrorResponse)
      : {
          statusCode: response.status,
          code: 'unexpected_response',
          message: `The server answered ${response.status}.`,
        };
  return { ok: false, status: response.status, error };
}

/** A typed fetch client with one method per route in the spec. */
export function createApiClient<const S extends Spec>(
  spec: S,
  options: ApiClientOptions,
): ApiClient<S> {
  const client: Record<string, Record<string, unknown>> = {};
  for (const [moduleName, moduleSpec] of Object.entries(spec) as [string, ModuleSpec][]) {
    const group: Record<string, unknown> = {};
    for (const [routeName, route] of Object.entries(moduleSpec)) {
      group[routeName] = (input?: AnyInput, init?: CallInit) => call(options, route, input, init);
    }
    client[moduleName] = group;
  }
  return client as ApiClient<S>;
}
