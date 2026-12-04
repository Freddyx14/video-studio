import type { ProjectFile } from '@contentskills/api-schema';
import { iso, type Db, type FilesTable } from '@contentskills/db';
import { storageKey, type ObjectStorage, type UploadTarget } from '@contentskills/storage';
import type { Selectable } from 'kysely';

export const MAX_FILES_PER_PROJECT = 400;
const LINK_SECONDS = 3600;

export type UploadResult =
  | { t: 'ok'; file: ProjectFile; upload: UploadTarget }
  | { t: 'project_not_found' }
  | { t: 'limit_reached' };

export interface FileService {
  createUpload(userId: string, project: string, input: { path: string; contentType: string }): Promise<UploadResult>;
  /** Marks an upload ready once its bytes are in storage. `not_uploaded` when they are not. */
  complete(userId: string, project: string, id: string): Promise<ProjectFile | 'not_found' | 'not_uploaded'>;
  list(userId: string, project: string, prefix?: string): Promise<ProjectFile[] | null>;
  delete(userId: string, project: string, id: string): Promise<'ok' | 'not_found' | 'not_an_upload'>;
  /** The given paths of a project as files with links, for a job's outputs. */
  byPaths(projectId: string, paths: string[]): Promise<ProjectFile[]>;
  /** Removes every stored object of a project. Its rows go with the project. */
  removeAll(projectId: string): Promise<void>;
  /** Copies what the user uploaded to one project (not what jobs made) into another of theirs. */
  copyUploads(ownerId: string, fromProjectId: string, toProjectId: string): Promise<void>;
  /** Copies one ready file of a project to another path in it. False when the source is not there. */
  copyWithin(projectId: string, ownerId: string, from: string, to: string): Promise<boolean>;
  /** A project's word timings; null when the project does not exist or has none yet. */
  readWords(userId: string, project: string): Promise<{ words: unknown[] } | null>;
  /** Replaces a project's word timings. False when the project does not exist. */
  writeWords(userId: string, project: string, words: unknown[]): Promise<boolean>;
  /** A small JSON file of a project (edit/edl.json, faces.json), or null. */
  readJson(projectId: string, path: string): Promise<Record<string, unknown> | null>;
}

