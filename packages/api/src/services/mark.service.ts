import type { Mark } from '@contentskills/api-schema';
import { iso, nextSentAt, type Db, type ReviewMarksTable } from '@contentskills/db';
import { sql, type Selectable } from 'kysely';

export const MAX_MARKS = 300;
/** A listener that has not asked for this long is gone. It asks about every 2 seconds. */
const LISTENING_SECONDS = 10;
/** Its last visit is written down again only when older than this, so a quiet poll writes nothing. */
const PRESENCE_SECONDS = 3;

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

export type MarkResult = { t: 'ok'; mark: Mark } | { t: 'not_found' } | { t: 'invalid'; message: string } | { t: 'limit_reached' } | { t: 'received' };

/** `listening`: a chat is waiting for this project's notes right now. */
export interface MarkList {
  marks: Mark[];
  listening: boolean;
}
export type SendResult = ({ t: 'ok' } & MarkList) | { t: 'not_found'; what: 'project' | 'note' } | { t: 'invalid'; message: string } | { t: 'finished' };

export interface ReceiveInput {
  listener: string;
  start?: boolean;
  /** Each note as it was handed out: one sent again or changed since then is still to be given. */
  received?: { id: string; sentAt: string }[];
  stop?: boolean;
}
export type ReceiveResult = { t: 'ok'; kind: 'footage' | 'shots'; marks: Mark[] } | { t: 'replaced'; kind: 'footage' | 'shots' } | { t: 'not_found' };

export interface MarkService {
  list(userId: string, project: string): Promise<MarkList | null>;
  /** Sends notes to the agent, all or none. They wait if nobody is listening. Returns the notes sent. */
  send(userId: string, project: string, ids: string[]): Promise<SendResult>;
  /** A listener's poll: keeps its presence, takes note of what its chat received, and returns what is waiting. */
  receive(userId: string, project: string, input: ReceiveInput): Promise<ReceiveResult>;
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
  sentAt: row.sent_at ? iso(row.sent_at) : null,
  receivedAt: row.received_at ? iso(row.received_at) : null,
  createdAt: iso(row.created_at),
  updatedAt: iso(row.updated_at),
});

const now = sql<Date>`now()`;
const seenWithin = (seconds: number) => sql<boolean>`coalesce(projects.listener_seen_at > now() - make_interval(secs => ${seconds}), false)`;

