import type { BrandFile, CarouselJob } from '@contentskills/api-schema';
import { isUniqueViolation, json, type BrandFilesTable, type Db, type JobsTable } from '@contentskills/db';
import { RENDER_QUEUE, type JobQueue } from '@contentskills/queue';
import { storageKey, type ObjectStorage, type UploadTarget } from '@contentskills/storage';
import type { Selectable } from 'kysely';

export const MAX_BRAND_FILES = 3000;
const MAX_MEDIA_BYTES = 300 * 1024 * 1024;
const TYPES: Record<string, string> = {
  md: 'text/markdown; charset=utf-8', json: 'application/json; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  webp: 'image/webp', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
};
const typeOf = (path: string) => TYPES[path.split('.').pop()!.toLowerCase()] ?? 'application/octet-stream';

export interface BrandService {
  list(userId: string, prefix?: string): Promise<BrandFile[]>;
  readText(userId: string, path: string): Promise<string | null>;
  writeText(userId: string, path: string, text: string): Promise<BrandFile | 'limit_reached'>;
  createUpload(userId: string, path: string): Promise<{ file: BrandFile; upload: UploadTarget } | 'limit_reached'>;
  completeUpload(userId: string, id: string): Promise<BrandFile | 'not_found' | 'not_uploaded' | 'too_large'>;
  /** Copies a ready file of one of the user's projects into the workspace. */
  copyFromProject(userId: string, input: { project: string; file: string; to: string }): Promise<BrandFile | 'not_found' | 'limit_reached'>;
  /** Copies a ready file of the workspace into one of the user's projects, as an upload of that project. */
  copyToProject(userId: string, input: { file: string; project: string; to: string }): Promise<{ project: string; path: string; bytes: number | null } | 'not_found' | 'project_not_found'>;
  /** Starts drawing a carousel's slides from a style and a slides file already in the workspace. */
  renderCarousel(userId: string, input: { style: string; slides: string; out: string }): Promise<{ t: 'ok'; job: CarouselJob } | { t: 'missing'; path: string } | { t: 'busy' } | { t: 'queue_unavailable' }>;
  carouselJob(userId: string, id: string): Promise<CarouselJob | null>;
  /** Removes the file at `prefix`, or everything under it when it names a folder. */
  remove(userId: string, prefix: string): Promise<number>;
}

/**
 * A user's brand workspace: the folder the open-source personal-brand-os skill keeps on the user's machine
 * (weeks/, style/, references/, raw-videos/), kept in object storage, one object per file.
 */
