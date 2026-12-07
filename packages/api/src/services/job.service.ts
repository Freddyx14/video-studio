import type { Job, JobKind, Project } from '@contentskills/api-schema';
import { iso, isUniqueViolation, json, type Db, type JobsTable } from '@contentskills/db';
import { RENDER_QUEUE, type JobQueue } from '@contentskills/queue';
import type { Selectable } from 'kysely';
import { isPublicUrl } from '@contentskills/shared';
import type { FileService } from './file.service';
import type { ProjectService } from './project.service';

export type StartJobResult =
  | { t: 'ok'; job: Job }
  | { t: 'project_not_found' }
  | { t: 'not_valid'; problems: string[] }
  | { t: 'approval_required' }
  | { t: 'busy' }
  | { t: 'missing_input'; message: string }
  | { t: 'queue_unavailable' };

export interface JobService {
  start(userId: string, project: string, input: JobInput): Promise<StartJobResult>;
  list(userId: string, project: string): Promise<Job[] | null>;
  get(userId: string, id: string): Promise<Job | null>;
}

export interface JobInput {
  kind: JobKind;
  raw?: string;
  list?: boolean;
  gap?: number;
  padEnd?: number;
  padIn?: number;
  padOut?: number;
  tight?: number;
  lufs?: number;
  relevel?: boolean;
  uncut?: boolean;
  video?: string;
  shots?: string[];
  accept?: string[];
  noCache?: boolean;
  from?: number;
  to?: number;
  fps?: number;
  noCheck?: boolean;
  noSound?: boolean;
  replaceWords?: boolean;
  example?: 'faceless-ai-voice' | 'talking-head';
  cols?: number;
  density?: number;
  styleName?: string;
  partial?: boolean;
  all?: boolean;
  theme?: string;
  script?: string[];
  listElevenLabs?: boolean;
  preview?: boolean;
  drop?: string;
  keep?: string;
  sounds?: string;
  scale?: 0.5 | 1;
  qaWarn?: boolean;
  width?: number;
  wait?: number;
  maxHeight?: number;
  file?: string;
  mode?: 'scenes' | 'strip' | 'moments' | 'run';
  seconds?: number[];
  section?: string;
  label?: string;
  marks?: string[];
  change?: string;
  cuts?: { start: number; end: number }[];
  recording?: string;
  template?: string;
  spec?: Record<string, unknown>;
  url?: string;
  source?: string;
  quotes?: string[];
  selector?: string;
  reel?: string;
}

/** A spec may only name files inside the project: no absolute paths, no climbing out. */
function unsafePath(value: unknown): string | null {
  if (typeof value === 'string') return value.startsWith('/') || value.startsWith('~') || value.split(/[\\/]/).includes('..') || /^[a-z]+:/i.test(value) ? value : null;
  if (Array.isArray(value)) return value.map(unsafePath).find(Boolean) ?? null;
  if (value && typeof value === 'object') return Object.values(value).map(unsafePath).find(Boolean) ?? null;
  return null;
}

type Row = Selectable<JobsTable> & { project_name: string };

/** How many jobs one video may have running and waiting together. */
const MAX_WAITING = 6;
/** Jobs that only draw pictures to look at; they change nothing a video is made from. */
const DRAWINGS = new Set<string>(['frames', 'stills', 'sketch']);