/** Review notes, with the rules of the open-source `review-store.mjs`. */
export function makeMarkService(db: Db): MarkService {
  const projectOf = (userId: string, name: string) =>
    db.selectFrom('projects').select('id').where('owner_id', '=', userId).where('name', '=', name).executeTakeFirst();

  /** Sent and not received, oldest first; nothing unless `listener` is still the current one, nor while the video is finished. */
  const waitingFor = async (on: Db, projectId: string, listener: string): Promise<Mark[]> => {
    const rows = await on
      .selectFrom('review_marks')
      .innerJoin('projects', 'projects.id', 'review_marks.project_id')
      .selectAll('review_marks')
      .where('projects.id', '=', projectId)
      .where('projects.listener_id', '=', listener)
      .where('projects.finished_at', 'is', null)
      .where('review_marks.sent_at', 'is not', null)
      .where('review_marks.received_at', 'is', null)
      .where('review_marks.status', '!=', 'done')
      .where('review_marks.kind', '!=', 'keep')
      .orderBy('review_marks.number')
      .execute();
    return rows.map(toMark);
  };

  return {
    async list(userId, project) {
      const owner = await db.selectFrom('projects').select(['id', seenWithin(LISTENING_SECONDS).as('listening')]).where('owner_id', '=', userId).where('name', '=', project).executeTakeFirst();
      if (!owner) return null;
      const rows = await db.selectFrom('review_marks').selectAll().where('project_id', '=', owner.id).orderBy('number').execute();
      return { marks: rows.map(toMark), listening: owner.listening };
    },

    async send(userId, project, ids) {
      return db.transaction().execute(async (trx) => {
        // Held until the notes are sent, so the video cannot be finished in between.
        const owner = await trx
          .selectFrom('projects')
          .select(['id', 'finished_at', seenWithin(LISTENING_SECONDS).as('listening')])
          .where('owner_id', '=', userId)
          .where('name', '=', project)
          .forUpdate()
          .executeTakeFirst();
        if (!owner) return { t: 'not_found', what: 'project' } as const;
        if (owner.finished_at) return { t: 'finished' } as const;

        const numbers = ids.map(numberOf);
        const found = await trx.selectFrom('review_marks').select(['number', 'kind', 'status']).where('project_id', '=', owner.id).where('number', 'in', numbers).orderBy('number').forUpdate().execute();
        if (found.length < numbers.length) return { t: 'not_found', what: 'note' } as const;
        const keep = found.find((row) => row.kind === 'keep');
        if (keep) return { t: 'invalid', message: `m${keep.number} is a 👍: it asks for no change, so there is nothing to send.` } as const;
        const done = found.find((row) => row.status === 'done');
        if (done) return { t: 'invalid', message: `m${done.number} is already done. Reopen it to send it again.` } as const;

        const rows = await trx
          .updateTable('review_marks')
          .set({ status: 'in-progress', sent_at: nextSentAt, received_at: null })
          .where('project_id', '=', owner.id)
          .where('number', 'in', numbers)
          .returningAll()
          .execute();
        return { t: 'ok', marks: rows.sort((a, b) => a.number - b.number).map(toMark), listening: owner.listening } as const;
      });
    },

    async receive(userId, project, { listener, start, received = [], stop }) {
      const owner = await db
        .selectFrom('projects')
        .select(['id', 'listener_id', sql<unknown>`storyboard -> 'footage'`.as('footage'), seenWithin(PRESENCE_SECONDS).as('fresh')])
        .where('owner_id', '=', userId)
        .where('name', '=', project)
        .executeTakeFirst();
      if (!owner) return { t: 'not_found' };
      const kind = owner.footage ? 'footage' : 'shots';

      // The usual poll: the current listener, seen a moment ago, with nothing to say. It only reads.
      if (owner.listener_id === listener && owner.fresh && !start && !stop && received.length === 0) {
        return { t: 'ok', kind, marks: await waitingFor(db, owner.id, listener) };
      }

      return db.transaction().execute(async (trx) => {
        // Who the current listener is, is decided with the row held: two that call at once are answered in turn.
        const current = await trx.selectFrom('projects').select('listener_id').where('id', '=', owner.id).forUpdate().executeTakeFirst();
        if (!current) return { t: 'not_found' } as const;
        const taken = current.listener_id !== null && current.listener_id !== listener;
        // Only `start` takes over. One that went quiet (a computer asleep) is still the newest until another starts.
        if (taken && (!start || stop)) return { t: 'replaced', kind } as const;

        // A note removed meanwhile is no error: its chat has it already.
        if (received.length > 0) {
          const sent = await trx
            .selectFrom('review_marks')
            .select(['number', 'sent_at'])
            .where('project_id', '=', owner.id)
            .where('number', 'in', received.map(({ id }) => numberOf(id)))
            .where('received_at', 'is', null)
            .orderBy('number')
            .forUpdate()
            .execute();
          const same = sent.filter((row) => received.some(({ id, sentAt }) => numberOf(id) === row.number && row.sent_at?.getTime() === Date.parse(sentAt)));
          if (same.length > 0) await trx.updateTable('review_marks').set({ received_at: now }).where('project_id', '=', owner.id).where('number', 'in', same.map((row) => row.number)).execute();
        }
        if (stop) {
          if (current.listener_id !== null) await trx.updateTable('projects').set({ listener_id: null, listener_seen_at: null }).where('id', '=', owner.id).execute();
          return { t: 'ok', kind, marks: [] } as const;
        }
        await trx.updateTable('projects').set({ listener_id: listener, listener_seen_at: now }).where('id', '=', owner.id).execute();
        return { t: 'ok', kind, marks: await waitingFor(trx, owner.id, listener) } as const;
      });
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
      return db.transaction().execute(async (trx) => {
        // Held while it is decided: a listener may be acknowledging this very note.
        const current = await trx.selectFrom('review_marks').selectAll().where('project_id', '=', owner.id).where('number', '=', numberOf(id)).forUpdate().executeTakeFirst();
        if (!current) return { t: 'not_found' } as const;

        const note = patch.note === undefined ? current.note : patch.note.trim();
        if (!note) return { t: 'invalid', message: 'A mark needs a note.' } as const;
        const start = patch.start === undefined ? current.start_seconds : round(patch.start);
        const end = patch.end === undefined ? current.end_seconds : round(patch.end);
        if (!(end > start)) return { t: 'invalid', message: '"end" must be after "start".' } as const;
        const kind = patch.kind ?? current.kind;
        const shots = patch.shots === undefined ? current.shots : [...new Set(patch.shots)];

        // What the note asks for. The agent works from what it received, so that cannot change under it.
        const asksOther = note !== current.note || start !== current.start_seconds || end !== current.end_seconds || kind !== current.kind || JSON.stringify(shots) !== JSON.stringify(current.shots);
        if (asksOther && current.received_at !== null && current.status !== 'done') return { t: 'received' } as const;

        const row = await trx
          .updateTable('review_marks')
          .set({
            note,
            start_seconds: start,
            end_seconds: end,
            kind,
            shots: JSON.stringify(shots),
            ...(patch.reply === undefined ? {} : { reply: patch.reply.trim() }),
            ...(patch.status === undefined ? {} : { status: patch.status }),
            // Changed on its way to the agent: an acknowledgement of the old version no longer covers it.
            ...(asksOther && current.sent_at !== null && current.received_at === null ? { sent_at: nextSentAt } : {}),
            // Open again is only saved again: the user sends it when they want it done.
            ...(patch.status === 'open' ? { sent_at: null, received_at: null } : {}),
            updated_at: new Date(),
          })
          .where('project_id', '=', owner.id)
          .where('number', '=', current.number)
          .returningAll()
          .executeTakeFirstOrThrow();
        return { t: 'ok', mark: toMark(row) } as const;
      });
    },

    async remove(userId, project, id) {
      const owner = await projectOf(userId, project);
      if (!owner) return false;
      const result = await db.deleteFrom('review_marks').where('project_id', '=', owner.id).where('number', '=', numberOf(id)).executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
