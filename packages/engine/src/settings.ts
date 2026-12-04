import defaults from '../vendor/settings-defaults.json' with { type: 'json' };

type Obj = Record<string, unknown>;
const isObject = (value: unknown): value is Obj => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/** Lays `over` on `base` key by key. Ported from `pipeline/settings.mjs`. */
export function mergeSettings(base: unknown, over: unknown): unknown {
  if (!isObject(base) || !isObject(over)) return over === undefined ? base : over;
  const out: Obj = { ...base };
  for (const [key, value] of Object.entries(over)) out[key] = mergeSettings(base[key], value);
  for (const key of Object.keys(out)) if (key.startsWith('_')) delete out[key]; // "_about" notes are for people
  return out;
}

const NUMBERS = ['audio.voiceLufs', 'audio.truePeak', 'audio.music.gain', 'audio.music.max', 'audio.music.duck', 'audio.effects.gain', 'audio.effects.offset', 'audio.effects.max', 'audio.effects.duck', 'captions.bottom'];
const OBJECTS = ['me', 'audio', 'audio.music', 'audio.effects', 'captions', 'voice'];
const TEXTS = ['me.name', 'me.handle', 'me.role', 'me.brand', 'me.keyword', 'me.avatar', 'voice.provider'];
// "style" upstream only holds which browser's cookies to borrow for downloads, which a hosted service never does.
const TOP_LEVEL = ['me', 'audio', 'captions', 'voice'];
const at = (object: unknown, path: string) => path.split('.').reduce<unknown>((value, key) => (isObject(value) ? value[key] : undefined), object);

/** What is wrong with a user's settings, as sentences (empty: fine). Ported, plus limits a shared service needs. */
export function settingsProblems(settings: unknown): string[] {
  if (!isObject(settings)) return ['Settings are one JSON object: {"me": {...}, "audio": {...}}.'];
  const problems = [
    ...Object.keys(settings).filter((key) => !TOP_LEVEL.includes(key)).map((key) => `"${key}" is not a setting. Settings are: ${TOP_LEVEL.join(', ')}.`),
    ...OBJECTS.filter((path) => at(settings, path) !== undefined && !isObject(at(settings, path))).map((path) => `"${path}" must be an object.`),
    ...NUMBERS.filter((path) => at(settings, path) !== undefined && !(typeof at(settings, path) === 'number' && Number.isFinite(at(settings, path)))).map(
      (path) => `"${path}" must be a number, not ${JSON.stringify(at(settings, path))}.`,
    ),
    ...TEXTS.filter((path) => at(settings, path) !== undefined && !(typeof at(settings, path) === 'string' && (at(settings, path) as string).length <= 200)).map(
      (path) => `"${path}" must be text of at most 200 characters.`,
    ),
  ];
  const lufs = at(settings, 'audio.voiceLufs');
  if (typeof lufs === 'number' && (lufs > -5 || lufs < -30)) problems.push('"audio.voiceLufs" is a loudness between -30 and -5 LUFS.');
  const provider = at(settings, 'voice.provider');
  if (typeof provider === 'string' && !['kokoro', 'elevenlabs', 'recorded'].includes(provider)) problems.push('"voice.provider" is one of kokoro, elevenlabs, recorded.');
  return problems;
}

export const defaultSettings = (): Obj => mergeSettings(defaults, {}) as Obj;
export const mergedSettings = (own: unknown): Obj => mergeSettings(defaults, own) as Obj;

/** The voice level every video is normalised to (LUFS). */
export const houseLufsOf = (own: unknown): number => Number(at(mergedSettings(own), 'audio.voiceLufs') ?? -14);

/** A style profile is free-form upstream; here it must at least be a modest JSON object. */
export function styleProblems(style: unknown): string[] {
  if (!isObject(style)) return ['A style profile is one JSON object.'];
  if (JSON.stringify(style).length > 20_000) return ['The style profile is too large.'];
  const colors = style.colors;
  if (colors !== undefined && (!isObject(colors) || Object.values(colors).some((value) => typeof value !== 'string' || !/^#[0-9a-fA-F]{3,8}$/.test(value)))) {
    return ['"colors" holds named hex colours, such as {"accent": "#FFD23F"}.'];
  }
  return [];
}
