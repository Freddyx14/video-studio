import type { Selectable } from 'kysely';
import { iso, isUniqueViolation, json, type Db } from '@contentskills/db';
import type { JsonObject, ProjectsTable } from '@contentskills/db';

export type { JsonObject };

export interface ProjectRecord {
  id: string;
  name: string;
  storyboard: JsonObject;
  plan: JsonObject | null;
  revision: number;
  approvedRevision: number | null;
  approvedAt: string | null;
  madeAt: string | null;
  finishedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RevisionRecord {
  revision: number;
  storyboard: JsonObject;
  plan: JsonObject | null;
  source: string;
  createdAt: string;
}

/** Where projects are kept. Every call is scoped to one owner. */
export interface ProjectActivity {
  openNotes: number;
  working: boolean;
  failed: boolean;
}

export interface ProjectStore {
  /** The file that shows each project best (or one project), by project id. */
  previews(ownerId: string, projectId?: string): Promise<Map<string, { kind: 'video' | 'image'; key: string }>>;
  /** What is going on with each of a user's projects (or with one), by project id. */
  activity(ownerId: string, projectId?: string): Promise<Map<string, ProjectActivity>>;
  list(ownerId: string): Promise<ProjectRecord[]>;
  count(ownerId: string): Promise<number>;
  get(ownerId: string, name: string): Promise<ProjectRecord | null>;
  /** Returns null when the owner already has a project with that name. */
  insert(ownerId: string, input: { name: string; storyboard: JsonObject; plan: JsonObject | null; source: string }): Promise<ProjectRecord | null>;
  /**
   * Writes a new storyboard as revision `from + 1` and records it in the history,
   * only if the project is still at revision `from`. Returns null when someone
   * else saved first.
   */
  saveStoryboard(ownerId: string, name: string, from: number, next: { storyboard: JsonObject; plan: JsonObject | null; source: string }): Promise<ProjectRecord | null>;
  setApproval(ownerId: string, name: string, approval: { revision: number; at: string } | null): Promise<ProjectRecord | null>;
  setFinished(ownerId: string, name: string, at: string | null): Promise<ProjectRecord | null>;
  listRevisions(projectId: string): Promise<Omit<RevisionRecord, 'storyboard' | 'plan'>[]>;
  getRevision(projectId: string, revision: number): Promise<RevisionRecord | null>;
  delete(ownerId: string, name: string): Promise<boolean>;
  /** Renames and/or archives a project. Null when it does not exist; 'name_taken' when the new name is in use. */
  update(ownerId: string, name: string, change: { name?: string; archived?: boolean }): Promise<ProjectRecord | null | 'name_taken'>;
}

const toRecord = (row: Selectable<ProjectsTable>): ProjectRecord => ({
  id: row.id,
  name: row.name,
  storyboard: row.storyboard ?? {},
  plan: row.plan ?? null,
  revision: row.revision,
  approvedRevision: row.approved_revision,
  approvedAt: row.approved_at ? iso(row.approved_at) : null,
  madeAt: row.made_at ? iso(row.made_at) : null,
  finishedAt: row.finished_at ? iso(row.finished_at) : null,
  archivedAt: row.archived_at ? iso(row.archived_at) : null,
  createdAt: iso(row.created_at),
  updatedAt: iso(row.updated_at),
});

const planJson = (plan: JsonObject | null) => (plan === null ? null : json(plan));

export function makeProjectStore(db: Db): ProjectStore {
  return {
    async list(ownerId) {
      const rows = await db.selectFrom('projects').selectAll().where('owner_id', '=', ownerId).orderBy('updated_at', 'desc').execute();
      return rows.map(toRecord);
    },
    async activity(ownerId, projectId) {
      const notes = await db
        .selectFrom('review_marks')
        .innerJoin('projects', 'projects.id', 'review_marks.project_id')
        .select(['review_marks.project_id as id', (eb) => eb.fn.countAll<string>().as('n')])
        .where('projects.owner_id', '=', ownerId)
        .where('review_marks.status', '!=', 'done')
        .where('review_marks.kind', '!=', 'keep')
        .$if(projectId !== undefined, (query) => query.where('review_marks.project_id', '=', projectId!))
        .groupBy('review_marks.project_id')
        .execute();
      // The newest job of each project: running now, or how the last one ended.
      const jobs = await db
        .selectFrom('jobs')
        .distinctOn('project_id')
        .select(['project_id as id', 'status', 'kind'])
        .where('owner_id', '=', ownerId)
        .where('project_id', 'is not', null)
        .$if(projectId !== undefined, (query) => query.where('project_id', '=', projectId!))
        .orderBy('project_id')
        .orderBy('created_at', 'desc')
        .execute();
      const activity = new Map<string, ProjectActivity>();
      const of = (id: string) => activity.get(id) ?? activity.set(id, { openNotes: 0, working: false, failed: false }).get(id)!;
      for (const row of notes) of(row.id).openNotes = Number(row.n);
      for (const row of jobs) {
        if (!row.id) continue;
        of(row.id).working = row.status === 'queued' || row.status === 'running';
        // A failed make, change, trim or undo is something to look at; a failed still or measurement is not.
        of(row.id).failed = row.status === 'failed' && ['make', 'patch', 'trim', 'undo'].includes(row.kind);
      }
      return activity;
    },
    async previews(ownerId, projectId) {
      const rows = await db
        .selectFrom('files')
        .select(['project_id', 'path', 'storage_key'])
        .where('owner_id', '=', ownerId)
        .where('status', '=', 'ready')
        .where((eb) => eb.or([eb('path', 'in', ['out/final.mp4', 'out/cut.mp4']), eb('path', 'like', 'out/review/01-%.jpg')]))
        .$if(projectId !== undefined, (query) => query.where('project_id', '=', projectId!))
        .execute();
      // The finished video, else the latest one, else the first scene's picture.
      const rank = (path: string) => (path === 'out/final.mp4' ? 0 : path === 'out/cut.mp4' ? 1 : 2);
      const best = new Map<string, { path: string; key: string }>();
      for (const row of rows) {
        const current = best.get(row.project_id);
        if (!current || rank(row.path) < rank(current.path)) best.set(row.project_id, { path: row.path, key: row.storage_key });
      }
      return new Map([...best].map(([id, file]) => [id, { kind: file.path.endsWith('.mp4') ? ('video' as const) : ('image' as const), key: file.key }]));
    },
    async count(ownerId) {
      const row = await db.selectFrom('projects').select((eb) => eb.fn.countAll<string>().as('n')).where('owner_id', '=', ownerId).executeTakeFirstOrThrow();
      return Number(row.n);
    },
    async get(ownerId, name) {
      const row = await db.selectFrom('projects').selectAll().where('owner_id', '=', ownerId).where('name', '=', name).executeTakeFirst();
      return row ? toRecord(row) : null;
    },
    async insert(ownerId, input) {
      try {
        return await db.transaction().execute(async (trx) => {
          const row = await trx
            .insertInto('projects')
            .values({ owner_id: ownerId, name: input.name, storyboard: json(input.storyboard), plan: planJson(input.plan) })
            .returningAll()
            .executeTakeFirstOrThrow();
          await trx
            .insertInto('project_revisions')
            .values({ project_id: row.id, revision: row.revision, storyboard: json(input.storyboard), plan: planJson(input.plan), source: input.source })
            .execute();
          return toRecord(row);
        });
      } catch (error) {
        if (isUniqueViolation(error)) return null;
        throw error;
      }
    },
    async saveStoryboard(ownerId, name, from, next) {
      return db.transaction().execute(async (trx) => {
        const row = await trx
          .updateTable('projects')
          .set({ storyboard: json(next.storyboard), plan: planJson(next.plan), revision: from + 1, updated_at: new Date() })
          .where('owner_id', '=', ownerId)
          .where('name', '=', name)
          .where('revision', '=', from)
          .returningAll()
          .executeTakeFirst();
        if (!row) return null;
        await trx
          .insertInto('project_revisions')
          .values({ project_id: row.id, revision: row.revision, storyboard: json(next.storyboard), plan: planJson(next.plan), source: next.source })
          .execute();
        return toRecord(row);
      });
    },
    async setApproval(ownerId, name, approval) {
      const row = await db
        .updateTable('projects')
        .set({ approved_revision: approval?.revision ?? null, approved_at: approval?.at ?? null })
        .where('owner_id', '=', ownerId)
        .where('name', '=', name)
        .returningAll()
        .executeTakeFirst();
      return row ? toRecord(row) : null;
    },
    async setFinished(ownerId, name, at) {
      const row = await db.updateTable('projects').set({ finished_at: at }).where('owner_id', '=', ownerId).where('name', '=', name).returningAll().executeTakeFirst();
      return row ? toRecord(row) : null;
    },
    async listRevisions(projectId) {
      const rows = await db
        .selectFrom('project_revisions')
        .select(['revision', 'source', 'created_at'])
        .where('project_id', '=', projectId)
        .orderBy('revision', 'desc')
        .limit(100)
        .execute();
      return rows.map((row) => ({ revision: row.revision, source: row.source, createdAt: iso(row.created_at) }));
    },
    async getRevision(projectId, revision) {
      const row = await db.selectFrom('project_revisions').selectAll().where('project_id', '=', projectId).where('revision', '=', revision).executeTakeFirst();
      return row ? { revision: row.revision, storyboard: row.storyboard, plan: row.plan ?? null, source: row.source, createdAt: iso(row.created_at) } : null;
    },
    async update(ownerId, name, change) {
      try {
        const row = await db
          .updateTable('projects')
          .set({ ...(change.name === undefined ? {} : { name: change.name }), ...(change.archived === undefined ? {} : { archived_at: change.archived ? new Date() : null }) })
          .where('owner_id', '=', ownerId)
          .where('name', '=', name)
          .returningAll()
          .executeTakeFirst();
        return row ? toRecord(row) : null;
      } catch (error) {
        if (isUniqueViolation(error)) return 'name_taken';
        throw error;
      }
    },
    async delete(ownerId, name) {
      const result = await db.deleteFrom('projects').where('owner_id', '=', ownerId).where('name', '=', name).executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
