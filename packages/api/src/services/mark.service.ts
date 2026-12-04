import type { Mark } from '@contentskills/api-schema';
import { iso, type Db, type ReviewMarksTable } from '@contentskills/db';
import type { Selectable } from 'kysely';

export const MAX_MARKS = 300;

type Kind = Mark['kind'];
type Status = Mark['status'];

export interface MarkInput {
  start: number;
  end: number;
  note: string;
  kind?: Kind;
  stage?: Mark['stage'];
  section?: string;
  ref?: string;
  shots?: string[];
}
export interface MarkPatch {
  note?: string;
  reply?: string;
  kind?: Kind;
  status?: Status;
  start?: number;
  end?: number;
  shots?: string[];
}

export type MarkResult = { t: 'ok'; mark: Mark } | { t: 'not_found' } | { t: 'invalid'; message: string } | { t: 'limit_reached' };

export interface MarkService {
  list(userId: string, project: string): Promise<Mark[] | null>;
  add(userId: string, project: string, input: MarkInput): Promise<MarkResult>;
  update(userId: string, project: string, id: string, patch: MarkPatch): Promise<MarkResult>;
  remove(userId: string, project: string, id: string): Promise<boolean>;
}

const round = (seconds: number) => Math.round(seconds * 1000) / 1000;
const numberOf = (id: string) => Number(id.slice(1));

const toMark = (row: Selectable<ReviewMarksTable>): Mark => ({
  id: `m${row.number}`,
  ref: row.ref,
  section: row.section,
  start: row.start_seconds,
  end: row.end_seconds,
  kind: row.kind,
  status: row.status,
  note: row.note,
  reply: row.reply,
  stage: row.stage,
  shots: Array.isArray(row.shots) ? row.shots : [],
  createdAt: iso(row.created_at),
  updatedAt: iso(row.updated_at),
});

/** Review notes, with the rules of the open-source `review-store.mjs`. */
export function makeMarkService(db: Db): MarkService {
  const projectOf = (userId: string, name: string) =>
    db.selectFrom('projects').select('id').where('owner_id', '=', userId).where('name', '=', name).executeTakeFirst();

  return {
    async list(userId, project) {
      const owner = await projectOf(userId, project);
      if (!owner) return null;
      const rows = await db.selectFrom('review_marks').selectAll().where('project_id', '=', owner.id).orderBy('number').execute();
      return rows.map(toMark);
    },

    async add(userId, project, input) {
      const note = input.note.trim();
      if (!note) return { t: 'invalid', message: 'Say what should happen in "note".' };
      if (!(input.end > input.start)) return { t: 'invalid', message: '"end" must be after "start".' };
      const owner = await projectOf(userId, project);
      if (!owner) return { t: 'not_found' };

      return db.transaction().execute(async (trx) => {
        const count = await trx.selectFrom('review_marks').select((eb) => eb.fn.countAll<string>().as('n')).where('project_id', '=', owner.id).executeTakeFirstOrThrow();
        if (Number(count.n) >= MAX_MARKS) return { t: 'limit_reached' } as const;
        // The counter only goes up, so a removed mark's id is never given out again.
        const next = await trx
          .updateTable('projects')
          .set((eb) => ({ last_mark: eb('last_mark', '+', 1) }))
          .where('id', '=', owner.id)
          .returning('last_mark')
          .executeTakeFirstOrThrow();
        const row = await trx
          .insertInto('review_marks')
          .values({
            project_id: owner.id,
            number: next.last_mark,
            ref: input.ref?.trim() ?? '',
            section: input.section?.trim() ?? '',
            start_seconds: round(input.start),
            end_seconds: round(input.end),
            kind: input.kind ?? 'change',
            // A 👍 asks for nothing: it is done the moment it is given, as in the open-source review file.
            status: input.kind === 'keep' ? 'done' : 'open',
            note,
            stage: input.stage ?? 'video',
            shots: JSON.stringify([...new Set(input.shots ?? [])]),
          })
          .returningAll()
          .executeTakeFirstOrThrow();
        return { t: 'ok', mark: toMark(row) } as const;
      });
    },

    async update(userId, project, id, patch) {
      const owner = await projectOf(userId, project);
      if (!owner) return { t: 'not_found' };
      const current = await db.selectFrom('review_marks').selectAll().where('project_id', '=', owner.id).where('number', '=', numberOf(id)).executeTakeFirst();
      if (!current) return { t: 'not_found' };

      const note = patch.note === undefined ? current.note : patch.note.trim();
      if (!note) return { t: 'invalid', message: 'A mark needs a note.' };
      const start = patch.start === undefined ? current.start_seconds : round(patch.start);
      const end = patch.end === undefined ? current.end_seconds : round(patch.end);
      if (!(end > start)) return { t: 'invalid', message: '"end" must be after "start".' };

      const row = await db
        .updateTable('review_marks')
        .set({
          note,
          start_seconds: start,
          end_seconds: end,
          ...(patch.reply === undefined ? {} : { reply: patch.reply.trim() }),
          ...(patch.kind === undefined ? {} : { kind: patch.kind }),
          ...(patch.status === undefined ? {} : { status: patch.status }),
          ...(patch.shots === undefined ? {} : { shots: JSON.stringify([...new Set(patch.shots)]) }),
          updated_at: new Date(),
        })
        .where('project_id', '=', owner.id)
        .where('number', '=', current.number)
        .returningAll()
        .executeTakeFirstOrThrow();
      return { t: 'ok', mark: toMark(row) };
    },

    async remove(userId, project, id) {
      const owner = await projectOf(userId, project);
      if (!owner) return false;
      const result = await db.deleteFrom('review_marks').where('project_id', '=', owner.id).where('number', '=', numberOf(id)).executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
