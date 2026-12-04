import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { env } from '../env';

let client: SupabaseClient | null = null;

/**
 * The auth project's client. The web app uses Supabase for sign-in only; all
 * data goes through the API, which is the only thing that talks to the database.
 */
export function authClient(): SupabaseClient {
  return (client ??= createBrowserClient(env.authUrl, env.authPublishableKey));
}
