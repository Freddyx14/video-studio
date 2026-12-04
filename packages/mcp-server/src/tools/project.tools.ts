import type { Project } from '@contentskills/api-schema';
import { Type } from 'typebox';
import { defineTool, unwrap, type ToolContext } from './tool';

const name = Type.String({
  description: 'Project name: lowercase letters, digits and hyphens, for example "claude-edits".',
});
const storyboard = Type.Record(Type.String(), Type.Unknown(), {
  description:
    'The whole storyboard as JSON. A shot storyboard has "title", "theme" and "shots"; a footage storyboard has "footage", "overlays", "layouts" and so on. ' +
    'Pieces, effects, transitions, captions and sounds must exist in the theme: look them up with contentskills_list_library_items.',
});
const plan = Type.Record(Type.String(), Type.Unknown(), {
  description:
    'The visual plan, written before the storyboard: {"beats": [{"at", "said", "idea", "visual", "kind": talk|text|ui|diagram|chart|object|demo|footage, "piece"}]}.',
});

/** What the agent should do next, so it stops for the user's approval instead of pressing on. */
function report(project: Project, context: ToolContext) {
  const reviewUrl = `${context.webUrl}/projects/${project.name}`;
  const { problems, summary } = project.check;
  let next: string;
  if (problems.length > 0) {
    next = `Fix the ${problems.length} problem(s) listed in "problems" and save the storyboard again.`;
  } else if (!project.approval.approved) {
    next = `The storyboard is valid but not approved. Send the user this link with a short beat-by-beat summary, then stop and wait: ${reviewUrl} . Only the user can approve, on that page; you cannot approve for them.`;
  } else {
    next = 'The storyboard is valid and approved. Make the video with contentskills_start_job, kind "make".';
  }
  return {
    name: project.name,
    title: project.title,
    kind: project.kind,
    theme: project.theme,
    revision: project.revision,
    approval: project.approval.state,
    problems,
    runningOrder: summary,
    reviewUrl,
    next,
  };
}

const listProjects = defineTool({
  name: 'contentskills_list_projects',
  title: 'List projects',
  description: 'Lists the user’s video projects, most recently changed first, with each one’s theme, revision and approval state.',
  input: Type.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) =>
    unwrap(await api.projects.list()).projects.map((project) => ({
      name: project.name,
      title: project.title,
      kind: project.kind,
      theme: project.theme,
      revision: project.revision,
      approval: project.approval.state,
      updatedAt: project.updatedAt,
    })),
});

const createProject = defineTool({
  name: 'contentskills_create_project',
  title: 'Create a project',
  description:
    'Starts a new video project, optionally with its first storyboard and plan. Returns the check result: any problems to fix, or the running order when the storyboard is valid.',
  input: Type.Object({ name, storyboard: Type.Optional(storyboard), plan: Type.Optional(plan) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, context) => report(unwrap(await context.api.projects.create({ body: { ...input, source: 'mcp' } })), context),
});

const getProject = defineTool({
  name: 'contentskills_get_project',
  title: 'Get a project',
  description:
    'Returns a project’s current storyboard and plan, its revision, the check result and whether the user has approved it. Read this before editing a storyboard, and pass its revision when saving.',
  input: Type.Object({ name }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, context) => {
    const project = unwrap(await context.api.projects.get({ params: { name: input.name } }));
    return { ...report(project, context), storyboard: project.storyboard, plan: project.plan };
  },
});

const saveStoryboard = defineTool({
  name: 'contentskills_save_storyboard',
  title: 'Save a storyboard',
  description:
    'Replaces a project’s storyboard (and its plan, when given) and checks it. The save always happens; "problems" lists what must be fixed before the user can approve. ' +
    'Editing a storyboard before the first video withdraws an earlier approval. Pass expectedRevision from contentskills_get_project so a change the user made meanwhile is not overwritten.',
  input: Type.Object(
    {
      name,
      storyboard,
      plan: Type.Optional(plan),
      expectedRevision: Type.Optional(Type.Integer({ description: 'The revision your edit is based on.' })),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async ({ name: projectName, ...body }, context) =>
    report(unwrap(await context.api.projects.saveStoryboard({ params: { name: projectName }, body: { ...body, source: 'mcp' } })), context),
});

const deleteProject = defineTool({
  name: 'contentskills_delete_project',
  title: 'Delete a project',
  description: 'Permanently deletes a project with its storyboard and history. Ask the user before calling this.',
  input: Type.Object({ name }, { additionalProperties: false }),
  readOnly: false,
  destructive: true,
  run: async (input, { api }) => unwrap(await api.projects.delete({ params: { name: input.name } })),
});

const updateProject = defineTool({
  name: 'contentskills_update_project',
  title: 'Rename or archive a project',
  description: 'Renames a project, or puts it away (archived: true) so it leaves the user’s list of videos without being deleted, or brings it back (archived: false). Only when the user asked.',
  input: Type.Object({ name, newName: Type.Optional(Type.String({ description: 'The new name: lowercase letters, digits and hyphens.' })), archived: Type.Optional(Type.Boolean()) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const project = unwrap(await api.projects.update({ params: { name: input.name }, body: { ...(input.newName ? { name: input.newName } : {}), ...(input.archived === undefined ? {} : { archived: input.archived }) } }));
    return { name: project.name, archived: Boolean(project.archivedAt) };
  },
});

const duplicateProject = defineTool({
  name: 'contentskills_duplicate_project',
  title: 'Copy a project',
  description: 'Starts a new project from a copy of another: its storyboard, plan and uploaded files, without its videos, notes or approval. For a variation of a video, or a second take on one.',
  input: Type.Object({ name, newName: Type.String({ description: 'Name of the copy: lowercase letters, digits and hyphens.' }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const project = unwrap(await api.projects.duplicate({ params: { name: input.name }, body: { name: input.newName } }));
    return { name: project.name, revision: project.revision, problems: project.check.problems };
  },
});

export const projectTools = [listProjects, createProject, getProject, saveStoryboard, updateProject, duplicateProject, deleteProject];
