---
name: setup
description: Set up ContentSkills by Blotato on this computer and connect an agent to it. Triggers on "setup blotato contentskills", "set up contentskills", "install contentskills", "connect contentskills", "connect my agent", "set me up" (when the user means Blotato's ContentSkills).
allowed-tools: Read, Glob, Bash(node --version), Bash(ffmpeg -version), Bash(uv --version), Bash(npm run setup:*), Bash(npm start:*)
---

# Set up ContentSkills

ContentSkills by Blotato makes short vertical videos (faceless videos and talking-head edits) with an agent, reviewed
and approved by the user in a web app, and carries the writing skills (brand brief, post writer, grader, hooks,
repurpose, scheduler). It runs on the user's own computer in one window: no Docker, no account, nothing to sign in to.

The user may never have used a terminal: run every command for them, and say in one plain sentence what is happening.

1. Find the folder. If the current folder is the repository (it has `AGENTS.md` and `packages/local`), use it.
   Otherwise look for `~/contentskills`; if it is not there, ask the user where the repository is or clone it there.
2. Check the three tools and install what is missing (ask before installing): `node --version` (22 or newer),
   `ffmpeg -version`, `uv --version`. macOS: `brew install node ffmpeg uv`. Windows:
   `winget install OpenJS.NodeJS.LTS Gyan.FFmpeg astral-sh.uv`.
3. In the folder, run `npm run setup`. It downloads the voice and video tools (about 3.4 GB of disk space in all) and is safe to run again.
   **Lite** (the user says "lite", "small", "light", or is short on space): `npm run setup -- --lite` instead (about
   2.7 GB). It has everything for videos from a topic or script in the built-in voice; it leaves out the tools for
   editing their own clips or narrating with their own recording (a plain `npm run setup` adds them). Tell the user
   that in one line.
4. Setup puts the `editar-video` skill in `~/.claude/skills/`, so it works from any folder. If it is not there, run
   `npm run skill` in the folder. Then run `node ~/.claude/skills/editar-video/studio.mjs open`: it starts the studio
   and prints its address.
5. That same command runs every `contentskills_…` tool, in this conversation: no restart, no MCP server to add or
   approve. Read `.claude/skills/editar-video/SKILL.md` in the folder and follow it.
6. Check it worked: `node ~/.claude/skills/editar-video/studio.mjs whoami`.
7. Call `contentskills_get_settings`. If `settings.me.name` is empty or still "Your Name", or
   `settings.me.handle` is empty or still "yourhandle", ask what to save for each missing value. They can also give
   a role or skip this step. If they give values, change those fields in `settings.me`, then pass `me`, `audio`,
   `captions` and `voice` from `settings` as `own` to `contentskills_update_settings`, so their other preferences are
   kept. Leave `style` out: it is not a setting, and the save is refused with it.
8. Tell the user to open `http://localhost:3000`, and that they can now say things like "make a faceless video about
   …" or "edit this video".

**A ContentSkills that someone else hosts** (the user gives you its address, or has an account on one): nothing is
installed. Add its MCP address to your client; the first tool call opens the web app in the user's browser to sign in
and allow the connection. An agent that cannot open a browser uses an API key instead: the user creates one under
"API keys" on the web app's **Connect and settings** page and pastes it to you; send it as
`Authorization: Bearer <key>` (Claude Code: add `--header "Authorization: Bearer <key>"` to the line above). A key
acts as the user, except that it cannot approve storyboards or make more keys. Never ask for the user's password, and
never write a key into a file, a storyboard or a note.

Read first, before the first video in a conversation:
- `contentskills_get_skill` `{"id": "make-video"}`: the working playbook.
- `contentskills_get_skill` `{"id": "video-rules"}`: the standing rules (the visual plan, pacing, the safe zone, the
  user's approval). `{"id": "reference"}` is every storyboard key, for when you need one.
- `contentskills_get_settings`: the user's name, handle and usual voice. Ask for the name and handle if they are
  empty or still use the defaults; never guess them.

The folder's `AGENTS.md` has the same instructions for an agent opened in it.
