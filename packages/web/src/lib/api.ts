import { ApiSpec, createApiClient, type ApiResult } from '@contentskills/api-schema';
import { env } from './env';
import { authClient } from './supabase/browser';

/** The typed API client, sending the signed-in user's access token. */
export const api = createApiClient(ApiSpec, {
  baseUrl: env.apiUrl,
  getToken: async () => env.localToken || ((await authClient().auth.getSession()).data.session?.access_token ?? null),
});

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** For react-query: returns the data, or throws so the query enters its error state. */
export async function unwrap<T>(result: Promise<ApiResult<T>>): Promise<T> {
  const settled = await result;
  if (settled.ok) return settled.data;
  throw new ApiError(settled.status, settled.error.code, settled.error.message);
}
