export type CollectionKind = 'theme' | 'kit' | 'shared';

export interface LibraryItem {
  id: string;
  name: string;
  group: string | null;
  description: string | null;
  /** Spanish display name and one-line description, for the web UI only. */
  nameEs?: string;
  blurb?: string;
  /** How a storyboard names it, for example `overlays/big-word`. */
  ref: string | null;
  /** A previewable file, relative to the library root. */
  asset: string | null;
  extra?: Record<string, unknown>;
}

export interface LibraryCategory {
  id: string;
  title: string;
  /** Spanish display name and one-line description, for the web UI only. */
  titleEs?: string;
  blurb?: string;
  summary: string | null;
  usage: string | null;
  groups: string[];
  items: LibraryItem[];
  /** Off the menu for new storyboards, still valid in old ones. */
  retired: LibraryItem[];
}

/** The part of `theme.json` a person tunes: palette, type and frame. */
export interface ThemeManifest {
  look?: Record<string, string | number | boolean>;
  colors?: Record<string, string>;
  frame?: Record<string, string | number>;
  pieceFonts?: string[];
  /** The theme's font roles, for themes that name them: {head, sans, mono, …}. */
  fonts?: Record<string, string>;
  [key: string]: unknown;
}

/** A theme, a UI kit, or the shared collection every theme can use. */
export interface Collection {
  slug: string;
  kind: CollectionKind;
  title: string;
  /** Spanish display name and one-line description, for the web UI only. */
  titleEs?: string;
  blurb?: string;
  summary: string | null;
  extends: string | null;
  reel: boolean;
  /** Whether the theme's own pieces take a custom palette (its kit reads theme.json rather than carrying colours in code). */
  recolorable: boolean;
  manifest: ThemeManifest;
  /** A picture of the theme at work, as a path in the library's public files; null when there is none. */
  thumb: string | null;
  /** The theme's own guidance for whoever is composing with it. */
  rules: string | null;
  categories: LibraryCategory[];
}

/** A reusable video structure: a short spec becomes a whole project. */
export interface Template {
  id: string;
  title: string;
  /** `storyboard`: writes a storyboard to review and make. `direct`: renders the video itself. */
  kind: 'storyboard' | 'direct';
  summary: string | null;
  /** What the spec takes: each key with a sentence on what it means. */
  inputs: Record<string, string>;
  uses: unknown;
  example: Record<string, unknown> | null;
  readme: string | null;
}

/** A playbook an agent follows, such as writing a post or grading one. */
export interface Skill {
  id: string;
  description: string;
  argumentHint: string | null;
  body: string;
  /**
   * `writing`: needs only the conversation. `video`: written around the local commands, served with a map to the hosted tools.
   * `local`: runs scripts on the user's own machine with their own keys.
   */
  kind: 'writing' | 'video' | 'local';
  /** Written for this service (this repository's own skills/ and docs/): it names the tools itself, so nothing is prepended. */
  ported: boolean;
  /** Recipes, presets and scripts the playbook refers to. */
  files: { path: string; text: string }[];
}

export interface Catalog {
  source: { commit: string | null };
  skills: Skill[];
  templates: Template[];
  safeZone: Record<string, number>;
  collections: Collection[];
}

/** A user's own theme: a built-in theme with their palette, type and frame. */
/** Something a user added to their own theme: a font, or a piece. */
export interface CustomThemeItem {
  kind: 'font' | 'piece' | 'shader' | 'kit' | 'captions' | 'lottie' | 'art' | 'effects' | 'transitions';
  /** `fonts` for a font, `transitions` for a shader; for a piece, the category it joins. */
  category: string;
  id: string;
  name: string;
  description: string | null;
  meta: Record<string, unknown>;
}

export interface CustomTheme {
  slug: string;
  title: string;
  summary: string | null;
  extends: string;
  manifest: ThemeManifest;
  /** Fonts and pieces of the theme's own, beside everything it inherits. */
  items?: CustomThemeItem[];
}
