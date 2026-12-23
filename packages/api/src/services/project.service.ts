import type { Approval, CheckResult, Project, ProjectSummary } from '@contentskills/api-schema';
import { checkProject, outlineOf, type ThemeLookup } from '@contentskills/engine';
import type { CatalogIndex } from '@contentskills/library';
import type { ProjectActivity, JsonObject, ProjectRecord, ProjectStore } from './project-store';

export const MAX_PROJECTS = 500;

type Source = 'web' | 'mcp' | 'api';

export type ProjectResult =
  | { t: 'ok'; project: Project }
  | { t: 'not_found' }
  | { t: 'name_taken' }
  | { t: 'limit_reached' }
  /** Someone else saved since the revision this edit was based on. */
  | { t: 'stale'; revision: number }
  | { t: 'not_valid'; problems: string[] }
  /** There is no video to finish yet. */
  | { t: 'not_made' }
  /** The user left notes on the storyboard that have not been dealt with. */
  | { t: 'open_notes' };

export interface ProjectService {
  list(userId: string): Promise<ProjectSummary[]>;
  get(userId: string, name: string): Promise<ProjectResult>;
  create(userId: string, input: { name: string; storyboard?: JsonObject; plan?: JsonObject | null; source?: Source }): Promise<ProjectResult>;
  saveStoryboard(userId: string, name: string, input: { storyboard: JsonObject; plan?: JsonObject | null; expectedRevision?: number; source?: Source }): Promise<ProjectResult>;
  approve(userId: string, name: string, revision: number): Promise<ProjectResult>;
  revokeApproval(userId: string, name: string): Promise<ProjectResult>;
  listRevisions(userId: string, name: string): Promise<{ revision: number; source: string; createdAt: string }[] | null>;
  restoreRevision(userId: string, name: string, revision: number): Promise<ProjectResult>;
  /** Freezes the current video as the final one, through `keep`, which copies the file. */
  finish(userId: string, name: string, keep: (projectId: string) => Promise<boolean>): Promise<ProjectResult>;
  reopen(userId: string, name: string): Promise<ProjectResult>;
  /** Deletes the project. `forget` is called first with its id, to remove what it keeps in storage. */
  /** Renames a project, or archives it or brings it back. A project with a job running keeps its name until the job is done. */
  update(userId: string, name: string, change: { name?: string; archived?: boolean }): Promise<ProjectResult | { t: 'busy' }>;
  /** A new project with this one's storyboard and plan; `copyFiles` brings its uploads over. */
  duplicate(userId: string, name: string, to: string, copyFiles: (fromId: string, toId: string) => Promise<void>): Promise<ProjectResult>;
  delete(userId: string, name: string, forget?: (projectId: string) => Promise<void>): Promise<boolean>;
  idOf(userId: string, name: string): Promise<string | null>;
}

/**
 * Approval is needed once, before the first video. A storyboard change before
 * then needs a new approval; after it, edits from the user's notes need none.
 */
export function approvalOf(record: Pick<ProjectRecord, 'revision' | 'approvedRevision' | 'approvedAt' | 'madeAt'>): Approval {
  const base = { approvedRevision: record.approvedRevision, approvedAt: record.approvedAt };
  if (record.approvedRevision === null) return { state: 'none', approved: false, ...base };
  if (record.approvedRevision === record.revision) return { state: 'approved', approved: true, ...base };
  if (record.madeAt) return { state: 'editing', approved: true, ...base };
  return { state: 'changed', approved: false, ...base };
}

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : null);

const QUIET: ProjectActivity = { openNotes: 0, working: false, failed: false };

