import { Queue, Worker, type ConnectionOptions, type Processor } from 'bullmq';

/**
 * Queue names. Each has its own worker package, so heavy render machines and
 * light ones can be scaled apart. The names are shared with the Python worker.
 */
export const RENDER_QUEUE = 'render';

/** The queue only carries the id; the `jobs` table holds everything else. */
export interface JobMessage {
  jobId: string;
}

/** How the API hands work to the workers. */
export interface JobQueue {
  enqueue(queue: string, message: JobMessage): Promise<void>;
  close(): Promise<void>;
}

/** How to reach a Redis, beyond its address. The caller reads these from its settings; this package reads none. */
export interface RedisOptions {
  /**
   * False only for a Redis whose TLS certificate is self-signed (Heroku Key-Value Store): the connection stays
   * encrypted, but the server's certificate is not verified. Anything else verifies it. No effect on a `redis:` address.
   */
  rejectUnauthorized?: boolean;
}

export function connectionFrom(redisUrl: string, options: RedisOptions = {}): ConnectionOptions {
  const url = new URL(redisUrl);
  const tls = url.protocol !== 'rediss:' ? undefined : options.rejectUnauthorized === false ? { rejectUnauthorized: false } : {};
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    username: url.username || undefined,
    password: url.password ? decodeURIComponent(url.password) : undefined,
    db: url.pathname.length > 1 ? Number(url.pathname.slice(1)) : undefined,
    tls,
    // BullMQ blocks on Redis while it waits for work, so commands must not time out.
    maxRetriesPerRequest: null,
  };
}

export function createJobQueue(redisUrl: string, options: RedisOptions = {}): JobQueue {
  const connection = connectionFrom(redisUrl, options);
  const queues = new Map<string, Queue<JobMessage>>();
  const queueFor = (name: string) => {
    let queue = queues.get(name);
    if (!queue) queues.set(name, (queue = new Queue<JobMessage>(name, { connection })));
    return queue;
  };
  return {
    async enqueue(name, message) {
      // The database row is the record, so finished queue entries are not kept.
      // Not retried: a render that failed halfway is reported, not silently run again.
      await queueFor(name).add(name, message, { jobId: message.jobId, attempts: 1, removeOnComplete: true, removeOnFail: true });
    },
    async close() {
      await Promise.all([...queues.values()].map((queue) => queue.close()));
    },
  };
}

/**
 * A queue inside one process, for running the whole service on one machine: each message is handed to `run`,
 * one at a time, in the order it came. Nothing survives a restart; the `jobs` table is the record, and a job
 * left queued is picked up by the next one of its project or reported by the API as stopped.
 */
export function createLocalQueue(run: (message: JobMessage) => Promise<void>, onError: (error: unknown) => void = () => {}): JobQueue {
  let chain: Promise<void> = Promise.resolve();
  return {
    async enqueue(_queue, message) {
      chain = chain.then(() => run(message)).catch(onError);
    },
    async close() {
      await chain;
    },
  };
}

/**
 * The same, with several lines side by side: `laneOf` says which line a message joins, and each line runs its own
 * messages one at a time while the others carry on. A short job then never waits behind a long one of another line.
 */
export function createLocalLanes<Lane extends string>(
  lanes: Record<Lane, (message: JobMessage) => Promise<void>>,
  laneOf: (message: JobMessage) => Promise<Lane>,
  onError: (error: unknown) => void = () => {},
): JobQueue {
  const chains = new Map<Lane, Promise<void>>();
  return {
    async enqueue(_queue, message) {
      let lane: Lane;
      try {
        lane = await laneOf(message);
      } catch (error) {
        return onError(error);
      }
      chains.set(lane, (chains.get(lane) ?? Promise.resolve()).then(() => lanes[lane](message)).catch(onError));
    },
    async close() {
      await Promise.all(chains.values());
    },
  };
}

/** A queue for tests: remembers what was enqueued and lets the test run it. */
export function createMemoryQueue(): JobQueue & { messages: { queue: string; message: JobMessage }[] } {
  const messages: { queue: string; message: JobMessage }[] = [];
  return {
    messages,
    async enqueue(queue, message) {
      messages.push({ queue, message });
    },
    async close() {},
  };
}

export function createJobWorker(
  redisUrl: string,
  queue: string,
  processor: Processor<JobMessage>,
  options: { concurrency?: number; lockDurationMs?: number } & RedisOptions = {},
): Worker<JobMessage> {
  return new Worker<JobMessage>(queue, processor, {
    connection: connectionFrom(redisUrl, { rejectUnauthorized: options.rejectUnauthorized }),
    concurrency: options.concurrency ?? 1,
    // A render keeps the event loop free (it runs in child processes), but be generous.
    lockDuration: options.lockDurationMs ?? 120_000,
  });
}
