import type { ProjectSummary } from '@contentskills/api-schema';

export type VideoState = 'working' | 'failed' | 'ask' | 'done' | 'idle';

/**
 * Where a video stands, in the words the open-source "My videos" list uses (dashboard/my-videos.js): what the
 * agent is doing with it first, then what is waiting for it, then how far it has come.
 */
export function videoState(project: ProjectSummary): { state: VideoState; label: string } {
  const { working, failed, openNotes } = project.activity;
  if (working) return { state: 'working', label: project.madeAt ? 'Your agent is changing it…' : 'Being made…' };
  if (failed) return { state: 'failed', label: project.madeAt ? 'A change failed' : 'The video was not made' };
  if (openNotes > 0 && !project.finishedAt) return { state: 'ask', label: `${openNotes} note${openNotes === 1 ? '' : 's'} to do` };
  if (project.finishedAt) return { state: 'done', label: 'Finished' };
  if (project.madeAt) return { state: 'done', label: 'Ready to watch' };
  if (project.approval.state === 'approved') return { state: 'done', label: 'Approved' };
  if (project.title) return { state: 'ask', label: project.approval.state === 'changed' ? 'Changed: needs your approval' : 'Needs your approval' };
  return { state: 'idle', label: 'Being written' };
}

/** "now", "5m", "3h", "2d": how long ago, as the list shows it. */
export function ago(iso: string, now = Date.now()): string {
  const minutes = Math.round((now - new Date(iso).getTime()) / 60_000);
  return minutes < 1 ? 'now' : minutes < 60 ? `${minutes}m` : minutes < 1440 ? `${Math.round(minutes / 60)}h` : `${Math.round(minutes / 1440)}d`;
}
