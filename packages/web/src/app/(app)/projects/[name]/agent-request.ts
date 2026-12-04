import type { Mark } from '@contentskills/api-schema';

/**
 * What the open-source editor hands an agent for "Fix Now", "Apply now" and
 * "Make a new version" (dashboard/serve.mjs: segmentPrompt, applyPrompt), in
 * the hosted service's terms. There the editor can start an agent on the
 * user's machine; here the agent is whichever one the user has connected, so
 * the request is copied for them to paste into its chat.
 */
export function noteRequest(project: string, mark: Pick<Mark, 'id' | 'section' | 'start' | 'end' | 'note' | 'shots'>, footage: boolean): string {
  const where = mark.section ? `section "${mark.section}" (${mark.start.toFixed(2)}–${mark.end.toFixed(2)} s)` : `${mark.start.toFixed(2)}–${mark.end.toFixed(2)} s`;
  return [
    `Apply my video note ${mark.id} on the ContentSkills project "${project}", and only that note.`,
    `It is on ${where}: "${mark.note}".`,
    mark.shots.length ? `Open my screenshots first (contentskills_list_files with prefix "review-shots/"): ${mark.shots.join(', ')}.` : '',
    `Read the project and the note (contentskills_get_project, contentskills_list_notes) to see what is on screen there.`,
    footage && mark.section
      ? `Change only this section's storyboard entries, save the storyboard, then re-make only this section: contentskills_start_job with kind "patch", section "${mark.section}", marks ["${mark.id}"] and a label of a few words on what changed. Do not start a full make.`
      : `Change only what the note asks, save the storyboard, then re-make the video (contentskills_start_job with kind "make").`,
    `Look at the result and fix it if it is wrong.`,
    `Finish with contentskills_update_note: status "done" and a reply saying what you changed.`,
  ]
    .filter(Boolean)
    .join(' ');
}

export const allNotesRequest = (project: string) =>
  [
    `Apply my open video notes on the ContentSkills project "${project}" and make a new version of the video.`,
    `List them with contentskills_list_notes (status "open").`,
    `Change only what the notes ask, save the storyboard, then start a make (contentskills_start_job with kind "make"; the current video is kept as an earlier version) and follow the quality-check skill until it passes.`,
    `Finish by marking each note done with contentskills_update_note and a reply saying what you changed.`,
  ].join(' ');

/** "Send my notes to my agent" on the storyboard page (storyboard.js): the open notes on scenes, before the video is made. */
export const storyboardNotesRequest = (project: string) =>
  [
    `Apply my storyboard notes on the ContentSkills project "${project}".`,
    `List them with contentskills_list_notes (status "open"); each is on one scene.`,
    `Change only what each note asks, save the storyboard with contentskills_save_storyboard, and redraw the scenes (contentskills_start_job with kind "stills", or "frames" for a talking-head video).`,
    `Mark each note done with contentskills_update_note and a reply saying what you changed, then stop and wait for my approval.`,
  ].join(' ');

export { handToAgent } from '@/lib/hand-to-agent';
