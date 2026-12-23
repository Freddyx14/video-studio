import type { ColumnType, Generated, Insertable, Selectable } from 'kysely';

/**
 * The database as Kysely sees it. Written by hand to match `supabase/migrations`;
 * the tests run those migrations and exercise every table through these types.
 */
type Timestamp = ColumnType<Date, Date | string | undefined, Date | string>;
type Json<T> = ColumnType<T, string, string>;

export type JsonObject = Record<string, unknown>;

export interface UsersTable {
  id: string;
  email: string | null;
  display_name: string | null;
  /** The user's own settings, laid over the defaults. */
  settings: ColumnType<JsonObject, string | undefined, string>;
  /** Their style profile, if they have one. */
  style: ColumnType<JsonObject | null, string | null | undefined, string | null>;
  brand_brief: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface ThemesTable {
  id: Generated<string>;
  owner_id: string;
  slug: string;
  title: string;
  summary: string | null;
  extends: string;
  manifest: Json<JsonObject>;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface ProjectsTable {
  id: Generated<string>;
  owner_id: string;
  name: string;
  storyboard: Json<JsonObject>;
  plan: Json<JsonObject> | null;
  revision: Generated<number>;
  /** The highest review mark number given out; only goes up. */
  last_mark: Generated<number>;
  approved_revision: number | null;
  approved_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
  made_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
  finished_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
  archived_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
  /** The chat listening for this project's notes, and when it last asked. Writing these leaves `updated_at` alone. */
  listener_id: string | null;
  listener_seen_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface ProjectRevisionsTable {
  project_id: string;
  revision: number;
  storyboard: Json<JsonObject>;
  plan: Json<JsonObject> | null;
  source: string;
  created_at: Timestamp;
}

export interface ApiKeysTable {
  id: Generated<string>;
  user_id: string;
  name: string;
  prefix: string;
  key_hash: string;
  last_used_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
  created_at: Timestamp;
}

/** A file of a project, kept in object storage: something uploaded, or something a job made. */
export interface FilesTable {
  id: Generated<string>;
  owner_id: string;
  project_id: string;
  /** Path inside the project, as a storyboard refers to it: `assets/photo.jpg`, `out/cut.mp4`. */
  path: string;
  role: 'upload' | 'output';
  storage_key: string;
  content_type: string | null;
  bytes: ColumnType<string | null, number | string | null | undefined, number | string | null>;
  status: Generated<'pending' | 'ready'>;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export type JobKind = 'stills' | 'sketch' | 'make' | 'cut' | 'footage' | 'patch' | 'undo' | 'trim' | 'voice' | 'template' | 'clip' | 'style' | 'preview' | 'frames' | 'pace' | 'lean' | 'carousel' | 'transcribe' | 'qa' | 'combine' | 'trial' | 'example';
export type JobStatus = 'queued' | 'running' | 'succeeded' | 'failed';

export interface JobsTable {
  id: Generated<string>;
  owner_id: string;
  /** Null for a job on the brand workspace (a carousel), which belongs to no video project. */
  project_id: string | null;
  kind: JobKind;
  status: Generated<JobStatus>;
  /** The storyboard revision the job was started on. */
  revision: number;
  input: Json<JsonObject>;
  /** What the job is doing now, in a few words. */
  step: string | null;
  /** The end of the job's output. */
  log: string | null;
  error: string | null;
  result: Json<JsonObject> | null;
  created_at: Timestamp;
  started_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
  finished_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
  /** When the worker running it last said it was alive. */
  heartbeat_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
}

export interface ReviewMarksTable {
  project_id: string;
  number: number;
  ref: Generated<string>;
  section: Generated<string>;
  start_seconds: number;
  end_seconds: number;
  kind: Generated<'change' | 'cut' | 'keep' | 'question'>;
  status: Generated<'open' | 'in-progress' | 'done'>;
  note: string;
  reply: Generated<string>;
  stage: Generated<'video' | 'storyboard'>;
  /** Paths of screenshots attached to the note, inside the project. */
  shots: ColumnType<string[], string | undefined, string>;
  /** When the user last sent the note to their agent, and when a listening chat received it. */
  sent_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
  received_at: ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface ThemeFilesTable {
  id: Generated<string>;
  theme_id: string;
  owner_id: string;
  kind: 'font' | 'piece' | 'shader' | 'kit' | 'captions' | 'lottie' | 'art' | 'effects' | 'transitions';
  category: string;
  item_id: string;
  name: string;
  description: string | null;
  meta: ColumnType<JsonObject, string | undefined, string>;
  file_name: string;
  storage_key: string;
  bytes: ColumnType<string | null, number | string | null | undefined, number | string | null>;
  status: Generated<'pending' | 'ready'>;
  created_at: Timestamp;
}

export interface UserSecretsTable {
  user_id: string;
  name: 'elevenlabs';
  sealed: string;
  hint: string;
  updated_at: Timestamp;
}

export interface MusicBedsTable {
  id: Generated<string>;
  owner_id: string;
  slug: string;
  name: string;
  file_name: string;
  storage_key: string;
  beat_at: number | null;
  seconds: number | null;
  mood: string | null;
  bytes: ColumnType<string | null, number | string | null | undefined, number | string | null>;
  status: Generated<'pending' | 'ready'>;
  created_at: Timestamp;
}

export interface BrandFilesTable {
  id: Generated<string>;
  owner_id: string;
  path: string;
  storage_key: string;
  content_type: string;
  bytes: ColumnType<string | null, number | string | null | undefined, number | string | null>;
  status: Generated<'pending' | 'ready'>;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface UserStylesTable {
  owner_id: string;
  name: string;
  style: ColumnType<JsonObject, string, string>;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface Database {
  user_styles: UserStylesTable;
  brand_files: BrandFilesTable;
  music_beds: MusicBedsTable;
  user_secrets: UserSecretsTable;
  theme_files: ThemeFilesTable;
  review_marks: ReviewMarksTable;
  files: FilesTable;
  jobs: JobsTable;
  users: UsersTable;
  themes: ThemesTable;
  projects: ProjectsTable;
  project_revisions: ProjectRevisionsTable;
  api_keys: ApiKeysTable;
}

export type UserRow = Selectable<UsersTable>;
export type NewTheme = Insertable<ThemesTable>;
