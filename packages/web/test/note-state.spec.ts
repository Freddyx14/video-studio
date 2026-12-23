import type { Job, Mark } from '@contentskills/api-schema';
import { describe, expect, it } from 'vitest';
import { canResend, countStates, isQuiet, noteStates, QUIET_MS } from '../src/app/(app)/projects/[name]/note-state';

const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 12, minute)).toISOString();
const mark = (over: Partial<Mark> = {}): Mark => ({
  id: 'm1', ref: '', section: 'hook', start: 0, end: 2, kind: 'change', status: 'in-progress', note: 'x', reply: '', stage: 'video', shots: [],
  sentAt: null, receivedAt: null, createdAt: at(0), updatedAt: at(0), ...over,
});
const job = (over: Partial<Job> = {}): Job => ({
  id: 'j', project: 'p', kind: 'patch', status: 'running', revision: 1, section: 'hook', step: null, log: null, error: null, outputs: [],
  createdAt: at(10), startedAt: null, finishedAt: null, ...over,
});
const state = (one: Mark, jobs: Job[] = [], behind = false) => noteStates([one], jobs, behind).get('m1');

describe('noteStates', () => {
  it('follows a note from saved to ready', () => {
    expect(state(mark({ status: 'open' }))).toBe('todo');
    expect(state(mark({ sentAt: at(5) }))).toBe('sent');
    expect(state(mark({ sentAt: at(5), receivedAt: at(6) }))).toBe('received');
    expect(state(mark({ sentAt: at(5), receivedAt: at(6) }), [job()])).toBe('editing');
    expect(state(mark({ sentAt: at(5), receivedAt: at(6), status: 'done' }))).toBe('ready');
    expect(state(mark({ status: 'done' }), [], true)).toBe('saved');
  });

  it('offers a note that was only copied, never sent, as pending', () => {
    expect(state(mark(), [job()])).toBe('todo');
  });

  it('does not take work from before the note was sent, or on another scene, for work on it', () => {
    const received = mark({ sentAt: at(20), receivedAt: at(21) });
    expect(state(received, [job({ status: 'failed', createdAt: at(10) })])).toBe('received');
    expect(state(received, [job({ section: 'demo', createdAt: at(25) })])).toBe('received');
  });

  it('goes by the newest work: failed, then editing again when the agent retries', () => {
    const received = mark({ sentAt: at(5), receivedAt: at(6) });
    const failed = job({ status: 'failed' });
    expect(state(received, [failed])).toBe('failed');
    expect(state(received, [job({ createdAt: at(12) }), failed])).toBe('editing');
  });

  it('keeps a note nobody received as sent, whatever is being made', () => {
    const sent = mark({ sentAt: at(5) });
    expect(state(sent, [job()])).toBe('sent');
    expect(state(sent, [job({ kind: 'make', section: null, status: 'failed' })])).toBe('sent');
    expect(state(mark({ sentAt: at(5), stage: 'storyboard' }), [job({ kind: 'stills', section: null })])).toBe('sent');
  });

  it('takes a reply written since the sending as the agent having it, and not one from an earlier round', () => {
    expect(state(mark({ sentAt: at(5), updatedAt: at(7), reply: 'En eso' }))).toBe('editing');
    expect(state(mark({ sentAt: at(5), updatedAt: at(3), reply: 'Hecho' }))).toBe('sent');
    // Changing its text sends it anew: both times are the same moment, a few milliseconds apart.
    expect(state(mark({ sentAt: at(5), updatedAt: at(5).replace('.000Z', '.020Z'), reply: 'Hecho' }))).toBe('sent');
  });

  it('counts redrawn pictures as work on a storyboard note, not on a video note', () => {
    const drawn = job({ kind: 'stills', section: null, status: 'succeeded' });
    const received = { sentAt: at(5), receivedAt: at(6) };
    expect(state(mark({ ...received, stage: 'storyboard' }), [drawn])).toBe('editing');
    expect(state(mark(received), [drawn])).toBe('received');
  });
});

describe('sending again', () => {
  const received = mark({ sentAt: at(5), receivedAt: at(6) });
  const later = Date.parse(at(6)) + QUIET_MS + 1000;
  it('is offered once a received note has not moved for a while, and not while a job runs', () => {
    expect(isQuiet([received], [], Date.parse(at(8)))).toBe(false);
    expect(isQuiet([received], [], later)).toBe(true);
    expect(isQuiet([received], [job({ createdAt: at(0) })], later)).toBe(false);
  });
  it('is not put off by the user adding or changing notes', () => {
    const now = new Date(later).toISOString();
    expect(isQuiet([received, mark({ id: 'm2', status: 'open', createdAt: now, updatedAt: now })], [], later)).toBe(true);
  });
  it('is offered at once for a failed note, and never for one still waiting', () => {
    expect(canResend('failed', false)).toBe(true);
    expect(canResend('received', false)).toBe(false);
    expect(canResend('received', true)).toBe(true);
    expect(canResend('sent', true)).toBe(false);
  });
});

it('counts states in words', () => {
  expect(countStates(['sent', 'sent', 'todo'])).toBe('2 enviadas · 1 pendiente');
});
