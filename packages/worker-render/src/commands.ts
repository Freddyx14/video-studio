import type { JobKind } from '@contentskills/db';

/** Where a template job's spec is written inside the project folder. */
export const SPEC_FILE = 'template-spec.json';

/** The name a style job measures its reel under, and the project folder its result is moved to. */
export const STYLE_REFERENCE = 'measured';

export interface PipelineCommand {
  /** Shown to the user while it runs. */
  label: string;
  /** A script in the pipeline folder, and its arguments. */
  script: string;
  args: string[];
}

/**
 * What each job kind runs: the open-source pipeline's own commands, unchanged,
 * so a hosted video is made exactly as a local one is.
 */
/** Where a theme trial's script is written in the project, one spoken line per shot. */
export const TRIAL_SCRIPT = 'trial-script.txt';

/**
 * The jobs that take seconds and little of the machine: pictures of a storyboard, a look at a page, a small change to
 * what is already made. On one computer they have a line of their own, so they never wait behind a video being made.
 */
const QUICK_KINDS: ReadonlySet<JobKind> = new Set<JobKind>(['stills', 'sketch', 'frames', 'footage', 'pace', 'undo', 'trim', 'clip', 'example', 'template', 'carousel']);
export const isQuickKind = (kind: JobKind) => QUICK_KINDS.has(kind);

