/** One entry per variable: required, optional, or optional with a default. */
export type EnvShape = Record<string, { required: true } | { required: false; default?: string }>;

type EnvValue<S> = S extends { required: true }
  ? string
  : S extends { default: string }
    ? string
    : string | undefined;

/**
 * Reads the named variables once at startup and fails with every missing name
 * listed, so a bad deploy says what to fix rather than crashing on first use.
 */
export function readEnv<const S extends EnvShape>(
  shape: S,
  source: Record<string, string | undefined> = process.env,
): { [K in keyof S]: EnvValue<S[K]> } {
  const out: Record<string, string | undefined> = {};
  const missing: string[] = [];
  for (const [name, spec] of Object.entries(shape)) {
    const raw = source[name]?.trim();
    const value = raw ? raw : spec.required ? undefined : spec.default;
    if (spec.required && !value) missing.push(name);
    out[name] = value;
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variable${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}. See .env.example.`,
    );
  }
  return out as { [K in keyof S]: EnvValue<S[K]> };
}