export function makeJobService(deps: {
  db: Db;
  queue: JobQueue;
  projects: ProjectService;
  files: FileService;
  templates: Set<string>;
  /** The classic built-in themes (not the reel looks), which a theme trial can write a storyboard in. */
  themes?: Set<string>;
  /** Whether a web address is safe for a worker to open. Replaced in tests, which have no network. */
  isPublicUrl?: (url: string) => Promise<boolean>;
  /** The voice the user usually narrates with, and whether they have stored a key for the paid one. */
  voiceOf?: (userId: string) => Promise<string | undefined>;
  hasElevenLabsKey?: (userId: string) => Promise<boolean>;
}): JobService {
  const { db, queue, projects, files } = deps;

  /**
   * Fails jobs nobody is working on any more: a running one whose worker has not
   * said it is alive for two minutes, a queued one nothing picked up in a day.
   * Without this a job whose worker died would block its project for good.
   */
  const reap = async () => {
    const now = Date.now();
    await db
      .updateTable('jobs')
      .set({ status: 'failed', finished_at: new Date(), step: null, error: 'The renderer stopped before the job finished. Start it again.' })
      .where((eb) =>
        eb.or([
          eb.and([eb('status', '=', 'running'), eb(eb.fn.coalesce('heartbeat_at', 'started_at'), '<', new Date(now - 120_000))]),
          eb.and([eb('status', '=', 'queued'), eb('created_at', '<', new Date(now - 24 * 3600_000))]),
        ]),
      )
      .execute();
  };

  const missing = (message: string): StartJobResult => ({ t: 'missing_input', message });
  const uploaded = async (userId: string, project: string, path: string) =>
    (await files.list(userId, project, path))?.some((file) => file.path === path && file.status === 'ready') ?? false;

  /** The paid voice is billed to the user's own key; say so before a job starts, not after. */
  async function paidVoiceRefusal(userId: string, project: Project): Promise<StartJobResult | null> {
    const provider = (project.storyboard.voice as { provider?: string } | undefined)?.provider ?? (await deps.voiceOf?.(userId));
    if (provider !== 'elevenlabs' || (await deps.hasElevenLabsKey?.(userId))) return null;
    return missing('This video uses the ElevenLabs voice, which needs the user’s own ElevenLabs key. Ask them to add it under "Connect and settings" in the web app, or use the built-in voice ("voice": {"provider": "kokoro"}).');
  }

  /** What each kind needs before it may run, as the local pipeline enforced. Null: go ahead. */
  async function preconditions(userId: string, name: string, project: Project, input: JobInput): Promise<StartJobResult | null> {
    const valid = (): StartJobResult | null => (project.check.problems.length > 0 ? { t: 'not_valid', problems: project.check.problems } : null);
    const finishedFootage = (what: string): StartJobResult | null => {
      if (project.kind !== 'footage') return missing(`${what} works on a talking-head video.`);
      if (!project.madeAt) return missing(`${what} changes a finished video. Make the video first.`);
      return null;
    };
    switch (input.kind) {
      case 'stills':
      case 'sketch':
        return valid();
      case 'preview':
        if (!input.section) return missing('A preview needs "section": a section id, or a range in seconds such as "18.2-20.4".');
        {
          // A quick look at one part, not a way to make the whole video without the user's approval.
          const range = /^([0-9.]+)-([0-9.]+)$/.exec(input.section);
          if (range && Number(range[2]) - Number(range[1]) > 20) return missing('A preview covers one section, or a range of up to 20 seconds.');
        }
        return valid();
      case 'frames':
        if (project.kind !== 'footage') return missing('Frames are for a talking-head video. For a video from a script, use "stills".');
        if ((input.mode ?? 'scenes') === 'moments' && !input.seconds?.length) return missing('Frames of chosen moments need "seconds": the times to look at.');
        if (input.mode === 'run' && !(input.from !== undefined && input.to !== undefined && input.to > input.from && input.to - input.from <= 20)) return missing('A run of frames needs "from" and "to" in seconds, at most 20 seconds apart.');
        return valid();
      case 'make': {
        // The final video is only made from a storyboard the user approved.
        const refused = valid() ?? (project.approval.approved ? null : ({ t: 'approval_required' } as const));
        if (refused || project.kind !== 'shots') return refused;
        // The paid voice is billed to the user's own key; say so now, not after the render has started.
        return paidVoiceRefusal(userId, project);
      }
      case 'cut':
        if (input.relevel) return (await uploaded(userId, name, 'edit/clean.mp4')) ? null : missing('There is no cut take to re-level yet. Run a "cut" job on the uploaded take first.');
        if (!input.raw) return missing('A cut needs "raw": the uploaded take to clean, for example "raw/take.mp4".');
        return (await uploaded(userId, name, input.raw)) ? null : missing(`There is no uploaded file at ${input.raw}. Upload the take first.`);
      case 'footage':
        if (input.uncut) {
          if (!input.video) return missing('Footage from a clip that is already edited needs "video": the uploaded clip, for example "raw/edited.mp4".');
          return (await uploaded(userId, name, input.video)) ? null : missing(`There is no uploaded file at ${input.video}. Upload the clip first.`);
        }
        return (await uploaded(userId, name, 'edit/clean.mp4')) ? null : missing('There is no cut take yet. Run a "cut" job on the uploaded take first.');
      case 'patch':
        if (!input.section) return missing('A patch needs "section": a section id, or a range in seconds such as "18.2-20.4".');
        return finishedFootage('A patch') ?? valid();
      case 'undo':
        return finishedFootage('Undo');
      case 'trim': {
        if (!input.cuts?.length) return missing('A trim needs "cuts": the stretches to remove, each with "start" and "end" in seconds.');
        if (input.cuts.some((cut) => !(cut.end > cut.start))) return missing('Each cut needs an "end" after its "start".');
        return finishedFootage('A trim');
      }
      case 'voice':
        if (input.listElevenLabs) return (await deps.hasElevenLabsKey?.(userId)) ? null : missing('Listing ElevenLabs voices needs the user’s own ElevenLabs key. Ask them to add it under "Connect and settings" in the web app.');
        if (project.kind !== 'shots') return missing('A talking-head video brings its own voice.');
        // Without a recording it narrates in the user's usual voice, so the preview has sound before the make.
        if (!input.recording) return valid() ?? (await paidVoiceRefusal(userId, project));
        return (await uploaded(userId, name, input.recording)) ? valid() : missing(`There is no uploaded file at ${input.recording}. Upload the recording first.`);
      case 'template': {
        if (!input.template || !deps.templates.has(input.template)) return missing(`"template" must be one of: ${[...deps.templates].join(', ')}.`);
        if (!input.spec) return missing('A template needs "spec". List the templates to see what each takes.');
        const bad = unsafePath(input.spec);
        if (bad) return missing(`The spec names a file outside the project: "${bad}". Upload files to the project and refer to them as "assets/<file>".`);
        if (JSON.stringify(input.spec).length > 100_000) return missing('The spec is too large.');
        return null;
      }
      case 'clip':
        if (!input.url) return missing('A clip needs "url": the public page to capture.');
        // A worker opens the page, so it must be a public site: never this service's own network.
        return (await (deps.isPublicUrl ?? isPublicUrl)(input.url)) ? null : missing('That address cannot be captured. Give the public web address of an article or post.');
      case 'carousel':
        return missing('A carousel is rendered from the brand workspace, not from a video project: use contentskills_render_carousel.');
      case 'combine':
        if (project.kind !== 'shots') return missing('Combine is a step of a video made from a script. For a talking-head video, start a "make".');
        return valid() ?? (project.approval.approved ? null : ({ t: 'approval_required' } as const));
      case 'trial':
        if (!input.theme) return missing('A theme trial needs "theme": the theme to try.');
        // The open-source command writes into projects/trial-<theme>: the project is that one.
        if (name !== `trial-${input.theme}`) return missing(`A trial of "${input.theme}" is made in a project named "trial-${input.theme}". Create that project (an empty storyboard is fine) and start the job on it.`);
        // The open-source command skips reel looks (they have their own workflow) and says nothing was written.
        return deps.themes?.has(input.theme) === false ? missing(`A trial is for the classic themes (${[...(deps.themes ?? [])].join(', ')}); "${input.theme}" is not one of them.`) : null;
      case 'example':
        if (!input.example) return missing('Say which example: "faceless-ai-voice" (a video from a script) or "talking-head" (an edit of a clip of someone talking).');
        // It writes a whole storyboard: only into a project that has none, so nothing of the user's is replaced.
        return Object.keys(project.storyboard).length === 0 ? null : missing('An example fills a new, empty project. Create one (for example "example") and start the job on it.');
      case 'transcribe':
        if (!input.file) return missing('A transcript needs "file": the uploaded recording, for example "raw/take.mp4" or "footage.mp4".');
        return (await uploaded(userId, name, input.file)) ? null : missing(`There is no file at ${input.file} in this project.`);
      case 'qa':
        if (!input.preview && !project.madeAt) return missing('The quality check looks at the finished video, and there is none yet. Make the video first, or pass "preview": true to check the storyboard’s placement, captions and text.');
        return valid();
      case 'lean':
        // A draft for looking at, not the video: like stills, it needs a valid storyboard but no approval.
        if (project.kind !== 'footage') return missing('A lean draft is for talking-head videos. Start a "make" for this one.');
        return valid();
      case 'pace':
        if (!input.file) return missing('A pace job needs "file": the video to measure, for example "out/cut.mp4".');
        return (await uploaded(userId, name, input.file)) ? null : missing(`There is no file at ${input.file} in this project.`);
      case 'style':
        if (input.url && !input.reel) {
          // The worker fetches the reel: a public page only, never this service's own network.
          return (await (deps.isPublicUrl ?? isPublicUrl)(input.url)) ? null : missing('That address cannot be fetched. Give the public link of the reel, or upload the file and pass "reel".');
        }
        if (!input.reel) return missing('A style job needs "reel" (the uploaded reel to measure, for example "assets/reel.mp4") or "url" (its public link).');
        return (await uploaded(userId, name, input.reel)) ? null : missing(`There is no uploaded file at ${input.reel}. Upload the reel first.`);
    }
  }

  const toJob = async (row: Row): Promise<Job> => {
    const made = Array.isArray(row.result?.files) ? (row.result.files as unknown[]).filter((path): path is string => typeof path === 'string') : [];
    return {
      id: row.id,
      project: row.project_name,
      kind: row.kind,
      status: row.status,
      revision: row.revision,
      section: typeof (row.input as { section?: unknown }).section === 'string' ? ((row.input as { section: string }).section) : null,
      step: row.step,
      log: row.log,
      error: row.error,
      // A failed job keeps what it made: a video that failed its quality check is still there to look at.
      outputs: row.status === 'succeeded' || row.status === 'failed' ? await files.byPaths(row.project_id ?? '', made) : [],
      createdAt: iso(row.created_at),
      startedAt: row.started_at ? iso(row.started_at) : null,
      finishedAt: row.finished_at ? iso(row.finished_at) : null,
    };
  };

  const select = () =>
    db.selectFrom('jobs').innerJoin('projects', 'projects.id', 'jobs.project_id').selectAll('jobs').select('projects.name as project_name');

  return {
    async start(userId, projectName, input) {
      const found = await projects.get(userId, projectName);
      if (found.t !== 'ok') return { t: 'project_not_found' };
      const { project } = found;

      await reap();
      const refused = await preconditions(userId, projectName, project, input);
      if (refused) return refused;

      const projectId = await projects.idOf(userId, projectName);
      if (!projectId) return { t: 'project_not_found' };

      // One job at a time per video. A change to one section may wait in line behind what is running, so several
      // sections can be asked for at once; anything else is refused while the video is busy.
      const waiting = await db.selectFrom('jobs').select(['kind', 'status']).where('project_id', '=', projectId).where('status', 'in', ['queued', 'running']).execute();
      // The video itself may also wait in line, behind pictures that are only being drawn for the storyboard page:
      // the person who has seen enough does not have to wait for a drawing before asking for the video.
      const behindDrawings = input.kind === 'make' && waiting.every((job) => DRAWINGS.has(job.kind));
      if (waiting.length > 0 && ((input.kind !== 'patch' && !behindDrawings) || waiting.length >= MAX_WAITING)) return { t: 'busy' };

      const { kind: _kind, ...jobInput } = input;
      let row: Selectable<JobsTable>;
      try {
        row = await db
          .insertInto('jobs')
          .values({ owner_id: userId, project_id: projectId, kind: input.kind, revision: project.revision, input: json(jobInput) })
          .returningAll()
          .executeTakeFirstOrThrow();
      } catch (error) {
        // The database allows one queued or running job per project.
        if (isUniqueViolation(error)) return { t: 'busy' };
        throw error;
      }

      try {
        await queue.enqueue(RENDER_QUEUE, { jobId: row.id });
      } catch {
        // Nothing will ever pick it up, so do not leave it looking queued.
        await db.updateTable('jobs').set({ status: 'failed', error: 'The job could not be queued.', finished_at: new Date() }).where('id', '=', row.id).execute();
        return { t: 'queue_unavailable' };
      }
      return { t: 'ok', job: await toJob({ ...row, project_name: projectName }) };
    },

    async list(userId, projectName) {
      await reap();
      const projectId = await projects.idOf(userId, projectName);
      if (!projectId) return null;
      const rows = await select().where('jobs.project_id', '=', projectId).orderBy('jobs.created_at', 'desc').limit(30).execute();
      return Promise.all(rows.map(toJob));
    },

    async get(userId, id) {
      await reap();
      const row = await select().where('jobs.id', '=', id).where('jobs.owner_id', '=', userId).executeTakeFirst();
      return row ? toJob(row) : null;
    },
  };
}
