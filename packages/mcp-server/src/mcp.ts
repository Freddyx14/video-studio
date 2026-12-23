import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListToolsRequestSchema,
  type CallToolResult,
} from '@modelcontextprotocol/sdk/types.js';
import { PRODUCT_NAME } from '@contentskills/api-schema';
import { Value } from 'typebox/value';
import { prefaceFor } from './tools/skill.tools';
import { ToolError, type Tool, type ToolContext } from './tools/tool';

export const SERVER_INFO = { name: 'contentskills', version: '0.0.0' };

/** Sent to every client on connect: how the tools fit together. */
export const INSTRUCTIONS = `${PRODUCT_NAME} makes short vertical videos (1080x1920) from a storyboard. The product is called ${PRODUCT_NAME}: use that name with the user. (The tools are named contentskills_… and keep those names.)

Language: talk to the user in their language, Spanish by default (neutral Latin American Spanish, plain words, "tú"). Write the storyboard's captions, narration and on-screen text in the language of the user's footage or script. Tool names, ids, file paths and the values the tools take (kinds, statuses, theme and piece names) stay exactly as the tools define them.

Before the first video in a conversation, read the playbooks "make-video" and "video-rules" with contentskills_get_skill: they hold the method (the visual plan, pacing, variety, the safe zone) that the checks below enforce.

How to work:
1. Choose a theme: contentskills_list_themes, then contentskills_get_theme for its rules and categories. The user may have their own themes; create one with contentskills_create_theme when they want a brand look.
2. Find what the theme offers with contentskills_list_library_items. A storyboard may only name pieces, effects, transitions, captions and sounds that exist there or in the "shared" collection.
3. Write the visual plan first (one beat per idea: what is said, the idea, the picture that explains it), then the storyboard.
4. Save with contentskills_create_project or contentskills_save_storyboard. Fix every problem it reports and save again.
5. Media from the user's computer (pictures, clips, a raw take) goes in with contentskills_create_upload_url. Nothing else touches their files.
6. To check the look before asking for approval, run contentskills_start_job with "stills" or "sketch" and look at the pictures it returns.
7. When the storyboard is valid, send the user the review link and stop. Only the user can approve a storyboard, in the web app. Never claim it is approved unless the tool result says so.
8. The user leaves notes on the page and presses «Enviar notas a Claude». With the studio command, run "listen <project>" in the background right after sending a link and end your turn: the notes arrive in the chat by themselves; apply them and listen again (in Codex, run it once: it keeps listening). Without it, read them with contentskills_list_notes when the user comes back (a sent note is "in-progress", a saved one "open"). Never ask the user to copy or paste notes. Make each change, and answer each note with contentskills_update_note.
9. Read contentskills_get_settings before the first storyboard: it holds who the user is on screen and their style.
10. For writing (a brand brief, a post, hooks, repurposing), list the playbooks with contentskills_list_skills and follow the one that fits.
11. Once it is approved, contentskills_start_job with "make" renders the video. Follow it with contentskills_get_job until it finishes, then send the user to the project page to watch it.`;

const fail = (message: string): CallToolResult => ({
  isError: true,
  content: [{ type: 'text', text: message }],
});

/**
 * Builds an MCP server for one request. Tool input schemas are the TypeBox
 * schemas themselves (TypeBox is JSON Schema), so nothing is declared twice.
 */
export function createMcpServer(tools: Tool[], context: ToolContext, onError: (error: unknown, tool: string) => void) {
  const server = new Server(SERVER_INFO, { capabilities: { tools: {}, prompts: {} }, instructions: INSTRUCTIONS });
  const byName = new Map(tools.map((tool) => [tool.name, tool]));

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: tools.map((tool) => ({
      name: tool.name,
      title: tool.title,
      description: tool.description,
      inputSchema: tool.input as unknown as { type: 'object' },
      annotations: {
        title: tool.title,
        readOnlyHint: tool.readOnly,
        destructiveHint: tool.destructive === true,
        openWorldHint: false,
      },
    })),
  }));

  // The writing skills, offered as prompts so a client can show them as commands.
  server.setRequestHandler(ListPromptsRequestSchema, async () => {
    const listed = await context.api.library.listSkills();
    if (!listed.ok) throw new Error(listed.error.message);
    return {
      prompts: listed.data.skills.map((skill) => ({
        name: skill.id,
        description: skill.description.slice(0, 300),
        arguments: skill.argumentHint ? [{ name: 'request', description: skill.argumentHint, required: false }] : [],
      })),
    };
  });

  server.setRequestHandler(GetPromptRequestSchema, async (request) => {
    const skill = await context.api.library.getSkill({ params: { id: request.params.name } });
    if (!skill.ok) throw new Error(skill.error.message);
    const asked = request.params.arguments?.request;
    return {
      description: skill.data.description,
      messages: [{ role: 'user' as const, content: { type: 'text' as const, text: `${prefaceFor(skill.data.kind, skill.data.id, skill.data.ported)}${skill.data.body}${asked ? `\n\nThe request: ${asked}` : ''}` } }],
    };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request): Promise<CallToolResult> => {
    const tool = byName.get(request.params.name);
    if (!tool) return fail(`There is no tool named "${request.params.name}".`);

    const input = request.params.arguments ?? {};
    if (!Value.Check(tool.input, input)) {
      const problems = [...Value.Errors(tool.input, input)]
        .slice(0, 5)
        .map((issue) => `${issue.instancePath || '(input)'} ${issue.message}`);
      return fail(`The input for ${tool.name} is not valid: ${problems.join('; ')}`);
    }

    try {
      const output = await tool.run(input, context);
      return { content: [{ type: 'text', text: JSON.stringify(output, null, 2) }] };
    } catch (error) {
      if (error instanceof ToolError) return fail(error.message);
      onError(error, tool.name);
      return fail(`${tool.name} failed unexpectedly. Try again.`);
    }
  });

  return server;
}
