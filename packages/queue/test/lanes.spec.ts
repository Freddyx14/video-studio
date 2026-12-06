import { describe, expect, it } from 'vitest';
import { createLocalLanes, type JobMessage } from '../src/index';

/** A job that runs until the test lets it finish. */
const held = () => {
  let release = () => {};
  const done = new Promise<void>((resolve) => (release = resolve));
  return { done, release };
};
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

describe('a queue with a line for long jobs and a line for short ones', () => {
  it('runs a short job while a long one is still going, and keeps each line one at a time', async () => {
    const long = held();
    const events: string[] = [];
    const run = (lane: string) => async (message: JobMessage) => {
      events.push(`start ${message.jobId}`);
      if (lane === 'long') await long.done;
      events.push(`end ${message.jobId}`);
    };
    const queue = createLocalLanes({ long: run('long'), quick: run('quick') }, async (message) => (message.jobId.startsWith('make') ? 'long' : 'quick'));

    await queue.enqueue('render', { jobId: 'make-1' });
    await queue.enqueue('render', { jobId: 'make-2' });
    await queue.enqueue('render', { jobId: 'stills-1' });
    await queue.enqueue('render', { jobId: 'stills-2' });
    await settle();

    // Both short jobs are done; the first long one is still running and the second has not started.
    expect(events).toEqual(['start make-1', 'start stills-1', 'end stills-1', 'start stills-2', 'end stills-2']);

    long.release();
    await queue.close();
    expect(events.slice(5)).toEqual(['end make-1', 'start make-2', 'end make-2']);
  });

  it('carries on after a job that throws, and after a message whose line cannot be told', async () => {
    const errors: unknown[] = [];
    const ran: string[] = [];
    const queue = createLocalLanes(
      {
        only: async (message) => {
          if (message.jobId === 'bad') throw new Error('broke');
          ran.push(message.jobId);
        },
      },
      async (message) => {
        if (message.jobId === 'lost') throw new Error('no such job');
        return 'only';
      },
      (error) => errors.push(error),
    );

    await queue.enqueue('render', { jobId: 'bad' });
    await queue.enqueue('render', { jobId: 'lost' });
    await queue.enqueue('render', { jobId: 'good' });
    await queue.close();

    expect(ran).toEqual(['good']);
    expect(errors).toHaveLength(2);
  });
});
