import { json, type Db, type JobsTable } from '@contentskills/db';
import type { Selectable } from 'kysely';
import { openSecret } from '@contentskills/shared';
import type { ObjectStorage } from '@contentskills/storage';
import { existsSync } from 'node:fs';
import { copyFile, cp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { runCarouselJob } from './carousel';
import { commandsFor, STYLE_REFERENCE } from './commands';
import type { RunCommand } from './run-command';
import { badThemeName, changedStoryboard, planAfter, collectOutputs, disposeWorkspace, prepareWorkspace, sweep, syncReview, type Workspace } from './workspace';

export interface JobDeps {
  db: Db;
  storage: ObjectStorage;
  /** A set-up checkout of the open-source pipeline. */
  pipelineDir: string;
  /** Where frame caches are kept between jobs on this machine. */
  cacheDir: string;
  runCommand: RunCommand;
  /** Opens users' own sealed service keys. A key is handed to the pipeline only for its owner's job that uses it. */
  secretsKey?: string;
  /** The theme folders that belong to the pipeline; anything else found there is a leftover. */
  builtinThemes?: Set<string>;
  /** The pipeline's own music catalog, as it shipped. */
  musicCatalog?: string;
  /** Write a user's own Python effects and transitions into their theme. Only where each job is isolated, or on the user's own computer. */
  allowThemePython?: boolean;
  /** The longest one pipeline command may run. */
  commandTimeoutMs?: number;
  /**
   * Where the next waiting job of a project goes when this one finishes. Left out, this worker runs it itself. Where
   * jobs run in several lines (one computer, a line for long jobs and one for short ones), it joins the line it belongs to.
   */
  handOff?: (jobId: string) => Promise<void>;
  /** End each job's log with how long every step took (JOB_TIMINGS=true). Off unless asked for: it is for whoever is making the pipeline faster. */
  timings?: boolean;
  log: { info: (details: object, message: string) => void; error: (details: object, message: string) => void };
}

const LOG_TAIL = 8000;

/** One step of a job and when it began. */
export type Lap = { name: string; at: number };
const seconds = (ms: number) => `${(Math.max(0, ms) / 1000).toFixed(1)} s`.padStart(8);
/** The last lines of a job's log when timings are on: the wait in line, each step in order, and the whole. */
export function timingsReport(laps: Lap[], end: number, waitedMs: number): string {
  const rows = laps.map((lap, index) => `${seconds((laps[index + 1]?.at ?? end) - lap.at)}  ${lap.name}`);
  return ['', '— Timings', `${seconds(waitedMs)}  waited in line`, ...rows, `${seconds(end - (laps[0]?.at ?? end))}  in all`, ''].join('\n');
}
/** The pipeline's own log lines carry paths on this machine; show them relative to the project. */
const tidy = (text: string, pipelineDir: string, project: string) =>
  text.split(`${pipelineDir}/projects/${project}/`).join('').split(`${pipelineDir}/`).join('');

/**
 * Runs one job from the `jobs` table: brings the project down from storage,
 * runs the pipeline on it, sends back what it made and records how it ended.
 */
export async function runJob(deps: JobDeps, jobId: string): Promise<void> {
  const { db } = deps;
  // Claim it: a job is run once, even if the queue delivers it twice.
  // And one job at a time per project: a job that finds its project busy stays queued, and is run by the
  // worker that has the project when that one finishes (see the end of this function).
  let job;
  try {
    job = await db
      .updateTable('jobs')
      .set({ status: 'running', started_at: new Date(), heartbeat_at: new Date(), step: 'Getting the project ready' })
      .where('id', '=', jobId)
      .where('status', '=', 'queued')
      .where((eb) => eb.or([eb('project_id', 'is', null), eb.not(eb.exists(eb.selectFrom('jobs as other').select('other.id').whereRef('other.project_id', '=', 'jobs.project_id').where('other.status', '=', 'running')))]))
      .returningAll()
      .executeTakeFirst();
  } catch (error) {
    // Two workers reached for the same project at once: the database lets one through.
    if ((error as { code?: string }).code === '23505') return;
    throw error;
  }
  if (!job) return;
  try {
    await runClaimed(deps, job);
  } finally {
    // Whatever was asked of this project meanwhile (another section to change) runs next, oldest first.
    if (job.project_id) {
      const next = await db.selectFrom('jobs').select('id').where('project_id', '=', job.project_id).where('status', '=', 'queued').orderBy('created_at').limit(1).executeTakeFirst().catch(() => undefined);
      if (next) await (deps.handOff ? deps.handOff(next.id) : runJob(deps, next.id));
    }
  }
}

async function runClaimed(deps: JobDeps, job: Selectable<JobsTable>): Promise<void> {
  const { db } = deps;
  const jobId = job.id;

  const finish = (status: 'succeeded' | 'failed', fields: { error?: string | null; files?: string[]; log?: string }) =>
    db
      .updateTable('jobs')
      .set({ status, finished_at: new Date(), step: null, error: fields.error ?? null, result: json({ files: fields.files ?? [] }), ...(fields.log === undefined ? {} : { log: fields.log }) })
      .where('id', '=', jobId)
      .execute();

  // A carousel is drawn from the brand workspace: no project, no storyboard.
  if (job.kind === 'carousel') return runCarouselJob(deps, job, finish);
  if (!job.project_id) return void (await finish('failed', { error: 'This job has no project.' }));

  const row = await db.selectFrom('projects').selectAll().where('id', '=', job.project_id).executeTakeFirst();
  if (!row) return void (await finish('failed', { error: 'The project no longer exists.' }));

  // The job runs the storyboard the API checked when it was started (its revision),
  // not whatever has been saved since: a later edit must not ride in on an earlier check.
  const checked = await db.selectFrom('project_revisions').select(['storyboard', 'plan']).where('project_id', '=', row.id).where('revision', '=', job.revision).executeTakeFirst();
  if (!checked) return void (await finish('failed', { error: 'The storyboard this job was started on is no longer available. Start the job again.' }));
  // Theme names become folder names in the pipeline. A plain name or nothing.
  const strange = badThemeName(checked.storyboard);
  if (strange) return void (await finish('failed', { error: `"${strange.slice(0, 60)}" is not a theme name. Use a theme's id, such as "glass".` }));

  const project = {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    storyboard: checked.storyboard,
    plan: checked.plan ?? null,
    approved: row.approved_revision !== null && (row.approved_revision === job.revision || row.made_at !== null),
  };

  let workspace: Workspace | null = null;
  let output = '';
  let flushed = '';
  let step = 'Getting the project ready';
  const laps: Lap[] = [{ name: step, at: Date.now() }];
  const lap = (name: string) => {
    if (laps[laps.length - 1]?.name !== name) laps.push({ name, at: Date.now() });
  };
  const flush = async () => {
    const tail = tidy(output, deps.pipelineDir, project.name).slice(-LOG_TAIL);
    if (tail === flushed) return;
    flushed = tail;
    await db.updateTable('jobs').set({ log: tail, step }).where('id', '=', jobId).execute().catch(() => undefined);
  };
  let beats = 0;
  const ticker = setInterval(() => {
    void flush();
    // Every ten seconds: still alive. The API fails a running job that has gone quiet.
    if (++beats % 5 === 0) void db.updateTable('jobs').set({ heartbeat_at: new Date() }).where('id', '=', jobId).execute().catch(() => undefined);
  }, 2000);

  try {
    if (deps.builtinThemes) await sweep({ pipelineDir: deps.pipelineDir, builtinThemes: deps.builtinThemes, musicCatalog: deps.musicCatalog });
    const owner = await db.selectFrom('users').select(['settings', 'style']).where('id', '=', row.owner_id).executeTakeFirst();
    workspace = await prepareWorkspace(deps, project, {
      settings: owner?.settings ?? {},
      style: owner?.style ?? null,
      spec: job.kind === 'template' ? (job.input.spec as Record<string, unknown>) : undefined,
      // A theme trial's script is data: written to a file of its own, one line per shot, for the command to read.
      trialScript: job.kind === 'trial' && Array.isArray(job.input.script) ? (job.input.script as unknown[]).filter((line): line is string => typeof line === 'string').map((line) => line.replace(/[\r\n]+/g, ' ')) : undefined,
    });
    const env = { ...workspace.env };
    // With timings on, the pipeline's own scripts also say how long their parts took (pipeline/timing.mjs).
    if (deps.timings) env.CONTENTSKILLS_TIMINGS = '1';
    const voiceOf = (holder: unknown) => (holder as { voice?: { provider?: unknown } } | null)?.voice?.provider;
    if (deps.secretsKey && (voiceOf(project.storyboard) ?? voiceOf(owner?.settings)) === 'elevenlabs') {
      const stored = await db.selectFrom('user_secrets').select('sealed').where('user_id', '=', row.owner_id).where('name', '=', 'elevenlabs').executeTakeFirst();
      const key = stored && openSecret(stored.sealed, deps.secretsKey);
      if (key) env.ELEVENLABS_API_KEY = key;
    }
    // Making a video that already exists keeps the one there as the next cut-v<n>.mp4, so the user can go back to it
    // (the open-source "Make a new version" does this copy before it re-makes).
    if ((job.kind === 'make' || job.kind === 'combine') && row.made_at !== null && job.input.scale !== 0.5) {
      const current = join(workspace.dir, 'out/cut.mp4');
      if (existsSync(current)) {
        const taken = (await readdir(join(workspace.dir, 'out'))).flatMap((name) => /^cut-v(\d+)\.mp4$/.exec(name)?.[1] ?? []).map(Number);
        await copyFile(current, join(workspace.dir, 'out', `cut-v${Math.max(0, ...taken) + 1}.mp4`));
      }
    }
    // A worked example of the open-source repo: its folder becomes this project's, as copying examples/<id> into
    // projects/ does there. The storyboard's own references to its old folder are pointed at this one.
    if (job.kind === 'example' && job.input.example === 'faceless-ai-voice') {
      const source = join(deps.pipelineDir, 'examples', job.input.example);
      step = 'Copying the example';
      lap(step);
      await cp(source, workspace.dir, { recursive: true, filter: (file) => !/(^|[\\/])(thumbnails|out|\.cache|build-storyboard\.(mjs|py)|script\.md)$/.test(file.slice(source.length)) });
      const storyboardFile = join(workspace.dir, 'storyboard.json');
      await writeFile(storyboardFile, (await readFile(storyboardFile, 'utf8')).split(`projects/${job.input.example}/`).join(`projects/${project.name}/`));
      output += `Copied the "${job.input.example}" example into this project.\n`;
    }
    let exitCode = 0;
    for (const command of commandsFor(job.kind, { project: project.name, input: job.input, theme: typeof project.storyboard.theme === 'string' ? project.storyboard.theme : null })) {
      step = command.label;
      lap(step);
      await flush();
      exitCode = await deps.runCommand(command, {
        pipelineDir: deps.pipelineDir,
        env,
        timeoutMs: deps.commandTimeoutMs,
        onOutput: (chunk) => {
          output += chunk;
          // The pipeline announces each stage on a line of its own: "— Narrate".
          const stage = /(?:^|\n)— ([^\n]{1,80})\n[^—]*$/.exec(output.slice(-2000));
          if (stage) step = stage[1]!;
          lap(step);
        },
      });
      if (exitCode !== 0) break;
    }
    clearInterval(ticker);
    lap('Saving what was made');
    // The theme trial reports a theme it cannot write for as "skipped" and still exits cleanly: nothing was made, so say so.
    if (job.kind === 'trial' && exitCode === 0 && /\bskipped:/.test(output)) exitCode = 1;

    // A measured style lands beside the pipeline's own styles; bring it into the project so it is kept.
    const measured = join(deps.pipelineDir, 'style/references', STYLE_REFERENCE);
    if (job.kind === 'style' && existsSync(measured)) {
      // And among the user's reference styles, under the name asked for, so it can be finished, used and named later.
      try {
        const style = JSON.parse(await readFile(join(measured, 'style.json'), 'utf8')) as Record<string, unknown>;
        const name = typeof job.input.styleName === 'string' && /^(?!profile$)[a-z0-9][a-z0-9-]{0,39}$/.test(job.input.styleName) ? job.input.styleName : STYLE_REFERENCE;
        await db.insertInto('user_styles').values({ owner_id: row.owner_id, name, style: json(style) }).onConflict((conflict) => conflict.columns(['owner_id', 'name']).doUpdateSet({ style: json(style) })).execute();
      } catch (error) {
        deps.log.error({ err: error, jobId }, 'could not keep the measured style');
      }
      await rm(join(workspace.dir, 'style-reference'), { recursive: true, force: true });
      await rename(measured, join(workspace.dir, 'style-reference'));
    }

    // Whatever was made is kept even when the job fails: a video that failed its
    // quality check is still worth looking at.
    const files = await collectOutputs(deps, project, workspace);
    if (deps.timings) output += timingsReport(laps, Date.now(), (laps[0]?.at ?? 0) - new Date(job.created_at).getTime());
    const log = tidy(output, deps.pipelineDir, project.name).slice(-LOG_TAIL);

    await syncReview(deps, project.id, workspace);

    const rewritten = await changedStoryboard(workspace);
    if (rewritten) {
      const plan = await planAfter(project, workspace);
      // Only when nobody edited it meanwhile; otherwise their edit wins.
      const saved = await db.transaction().execute(async (trx) => {
        const next = await trx
          .updateTable('projects')
          .set({ storyboard: json(rewritten), plan: plan ? json(plan) : null, revision: job.revision + 1, updated_at: new Date() })
          .where('id', '=', project.id)
          .where('revision', '=', job.revision)
          .returning('revision')
          .executeTakeFirst();
        if (next) await trx.insertInto('project_revisions').values({ project_id: project.id, revision: next.revision, storyboard: json(rewritten), plan: plan ? json(plan) : null, source: 'worker' }).execute();
        return next;
      });
      if (!saved) deps.log.info({ jobId }, 'storyboard changed during the job; kept the newer one');
    }

    // A video exists once a make has written one, whether or not it then passed the
    // quality check: from here on the user's notes are applied without a new approval.
    if (job.kind === 'make' && files.includes('out/cut.mp4')) {
      await db.updateTable('projects').set({ made_at: new Date() }).where('id', '=', project.id).where('made_at', 'is', null).execute();
    }
    if (exitCode === 0) {
      await finish('succeeded', { files, log });
    } else {
      const lastLines = log.trim().split('\n').slice(-12).join('\n');
      await finish('failed', { files, log, error: lastLines || `The job stopped with exit code ${exitCode}.` });
    }
    deps.log.info({ jobId, kind: job.kind, exitCode, files: files.length }, 'job finished');
  } catch (error) {
    clearInterval(ticker);
    deps.log.error({ err: error, jobId }, 'job crashed');
    await finish('failed', { error: 'The job could not be run. Try again; if it keeps failing, the service has a problem.', log: tidy(output, deps.pipelineDir, project.name).slice(-LOG_TAIL) });
  } finally {
    clearInterval(ticker);
    if (workspace) await disposeWorkspace(deps, project.id, workspace).catch((error: unknown) => deps.log.error({ err: error, jobId }, 'could not clean up the workspace'));
  }
}
