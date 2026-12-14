import { PRODUCT_NAME, type Mark } from '@contentskills/api-schema';

/**
 * What the open-source editor hands an agent for "Fix Now", "Apply now" and
 * "Make a new version" (once segmentPrompt and applyPrompt in dashboard/serve.mjs),
 * in the hosted service's terms. The agent is whichever one the user has
 * connected, so the request is copied for them to paste into its chat: nothing
 * here starts an agent. The text is for the user's agent and is in Spanish; the tool names and the
 * values passed to them (kind "make", status "done"...) stay exactly as the tools expect.
 */
export function noteRequest(project: string, mark: Pick<Mark, 'id' | 'section' | 'start' | 'end' | 'note' | 'shots'>, footage: boolean): string {
  const where = mark.section ? `la sección "${mark.section}" (${mark.start.toFixed(2)}–${mark.end.toFixed(2)} s)` : `${mark.start.toFixed(2)}–${mark.end.toFixed(2)} s`;
  return [
    `Aplica mi nota de video ${mark.id} en el proyecto "${project}" de ${PRODUCT_NAME}, y solo esa nota.`,
    `Está en ${where}: "${mark.note}".`,
    mark.shots.length ? `Primero abre mis capturas (contentskills_list_files con prefix "review-shots/"): ${mark.shots.join(', ')}.` : '',
    `Lee el proyecto y la nota (contentskills_get_project, contentskills_list_notes) para ver qué hay en pantalla en ese momento.`,
    footage && mark.section
      ? `Cambia solo las entradas del storyboard de esta sección, guarda el storyboard y vuelve a hacer solo esta sección: contentskills_start_job con kind "patch", section "${mark.section}", marks ["${mark.id}"] y un label de pocas palabras sobre lo que cambió. No inicies un make completo.`
      : `Cambia solo lo que pide la nota, guarda el storyboard y vuelve a hacer el video (contentskills_start_job con kind "make").`,
    `Mira el resultado y corrígelo si está mal.`,
    `Termina con contentskills_update_note: status "done" y una respuesta que diga qué cambiaste.`,
    `Respóndeme en español.`,
  ]
    .filter(Boolean)
    .join(' ');
}

/** "Send notes to my agent" in the editor: every note that is waiting, named, in one request. */
export const allNotesRequest = (project: string, ids: string[], footage: boolean) =>
  [
    `Aplica mis notas de video en el proyecto "${project}" de ${PRODUCT_NAME}: ${ids.join(', ')}, y solo esas.`,
    `Léelas con contentskills_list_notes (cada una dice su sección y su tiempo, y puede tener capturas en "review-shots/"), y lee el proyecto con contentskills_get_project.`,
    `Cambia solo lo que piden las notas y guarda el storyboard una sola vez.`,
    footage
      ? `Luego vuelve a hacer solo las secciones que cambiaron, una tras otra: contentskills_start_job con kind "patch", la sección, los ids de sus notas en marks y un label de pocas palabras sobre lo que cambió. Inicia un make completo (kind "make") solo cuando una nota sea sobre todo el video o hayan cambiado casi todas las secciones.`
      : `Luego inicia un make (contentskills_start_job con kind "make"; el video actual se conserva como una versión anterior).`,
    `Mira el resultado, sigue la skill quality-check y corrige lo que esté mal.`,
    `Termina marcando cada nota como hecha con contentskills_update_note y una respuesta que diga qué cambiaste.`,
    `Respóndeme en español.`,
  ].join(' ');

/** "Send my notes to my agent" on the storyboard page (storyboard.js): the open notes on scenes, before the video is made. */
export const storyboardNotesRequest = (project: string) =>
  [
    `Aplica mis notas del storyboard en el proyecto "${project}" de ${PRODUCT_NAME}.`,
    `Lístalas con contentskills_list_notes (status "open"); cada una está en una escena.`,
    `Cambia solo lo que pide cada nota, guarda el storyboard con contentskills_save_storyboard y vuelve a dibujar las escenas (contentskills_start_job con kind "stills", o "frames" para un video hablando a cámara).`,
    `Marca cada nota como hecha con contentskills_update_note y una respuesta que diga qué cambiaste; luego detente y espera mi aprobación.`,
    `Respóndeme en español.`,
  ].join(' ');

export { handToAgent } from '@/lib/hand-to-agent';