export function commandsFor(kind: JobKind, context: { project: string; input: Record<string, unknown>; theme: string | null }): PipelineCommand[] {
  const { project } = context;
  const inProject = (path: string) => `projects/${project}/${path}`;
  /** `--flag value` for a number that was given; nothing otherwise. */
  const flag = (name: string, value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? [name, String(value)] : []);
  /** `--flag a,b` for a list of plain names. */
  const names = (name: string, value: unknown) => (Array.isArray(value) && value.length > 0 && value.every((entry) => typeof entry === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,60}$/.test(entry)) ? [name, value.join(',')] : []);
  switch (kind) {
    case 'stills':
      return [{ label: 'Drawing a still of each shot', script: 'stills.mjs', args: [project] }];
    case 'sketch':
      return [{ label: 'Drawing the storyboard sheet', script: 'sketch.mjs', args: [project, ...flag('--cols', context.input.cols)] }];
    case 'make':
      return [{ label: context.input.scale === 0.5 ? 'Making a draft of the video' : 'Making the video', script: 'make.mjs', args: [project, ...(context.input.scale === 0.5 ? ['--scale', '0.5'] : []), ...(context.input.qaWarn === true ? ['--qa-warn'] : []), ...(context.input.noCache === true ? ['--no-cache'] : [])] }];
    case 'example':
      // Copied into the project by the worker itself (run-job.ts): no pipeline command runs.
      return [];
    case 'carousel':
      // Drawn from the brand workspace by carousel.ts, never through a project.
      return [];
    case 'lean':
      return [{ label: 'Making a quick draft', script: 'lean-make.mjs', args: [project, ...(context.input.scale === 0.5 ? ['--scale', '0.5'] : []), ...flag('--from', context.input.from), ...flag('--to', context.input.to), ...(context.input.noSound === true ? ['--no-sound'] : []), ...(typeof context.input.captions === 'string' && context.input.captions !== 'browser' ? ['--captions', context.input.captions] : [])] }];
    case 'combine':
      return [{ label: 'Combining the video', script: 'combine.mjs', args: [project, '--scale', context.input.scale === 0.5 ? '0.5' : '1', ...(context.input.partial === true ? ['--partial'] : []), ...(context.input.all === true ? ['--all'] : []), ...(context.input.noCache === true ? ['--no-cache'] : [])] }];
    case 'trial':
      // The script, one line per shot, is written into the project folder by the worker (trial-script.txt).
      return [{ label: 'Writing a trial storyboard', script: 'theme-test.mjs', args: [String(context.input.theme), ...(Array.isArray(context.input.script) ? ['--script', inProject(TRIAL_SCRIPT)] : [])] }];
    case 'transcribe':
      // Into the project's own word timings when asked, else a file of its own in the project (the command makes no folders).
      return [{ label: 'Transcribing', script: 'transcribe.mjs', args: [inProject(String(context.input.file)), inProject(context.input.replaceWords === true ? 'words.json' : `transcript-${String(context.input.file).split('/').pop()!.replace(/\.[^.]+$/, '')}.json`)] }];
    case 'qa':
      return [{ label: context.input.preview === true ? 'Quality check (preview)' : 'Quality check', script: 'qa.mjs', args: [project, ...(context.input.preview === true ? ['--preview'] : [])] }];
    case 'pace':
      // py.mjs runs a pipeline Python script in the pipeline's own environment.
      return [{ label: 'Measuring the pacing', script: 'py.mjs', args: ['pipeline/pace.py', inProject(String(context.input.file))] }];
    case 'cut': {
      const { raw, list, drop, keep, sounds, relevel } = context.input as { raw: string; list?: boolean; drop?: string; keep?: string; sounds?: string; relevel?: boolean };
      const dials = [...flag('--gap', context.input.gap), ...flag('--pad-end', context.input.padEnd), ...flag('--pad-in', context.input.padIn), ...flag('--pad-out', context.input.padOut), ...flag('--tight', context.input.tight), ...flag('--lufs', context.input.lufs)];
      if (relevel) return [{ label: 'Levelling the sound of the cut', script: 'cut.mjs', args: [project, '--relevel', ...flag('--lufs', context.input.lufs)] }];
      return [
        {
          label: list ? 'Listing what would be cut' : 'Cutting the take',
          script: 'cut.mjs',
          args: [project, inProject(raw), ...(list ? ['--list'] : []), ...dials, ...(drop ? ['--drop', drop] : []), ...(keep ? ['--keep', keep] : []), ...(sounds ? ['--sounds', sounds] : [])],
        },
      ];
    }
    case 'preview':
      return [{ label: `Previewing section ${String(context.input.section)}`, script: 'make.mjs', args: [project, '--section', String(context.input.section), ...(context.input.scale === 1 ? ['--scale', '1'] : [])] }];
    case 'frames': {
      const { mode = 'scenes', seconds = [] } = context.input as { mode?: string; seconds?: number[] };
      const extra = [...(context.input.scale === 0.5 ? ['--scale', '0.5'] : []), ...(context.input.noCheck === true ? ['--no-check'] : [])];
      const args =
        mode === 'strip' ? ['--strip'] : mode === 'moments' ? [...seconds.map(String), '--sheet', ...extra] : mode === 'run' ? [...flag('--from', context.input.from), ...flag('--to', context.input.to), ...flag('--fps', context.input.fps ?? 6), ...extra] : ['--scenes'];
      return [{ label: mode === 'strip' ? 'Drawing the whole video at a glance' : 'Drawing the scenes', script: 'frames.mjs', args: [project, ...args] }];
    }
    case 'footage':
      // A clip that is already edited (or too short to cut) goes in as it is; the open-source command records that in the storyboard.
      if (context.input.uncut === true) {
        return [{ label: 'Preparing the footage', script: 'footage.mjs', args: [project, inProject(String(context.input.video)), ...(context.theme && /^[a-z0-9][a-z0-9-]{0,39}$/.test(context.theme) ? ['--theme', context.theme] : []), '--uncut'] }];
      }
      return [
        {
          label: 'Preparing the footage',
          script: 'footage.mjs',
          args: [project, inProject('edit/clean.mp4'), inProject('edit/words.json'), ...(context.theme && /^[a-z0-9][a-z0-9-]{0,39}$/.test(context.theme) ? ['--theme', context.theme] : [])],
        },
      ];
    case 'patch': {
      const { section, label, marks } = context.input as { section: string; label?: string; marks?: string[] };
      return [
        {
          label: `Re-making section ${section}`,
          script: 'patch.mjs',
          args: [project, section, ...(label ? ['--label', label] : []), ...(marks?.length ? ['--marks', marks.join(',')] : []), ...(context.input.noCache === true ? ['--no-cache'] : [])],
        },
      ];
    }
    case 'undo':
      return [{ label: 'Undoing the change', script: 'undo.mjs', args: [project, String(context.input.change ?? 'last')] }];
    case 'trim': {
      const cuts = (context.input.cuts as { start: number; end: number }[]).map((cut) => `${cut.start}-${cut.end}`).join(',');
      return [{ label: 'Trimming the video', script: 'trim.mjs', args: [project, '--cut', cuts] }];
    }
    case 'voice':
      if (context.input.listElevenLabs === true) return [{ label: 'Listing ElevenLabs voices', script: 'voice.mjs', args: ['--list-elevenlabs'] }];
      return context.input.recording
        ? [
            {
              label: context.input.list === true ? 'Listing how the recording fits the script' : 'Cutting the recording to the script',
              script: 'voice.mjs',
              args: [project, '--from', inProject(String(context.input.recording)), ...names('--shot', context.input.shots), ...names('--accept', context.input.accept), ...(context.input.list === true ? ['--list'] : [])],
            },
          ]
        : [{ label: 'Narrating', script: 'voice.mjs', args: [project] }];
    case 'clip': {
      const { url, source, quotes, selector, width, wait, maxHeight } = context.input as { url: string; source?: string; quotes?: string[]; selector?: string; width?: number; wait?: number; maxHeight?: number };
      const number = (flag: string, value: number | undefined) => (typeof value === 'number' ? [flag, String(value)] : []);
      return [
        {
          label: 'Capturing the page',
          script: 'clip.mjs',
          args: [project, url, ...(source ? ['--name', source] : []), ...(selector ? ['--selector', selector] : []), ...number('--width', width), ...number('--wait', wait), ...number('--max-height', maxHeight), ...flag('--scale', context.input.density), ...(quotes ?? []).flatMap((quote) => ['--quote', quote])],
        },
      ];
    }
    case 'style':
      // Measures the reel and writes style/references/<name>/; the worker then moves that folder into the project.
      // A link is downloaded by the pipeline's own downloader (yt-dlp); the API has checked that it is a public address.
      return [{ label: 'Measuring the reel', script: 'style.mjs', args: ['from', context.input.reel ? inProject(String(context.input.reel)) : String(context.input.url), '--name', STYLE_REFERENCE] }];
    case 'template':
      // The spec is written into the project folder, so the files it names resolve inside the project.
      return [{ label: 'Building from the template', script: 'template.mjs', args: [String(context.input.template), inProject(SPEC_FILE), project] }];
  }
}
