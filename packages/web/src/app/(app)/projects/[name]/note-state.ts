import type { Job, Mark } from '@contentskills/api-schema';

/**
 * Where a note is, as the user follows it: only saved, sent, in the agent's chat, being worked on, and back.
 * `saved`: done in the storyboard, but the video on screen is older. `failed`: the last thing made for it stopped.
 */
export type NoteState = 'todo' | 'sent' | 'received' | 'editing' | 'saved' | 'ready' | 'failed';

/** Without any sign of work for this long, a note the agent received is offered to be sent again. */
export const QUIET_MS = 5 * 60_000;

const running = (job: Job) => job.status === 'queued' || job.status === 'running';
// What an agent makes after changing a storyboard that has no video yet.
const DRAWS = new Set<Job['kind']>(['stills', 'frames', 'sketch', 'voice']);

/** Whether a job is work on this note: its scene or the whole video made again, or the storyboard's pictures for a note on it. */
const worksOn = (mark: Mark, job: Job) =>
  job.kind === 'make' || ((job.kind === 'patch' || job.kind === 'preview') && (!mark.section || job.section === mark.section)) || (mark.stage === 'storyboard' && DRAWS.has(job.kind));

/**
 * Whether the agent has replied to a note since it was sent. A note opened again keeps its old reply, and changing the text
 * of a sent note sends it anew at that same moment, so only an update clearly later than the sending counts.
 */
const answered = (mark: Mark) => mark.reply !== '' && mark.sentAt !== null && Date.parse(mark.updatedAt) - Date.parse(mark.sentAt) > 1000;

/**
 * Every note's state. `jobs` are newest first. `videoBehind`: the storyboard has changed since the video was made.
 *
 * A note in progress that was never sent comes from when notes were copied by hand: nobody has it, so it is still to do.
 * A note sent and not received waits, whatever is being made: the user can start a job too. Only the agent's own reply says
 * it has it all the same (it read the list itself).
 */
export function noteStates(marks: readonly Mark[], jobs: readonly Job[], videoBehind = false): Map<string, NoteState> {
  const stateOf = (mark: Mark): NoteState => {
    if (mark.status === 'done') return mark.stage === 'video' && videoBehind ? 'saved' : 'ready';
    const since = mark.receivedAt ?? mark.sentAt;
    if (mark.status === 'open' || since === null) return 'todo';
    if (mark.receivedAt === null && !answered(mark)) return 'sent';
    const last = jobs.find((job) => worksOn(mark, job) && Date.parse(job.createdAt) >= Date.parse(since));
    // A quick look that failed changes nothing: the agent goes on.
    if (last) return last.status === 'failed' && last.kind !== 'preview' ? 'failed' : 'editing';
    return mark.receivedAt === null ? 'editing' : 'received';
  };
  return new Map(marks.map((mark) => [mark.id, stateOf(mark)]));
}

/** Whether the agent has gone quiet: no job running, and no note received, answered or done, and no job, for a while. What the user does (adding a note) does not count. */
export function isQuiet(marks: readonly Mark[], jobs: readonly Job[], now: number): boolean {
  if (jobs.some(running)) return false;
  const signs = [...marks.map((mark) => (mark.status === 'done' || answered(mark) ? mark.updatedAt : mark.receivedAt)), ...jobs.map((job) => job.finishedAt ?? job.createdAt)];
  return now - Math.max(0, ...signs.map((sign) => (sign ? Date.parse(sign) : 0))) > QUIET_MS;
}

/** Whether to offer sending it again: its work failed, or the agent has it and nothing has moved. */
export const canResend = (state: NoteState, quiet: boolean) => state === 'failed' || (quiet && (state === 'received' || state === 'editing'));

const COUNTED: [NoteState, string, string][] = [
  ['failed', 'falló', 'fallaron'],
  ['editing', 'editando', 'editando'],
  ['received', 'recibida', 'recibidas'],
  ['sent', 'enviada', 'enviadas'],
  ['todo', 'pendiente', 'pendientes'],
  ['saved', 'aún no está en el video', 'aún no están en el video'],
  ['ready', 'lista para revisar', 'listas para revisar'],
];

/** How many notes are where, in a line: "2 enviadas · 1 pendiente". */
export const countStates = (states: readonly NoteState[]) =>
  COUNTED.map(([state, one, many]) => [states.filter((entry) => entry === state).length, one, many] as const)
    .filter(([count]) => count > 0)
    .map(([count, one, many]) => `${count} ${count === 1 ? one : many}`)
    .join(' · ');