const summaryOf = (record: ProjectRecord, activity: ProjectActivity = QUIET, preview: ProjectSummary['preview'] = null): ProjectSummary => ({
  activity,
  preview,
  name: record.name,
  title: text(record.storyboard.title),
  kind: record.storyboard.footage ? 'footage' : 'shots',
  theme: text(record.storyboard.theme),
  revision: record.revision,
  approval: approvalOf(record),
  madeAt: record.madeAt,
  finishedAt: record.finishedAt,
  archivedAt: record.archivedAt,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

export function makeProjectService(deps: {
  store: ProjectStore;
  catalog: CatalogIndex;
  /** Themes as one user sees them: built-in ones and their own. */
  themesFor: (userId: string) => Promise<ThemeLookup>;
  /** A link a browser can open for a stored file, for a project's preview. Absent: projects have no preview. */
  linkFor?: (storageKey: string) => Promise<string>;
  /** The ids of the user's own music beds. */
  musicFor?: (userId: string) => Promise<string[]>;
  /** The user's style profile, for a storyboard that names it. */
  styleFor?: (userId: string) => Promise<Record<string, unknown> | null>;
  /** The user's reference styles, by name, for a storyboard that names one. */
  stylesFor?: (userId: string) => Promise<Record<string, Record<string, unknown>>>;
  /** Whether the user has left notes on the storyboard that nobody has dealt with yet. */
  hasOpenStoryboardNotes?: (projectId: string) => Promise<boolean>;
  /** A small JSON file a job left in the project (the cut's record, the face track), or null. */
  readJson?: (projectId: string, path: string) => Promise<Record<string, unknown> | null>;
}): ProjectService {
  const previewOf = async (file: { kind: 'video' | 'image'; key: string } | undefined): Promise<ProjectSummary['preview']> =>
    file && deps.linkFor ? { kind: file.kind, url: await deps.linkFor(file.key) } : null;
  const { store, catalog } = deps;
  const shared = catalog.get('shared');
  if (!shared) throw new Error('The library catalog has no shared collection.');

  const check = async (userId: string, record: ProjectRecord): Promise<CheckResult> => {
    // A footage storyboard is checked against what the cut and footage jobs measured.
    const read = record.storyboard.footage ? deps.readJson : undefined;
    const [edl, faces] = read ? await Promise.all([read(record.id, 'edit/edl.json'), read(record.id, 'faces.json')]) : [null, null];
    return checkProject({
      storyboard: record.storyboard,
      plan: record.plan,
      edl,
      faces,
      music: record.storyboard.music ? ((await deps.musicFor?.(userId)) ?? []) : [],
      style: record.storyboard.style === 'profile' ? ((await deps.styleFor?.(userId)) ?? null) : null,
      styles: typeof record.storyboard.style === 'string' && record.storyboard.style !== 'profile' ? ((await deps.stylesFor?.(userId)) ?? {}) : {},
      made: record.madeAt !== null,
      themes: await deps.themesFor(userId),
      shared,
      safeZone: catalog.catalog.safeZone,
    });
  };

  const detail = async (userId: string, record: ProjectRecord): Promise<ProjectResult> => {
    const checked = await check(userId, record);
    // The outline is drawn from a storyboard that lays out; with the real voice timing and words when a job has left them.
    // A video that exists keeps its scenes whatever the check says now: they are what the user is looking at and leaves notes on.
    const outlined = checked.problems.length === 0 || record.madeAt !== null;
    const read = deps.readJson;
    const [voice, words] = outlined && read
      ? await Promise.all([record.storyboard.footage ? null : read(record.id, 'voice/voice.json'), record.storyboard.footage ? read(record.id, 'words.json') : null])
      : [null, null];
    const outline = outlined
      ? outlineOf(record.storyboard, { voice, words: Array.isArray(words?.words) ? (words.words as unknown[]) : [] })
      : { duration: null, sections: [], lanes: [] };
    return {
      t: 'ok',
      project: {
        ...summaryOf(record, (await store.activity(userId, record.id)).get(record.id), await previewOf((await store.previews(userId, record.id)).get(record.id))),
        storyboard: record.storyboard,
        plan: record.plan,
        check: checked,
        duration: outline.duration,
        sections: outline.sections.map(({ id, title, job, start, end, shots }) => ({ id, title, job, start, end, ...(shots ? { shots } : {}) })),
        lanes: outline.lanes,
      },
    };
  };

  const save: ProjectService['saveStoryboard'] = async (userId, name, input) => {
    const current = await store.get(userId, name);
    if (!current) return { t: 'not_found' };
    if (input.expectedRevision !== undefined && input.expectedRevision !== current.revision) {
      return { t: 'stale', revision: current.revision };
    }
    const saved = await store.saveStoryboard(userId, name, current.revision, {
      storyboard: input.storyboard,
      plan: input.plan === undefined ? current.plan : input.plan,
      source: input.source ?? 'api',
    });
    if (!saved) return { t: 'stale', revision: (await store.get(userId, name))?.revision ?? current.revision };
    return detail(userId, saved);
  };

  return {
    async list(userId) {
      const [records, activity, previews] = await Promise.all([store.list(userId), store.activity(userId), store.previews(userId)]);
      return Promise.all(records.map(async (record) => summaryOf(record, activity.get(record.id), await previewOf(previews.get(record.id)))));
    },

    async get(userId, name) {
      const record = await store.get(userId, name);
      return record ? detail(userId, record) : { t: 'not_found' };
    },

    async create(userId, input) {
      if ((await store.count(userId)) >= MAX_PROJECTS) return { t: 'limit_reached' };
      const record = await store.insert(userId, { name: input.name, storyboard: input.storyboard ?? {}, plan: input.plan ?? null, source: input.source ?? 'api' });
      if (!record) return { t: 'name_taken' };
      return detail(userId, record);
    },

    saveStoryboard: save,

    async approve(userId, name, revision) {
      const current = await store.get(userId, name);
      if (!current) return { t: 'not_found' };
      // The user approves what they saw: a storyboard edited since then is not it.
      if (revision !== current.revision) return { t: 'stale', revision: current.revision };
      const { problems } = await check(userId, current);
      if (problems.length > 0) return { t: 'not_valid', problems };
      // As upstream: a storyboard with the user's own unanswered notes on it is not ready to sign off.
      if (await deps.hasOpenStoryboardNotes?.(current.id)) return { t: 'open_notes' };
      const saved = await store.setApproval(userId, name, { revision, at: new Date().toISOString() });
      return saved ? detail(userId, saved) : { t: 'not_found' };
    },

    async revokeApproval(userId, name) {
      const saved = await store.setApproval(userId, name, null);
      return saved ? detail(userId, saved) : { t: 'not_found' };
    },

    async listRevisions(userId, name) {
      const record = await store.get(userId, name);
      return record ? store.listRevisions(record.id) : null;
    },

    async restoreRevision(userId, name, revision) {
      const record = await store.get(userId, name);
      const earlier = record && (await store.getRevision(record.id, revision));
      if (!record || !earlier) return { t: 'not_found' };
      return save(userId, name, { storyboard: earlier.storyboard, plan: earlier.plan, expectedRevision: record.revision, source: 'api' });
    },

    async finish(userId, name, keep) {
      const record = await store.get(userId, name);
      if (!record) return { t: 'not_found' };
      if (!record.madeAt || !(await keep(record.id))) return { t: 'not_made' };
      const saved = await store.setFinished(userId, name, new Date().toISOString());
      return saved ? detail(userId, saved) : { t: 'not_found' };
    },

    async reopen(userId, name) {
      const saved = await store.setFinished(userId, name, null);
      return saved ? detail(userId, saved) : { t: 'not_found' };
    },

    async update(userId, name, change) {
      const current = await store.get(userId, name);
      if (!current) return { t: 'not_found' };
      // A running job works in a folder named after the project.
      if (change.name !== undefined && change.name !== name && (await store.activity(userId, current.id)).get(current.id)?.working) return { t: 'busy' };
      const record = await store.update(userId, name, change);
      if (record === 'name_taken') return { t: 'name_taken' };
      return record ? detail(userId, record) : { t: 'not_found' };
    },

    async duplicate(userId, name, to, copyFiles) {
      const source = await store.get(userId, name);
      if (!source) return { t: 'not_found' };
      if ((await store.count(userId)) >= MAX_PROJECTS) return { t: 'limit_reached' };
      const record = await store.insert(userId, { name: to, storyboard: source.storyboard, plan: source.plan, source: 'api' });
      if (!record) return { t: 'name_taken' };
      await copyFiles(source.id, record.id);
      return detail(userId, record);
    },

    async delete(userId, name, forget) {
      const record = await store.get(userId, name);
      if (!record) return false;
      await forget?.(record.id);
      return store.delete(userId, name);
    },
    idOf: async (userId, name) => (await store.get(userId, name))?.id ?? null,
  };
}
