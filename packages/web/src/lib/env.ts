// Next only inlines NEXT_PUBLIC_ variables that are read by their full name.
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}. See env.example.`);
  return value;
}

export const env = {
  /**
   * Set when the whole service runs on the user's own computer (npm start): there are no accounts, and this
   * token is this install's one user. Empty on a hosted service, where people sign in.
   */
  get localToken() {
    return process.env.NEXT_PUBLIC_LOCAL_TOKEN ?? '';
  },
  get apiUrl() {
    return required('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL);
  },
  /** The preview origin, which also serves the open-source library's files. Empty when it is not deployed. */
  get previewUrl() {
    return (process.env.NEXT_PUBLIC_PREVIEW_URL ?? '').replace(/\/+$/, '');
  },
  /** Where "Create an account" on the sign-in page sends people instead of our own sign-up form. Empty: they sign up here. */
  get signUpUrl() {
    return process.env.NEXT_PUBLIC_SIGN_UP_URL ?? '';
  },
  get authUrl() {
    return required('NEXT_PUBLIC_SUPABASE_AUTH_URL', process.env.NEXT_PUBLIC_SUPABASE_AUTH_URL);
  },
  get authPublishableKey() {
    return required(
      'NEXT_PUBLIC_SUPABASE_AUTH_PUBLISHABLE_KEY',
      process.env.NEXT_PUBLIC_SUPABASE_AUTH_PUBLISHABLE_KEY,
    );
  },
};