export function makeBrandService(deps: { db: Db; storage: ObjectStorage; queue: JobQueue }): BrandService {
  const { db, storage, queue } = deps;
  const keyOf = (userId: string, path: string) => `users/${userId}/brand/${path}`;
  const toFile = async (row: Selectable<BrandFilesTable>): Promise<BrandFile> => ({
    id: row.id,
    path: row.path,
    bytes: row.bytes === null ? null : Number(row.bytes),
    status: row.status,
    url: row.status === 'ready' ? await storage.createDownloadUrl(row.storage_key, 3600) : null,
  });
  const full = async (userId: string, path: string) => {
    const existing = await db.selectFrom('brand_files').select('id').where('owner_id', '=', userId).where('path', '=', path).executeTakeFirst();
    if (existing) return false;
    const count = await db.selectFrom('brand_files').select((eb) => eb.fn.countAll<string>().as('n')).where('owner_id', '=', userId).executeTakeFirstOrThrow();
    return Number(count.n) >= MAX_BRAND_FILES;
  };
  const upsert = (userId: string, path: string, values: { status: 'pending' | 'ready'; bytes: number | null }) =>
    db
      .insertInto('brand_files')
      .values({ owner_id: userId, path, storage_key: keyOf(userId, path), content_type: typeOf(path), ...values })
      .onConflict((conflict) => conflict.columns(['owner_id', 'path']).doUpdateSet(values))
      .returningAll()
      .executeTakeFirstOrThrow();
  /** Rows at a path or under a folder. A prefix is matched on whole path segments, never as a pattern. */
  const under = (userId: string, prefix: string) => {
    const folder = prefix.replace(/\/+$/, '');
    return db
      .selectFrom('brand_files')
      .selectAll()
      .where('owner_id', '=', userId)
      .where((eb) => eb.or([eb('path', '=', folder), eb(eb.fn('left', ['path', eb.val(folder.length + 1)]), '=', `${folder}/`)]));
  };

  const toJob = async (row: Selectable<JobsTable>): Promise<CarouselJob> => {
    const out = String((row.input as { out?: unknown }).out ?? '');
    const slides = row.status === 'succeeded' ? (await under(row.owner_id, out).orderBy('path').execute()).filter((file) => /\/slide-\d+\.png$/.test(file.path)) : [];
    return { id: row.id, status: row.status, step: row.step, error: row.error, out, slides: await Promise.all(slides.map(toFile)) };
  };

  return {
    async renderCarousel(userId, input) {
      for (const path of [input.style, input.slides]) {
        const row = await db.selectFrom('brand_files').select('status').where('owner_id', '=', userId).where('path', '=', path).executeTakeFirst();
        if (row?.status !== 'ready') return { t: 'missing', path };
      }
      let row: Selectable<JobsTable>;
      try {
        row = await db.insertInto('jobs').values({ owner_id: userId, project_id: null, kind: 'carousel', revision: 0, input: json(input) }).returningAll().executeTakeFirstOrThrow();
      } catch (error) {
        // The database allows one carousel at a time per user.
        if (isUniqueViolation(error)) return { t: 'busy' };
        throw error;
      }
      try {
        await queue.enqueue(RENDER_QUEUE, { jobId: row.id });
      } catch {
        await db.updateTable('jobs').set({ status: 'failed', error: 'The job could not be queued.', finished_at: new Date() }).where('id', '=', row.id).execute();
        return { t: 'queue_unavailable' };
      }
      return { t: 'ok', job: await toJob(row) };
    },
    async copyFromProject(userId, input) {
      const source = await db
        .selectFrom('files')
        .innerJoin('projects', 'projects.id', 'files.project_id')
        .select(['files.storage_key', 'files.bytes'])
        .where('projects.owner_id', '=', userId)
        .where('projects.name', '=', input.project)
        .where('files.path', '=', input.file)
        .where('files.status', '=', 'ready')
        .executeTakeFirst();
      if (!source) return 'not_found';
      if (await full(userId, input.to)) return 'limit_reached';
      await storage.copy(source.storage_key, keyOf(userId, input.to));
      return toFile(await upsert(userId, input.to, { status: 'ready', bytes: source.bytes === null ? null : Number(source.bytes) }));
    },
    async copyToProject(userId, input) {
      const source = await db.selectFrom('brand_files').select(['storage_key', 'bytes', 'content_type']).where('owner_id', '=', userId).where('path', '=', input.file).where('status', '=', 'ready').executeTakeFirst();
      if (!source) return 'not_found';
      const project = await db.selectFrom('projects').select('id').where('owner_id', '=', userId).where('name', '=', input.project).executeTakeFirst();
      if (!project) return 'project_not_found';
      const key = storageKey(userId, project.id, input.to);
      await storage.copy(source.storage_key, key);
      const values = { content_type: source.content_type, bytes: source.bytes, status: 'ready' as const };
      await db
        .insertInto('files')
        .values({ owner_id: userId, project_id: project.id, path: input.to, role: 'upload', storage_key: key, ...values })
        .onConflict((conflict) => conflict.columns(['project_id', 'path']).doUpdateSet({ ...values, role: 'upload' }))
        .execute();
      return { project: input.project, path: input.to, bytes: source.bytes === null ? null : Number(source.bytes) };
    },
    async carouselJob(userId, id) {
      const row = await db.selectFrom('jobs').selectAll().where('owner_id', '=', userId).where('id', '=', id).where('kind', '=', 'carousel').executeTakeFirst();
      return row ? toJob(row) : null;
    },
    async list(userId, prefix) {
      const rows = await (prefix ? under(userId, prefix) : db.selectFrom('brand_files').selectAll().where('owner_id', '=', userId)).orderBy('path').limit(MAX_BRAND_FILES).execute();
      return Promise.all(rows.map(toFile));
    },
    async readText(userId, path) {
      const row = await db.selectFrom('brand_files').select(['storage_key', 'status']).where('owner_id', '=', userId).where('path', '=', path).executeTakeFirst();
      return row?.status === 'ready' ? storage.readText(row.storage_key) : null;
    },
    async writeText(userId, path, text) {
      if (await full(userId, path)) return 'limit_reached';
      await storage.putText(keyOf(userId, path), text, typeOf(path));
      return toFile(await upsert(userId, path, { status: 'ready', bytes: Buffer.byteLength(text) }));
    },
    async createUpload(userId, path) {
      if (await full(userId, path)) return 'limit_reached';
      const row = await upsert(userId, path, { status: 'pending', bytes: null });
      return { file: await toFile(row), upload: await storage.createUploadTarget(row.storage_key, row.content_type) };
    },
    async completeUpload(userId, id) {
      const row = await db.selectFrom('brand_files').selectAll().where('owner_id', '=', userId).where('id', '=', id).executeTakeFirst();
      if (!row) return 'not_found';
      const bytes = await storage.size(row.storage_key);
      if (bytes === null) return 'not_uploaded';
      if (bytes > MAX_MEDIA_BYTES) {
        await storage.remove([row.storage_key]);
        await db.deleteFrom('brand_files').where('id', '=', row.id).execute();
        return 'too_large';
      }
      return toFile(await db.updateTable('brand_files').set({ status: 'ready', bytes }).where('id', '=', row.id).returningAll().executeTakeFirstOrThrow());
    },
    async remove(userId, prefix) {
      const rows = await under(userId, prefix).execute();
      if (rows.length === 0) return 0;
      await storage.remove(rows.map((row) => row.storage_key));
      await db.deleteFrom('brand_files').where('owner_id', '=', userId).where('id', 'in', rows.map((row) => row.id)).execute();
      return rows.length;
    },
  };
}