export function makeFileService(deps: { db: Db; storage: ObjectStorage }): FileService {
  const { db, storage } = deps;

  const toFile = async (row: Selectable<FilesTable>): Promise<ProjectFile> => ({
    id: row.id,
    path: row.path,
    role: row.role,
    contentType: row.content_type,
    bytes: row.bytes === null ? null : Number(row.bytes),
    status: row.status,
    url: row.status === 'ready' ? await storage.createDownloadUrl(row.storage_key, LINK_SECONDS) : null,
    createdAt: iso(row.created_at),
  });

  const projectOf = (userId: string, name: string) =>
    db.selectFrom('projects').select('id').where('owner_id', '=', userId).where('name', '=', name).executeTakeFirst();

  const fileOf = async (userId: string, project: string, id: string) => {
    const owner = await projectOf(userId, project);
    if (!owner) return null;
    return (await db.selectFrom('files').selectAll().where('project_id', '=', owner.id).where('id', '=', id).executeTakeFirst()) ?? null;
  };

  return {
    async createUpload(userId, project, input) {
      const owner = await projectOf(userId, project);
      if (!owner) return { t: 'project_not_found' };
      const count = await db.selectFrom('files').select((eb) => eb.fn.countAll<string>().as('n')).where('project_id', '=', owner.id).executeTakeFirstOrThrow();
      if (Number(count.n) >= MAX_FILES_PER_PROJECT) return { t: 'limit_reached' };

      const key = storageKey(userId, owner.id, input.path);
      // Uploading to a path again replaces the file, as saving over a local file would.
      const row = await db
        .insertInto('files')
        .values({ owner_id: userId, project_id: owner.id, path: input.path, role: 'upload', storage_key: key, content_type: input.contentType })
        .onConflict((conflict) =>
          conflict.columns(['project_id', 'path']).doUpdateSet({ role: 'upload', content_type: input.contentType, status: 'pending', bytes: null }),
        )
        .returningAll()
        .executeTakeFirstOrThrow();
      return { t: 'ok', file: await toFile(row), upload: await storage.createUploadTarget(key, input.contentType) };
    },

    async complete(userId, project, id) {
      const row = await fileOf(userId, project, id);
      if (!row) return 'not_found';
      const bytes = await storage.size(row.storage_key);
      if (bytes === null) return 'not_uploaded';
      const saved = await db.updateTable('files').set({ status: 'ready', bytes }).where('id', '=', row.id).returningAll().executeTakeFirstOrThrow();
      return toFile(saved);
    },

    async list(userId, project, prefix) {
      const owner = await projectOf(userId, project);
      if (!owner) return null;
      let query = db.selectFrom('files').selectAll().where('project_id', '=', owner.id);
      // The prefix is compared, not pattern-matched, so `%` and `_` in it mean themselves.
      if (prefix) query = query.where((eb) => eb(eb.fn('starts_with', [eb.ref('path'), eb.val(prefix)]), '=', true));
      const rows = await query.orderBy('path').execute();
      return Promise.all(rows.map(toFile));
    },

    async delete(userId, project, id) {
      const row = await fileOf(userId, project, id);
      if (!row) return 'not_found';
      if (row.role !== 'upload') return 'not_an_upload';
      await storage.remove([row.storage_key]);
      await db.deleteFrom('files').where('id', '=', row.id).execute();
      return 'ok';
    },

    async byPaths(projectId, paths) {
      if (paths.length === 0) return [];
      const rows = await db.selectFrom('files').selectAll().where('project_id', '=', projectId).where('path', 'in', paths).orderBy('path').execute();
      return Promise.all(rows.map(toFile));
    },

    async copyUploads(ownerId, fromProjectId, toProjectId) {
      const rows = await db.selectFrom('files').selectAll().where('project_id', '=', fromProjectId).where('owner_id', '=', ownerId).where('role', '=', 'upload').where('status', '=', 'ready').execute();
      for (const row of rows) {
        const key = storageKey(ownerId, toProjectId, row.path);
        await storage.copy(row.storage_key, key);
        await db.insertInto('files').values({ owner_id: ownerId, project_id: toProjectId, path: row.path, role: 'upload', storage_key: key, content_type: row.content_type, bytes: row.bytes, status: 'ready' }).execute();
      }
    },
    async removeAll(projectId) {
      const rows = await db.selectFrom('files').select('storage_key').where('project_id', '=', projectId).execute();
      if (rows.length > 0) await storage.remove(rows.map((row) => row.storage_key));
    },

    async readWords(userId, project) {
      const owner = await projectOf(userId, project);
      const json = owner && (await this.readJson(owner.id, 'words.json'));
      // The pipeline writes either {words: […]} or the bare list.
      const words = Array.isArray(json) ? json : json && Array.isArray((json as { words?: unknown }).words) ? (json as { words: unknown[] }).words : null;
      return words ? { words } : null;
    },
    async writeWords(userId, project, words) {
      const owner = await projectOf(userId, project);
      if (!owner) return false;
      const key = storageKey(userId, owner.id, 'words.json');
      const text = JSON.stringify({ words });
      await storage.putText(key, text, 'application/json; charset=utf-8');
      const values = { content_type: 'application/json', bytes: Buffer.byteLength(text), status: 'ready' as const };
      await db
        .insertInto('files')
        .values({ owner_id: userId, project_id: owner.id, path: 'words.json', role: 'output', storage_key: key, ...values })
        .onConflict((conflict) => conflict.columns(['project_id', 'path']).doUpdateSet({ ...values, updated_at: new Date() }))
        .execute();
      return true;
    },
    async copyWithin(projectId, ownerId, from, to) {
      const source = await db.selectFrom('files').selectAll().where('project_id', '=', projectId).where('path', '=', from).where('status', '=', 'ready').executeTakeFirst();
      if (!source) return false;
      const key = storageKey(ownerId, projectId, to);
      await storage.copy(source.storage_key, key);
      const values = { content_type: source.content_type, bytes: source.bytes, status: 'ready' as const };
      await db
        .insertInto('files')
        .values({ owner_id: ownerId, project_id: projectId, path: to, role: 'output', storage_key: key, ...values })
        .onConflict((conflict) => conflict.columns(['project_id', 'path']).doUpdateSet({ ...values, updated_at: new Date() }))
        .execute();
      return true;
    },

    async readJson(projectId, path) {
      const row = await db.selectFrom('files').select('storage_key').where('project_id', '=', projectId).where('path', '=', path).where('status', '=', 'ready').executeTakeFirst();
      if (!row) return null;
      try {
        const text = await storage.readText(row.storage_key);
        const value: unknown = text ? JSON.parse(text) : null;
        return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
      } catch {
        return null;
      }
    },
  };
}
