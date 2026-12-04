import type { MusicBed } from '@contentskills/api-schema';
import { isUniqueViolation, type Db, type MusicBedsTable } from '@contentskills/db';
import type { ObjectStorage, UploadTarget } from '@contentskills/storage';
import type { Selectable } from 'kysely';

export const MAX_MUSIC_BEDS = 20;
const MAX_BYTES = 40 * 1024 * 1024;
const TYPES: Record<string, string> = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4' };

export type AddBedResult = { t: 'ok'; bed: MusicBed; upload: UploadTarget } | { t: 'taken' } | { t: 'limit_reached' } | { t: 'invalid'; message: string };

export interface MusicService {
  list(userId: string): Promise<MusicBed[]>;
  /** The ids a storyboard of this user may name as its music. */
  names(userId: string): Promise<string[]>;
  add(userId: string, input: { slug: string; name: string; fileName: string; beatAt?: number; seconds?: number; mood?: string }): Promise<AddBedResult>;
  complete(userId: string, id: string): Promise<MusicBed | 'not_found' | 'not_uploaded' | 'too_large'>;
  remove(userId: string, id: string): Promise<boolean>;
}

/** A user's own music beds. The track is theirs to have the right to; it is used only in their own videos. */
export function makeMusicService(deps: { db: Db; storage: ObjectStorage }): MusicService {
  const { db, storage } = deps;
  const toBed = async (row: Selectable<MusicBedsTable>): Promise<MusicBed> => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    beatAt: row.beat_at,
    seconds: row.seconds,
    mood: row.mood,
    status: row.status,
    url: row.status === 'ready' ? await storage.createDownloadUrl(row.storage_key, 3600) : null,
  });
  const own = (userId: string, id: string) => db.selectFrom('music_beds').selectAll().where('owner_id', '=', userId).where('id', '=', id).executeTakeFirst();

  return {
    async list(userId) {
      const rows = await db.selectFrom('music_beds').selectAll().where('owner_id', '=', userId).orderBy('name').execute();
      return Promise.all(rows.map(toBed));
    },
    async names(userId) {
      return (await db.selectFrom('music_beds').select('slug').where('owner_id', '=', userId).where('status', '=', 'ready').execute()).map((row) => row.slug);
    },
    async add(userId, input) {
      if (!input.name.trim()) return { t: 'invalid', message: 'Give the track a name.' };
      const count = await db.selectFrom('music_beds').select((eb) => eb.fn.countAll<string>().as('n')).where('owner_id', '=', userId).executeTakeFirstOrThrow();
      if (Number(count.n) >= MAX_MUSIC_BEDS) return { t: 'limit_reached' };
      const extension = input.fileName.split('.').pop()!.toLowerCase();
      // Stored under its id, so what the storyboard names is the file the mixer opens.
      const fileName = `${input.slug}.${extension}`;
      const key = `users/${userId}/music/${fileName}`;
      try {
        const row = await db
          .insertInto('music_beds')
          .values({ owner_id: userId, slug: input.slug, name: input.name.trim(), file_name: fileName, storage_key: key, beat_at: input.beatAt ?? null, seconds: input.seconds ?? null, mood: input.mood?.trim() || null })
          .returningAll()
          .executeTakeFirstOrThrow();
        return { t: 'ok', bed: await toBed(row), upload: await storage.createUploadTarget(key, TYPES[extension] ?? 'audio/mpeg') };
      } catch (error) {
        if (isUniqueViolation(error)) return { t: 'taken' };
        throw error;
      }
    },
    async complete(userId, id) {
      const row = await own(userId, id);
      if (!row) return 'not_found';
      const bytes = await storage.size(row.storage_key);
      if (bytes === null) return 'not_uploaded';
      if (bytes > MAX_BYTES) {
        await storage.remove([row.storage_key]);
        await db.deleteFrom('music_beds').where('id', '=', row.id).execute();
        return 'too_large';
      }
      return toBed(await db.updateTable('music_beds').set({ status: 'ready', bytes }).where('id', '=', row.id).returningAll().executeTakeFirstOrThrow());
    },
    async remove(userId, id) {
      const row = await own(userId, id);
      if (!row) return false;
      await storage.remove([row.storage_key]);
      await db.deleteFrom('music_beds').where('id', '=', row.id).execute();
      return true;
    },
  };
}
