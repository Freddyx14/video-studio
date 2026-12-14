import type { ProjectSummary } from '@contentskills/api-schema';

export type VideoState = 'working' | 'failed' | 'ask' | 'done' | 'idle';

/**
 * Where a video stands, in the words the open-source "My videos" list uses (dashboard/my-videos.js): what the
 * agent is doing with it first, then what is waiting for it, then how far it has come.
 */
export function videoState(project: ProjectSummary): { state: VideoState; label: string } {
  const { working, failed, openNotes } = project.activity;
  if (working) return { state: 'working', label: project.madeAt ? 'Tu agente la está cambiando…' : 'Se está haciendo…' };
  if (failed) return { state: 'failed', label: project.madeAt ? 'Falló un cambio' : 'No se pudo hacer el video' };
  if (openNotes > 0 && !project.finishedAt) return { state: 'ask', label: `${openNotes} ${openNotes === 1 ? 'nota' : 'notas'} por hacer` };
  if (project.finishedAt) return { state: 'done', label: 'Terminado' };
  if (project.madeAt) return { state: 'done', label: 'Listo para ver' };
  if (project.approval.state === 'approved') return { state: 'done', label: 'Aprobado' };
  if (project.title) return { state: 'ask', label: project.approval.state === 'changed' ? 'Cambió: necesita tu aprobación' : 'Necesita tu aprobación' };
  return { state: 'idle', label: 'Se está escribiendo' };
}

/** "now", "5m", "3h", "2d": how long ago, as the list shows it. */
export function ago(iso: string, now = Date.now()): string {
  const minutes = Math.round((now - new Date(iso).getTime()) / 60_000);
  return minutes < 1 ? 'ahora' : minutes < 60 ? `${minutes}m` : minutes < 1440 ? `${Math.round(minutes / 60)}h` : `${Math.round(minutes / 1440)}d`;
}
