# ContentSkills

Make short vertical videos with your AI agent, and review them in a web app. Your agent writes a storyboard and sends
you a link; you watch the live preview, leave notes, and approve; the video is made for you. Plus the writing skills:
brand brief, post writer, grader, hooks, repurpose and scheduling.

Everything is in this repository: the library (themes, pieces, effects, transitions and sounds), the pipeline that
makes the video, the storyboard format and its checks, the templates and the skills, with a web app and a server your
agent connects to. It runs on your own computer; nothing is uploaded anywhere.

## Install

It works with any AI agent: Claude Code, ChatGPT Codex, Cursor, Gemini CLI, GitHub Copilot and more.

Open this folder in your agent and say:

```text
set me up
```

It checks what is installed, sets everything up, starts it, connects itself, and tells you when to open
`http://localhost:3000`. You do not type any commands. There is no account to create and nothing to sign in to: it runs
on your computer.

**Lite install** (about 1 GB instead of about 2.5 GB), for videos from a topic or script in the built-in voice. It
leaves out the tools for editing your own clips or using your own voice recording; a normal setup adds them later:

```text
set me up lite
```

**Requirements**

| Tool | Version | Used for |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 22 or newer | Everything here |
| [FFmpeg](https://ffmpeg.org) | any recent | Cutting, combining and checking videos |
| [uv](https://docs.astral.sh/uv/) | any recent | The Python environments for the local voice and transcription |

Setup checks for all three and says exactly how to install what is missing. No Docker.

Without an AI agent, run these in the folder instead:

```text
npm run setup
npm start
```

`npm start` runs everything in one window and prints the address to open and the one line that connects an agent.

## How to use it

1. Ask your agent for a video: "make a 30-second video about …", or give it a clip of yourself talking.
2. It writes a storyboard and sends you a link. Watch the live preview, leave notes on anything you want changed.
3. Press **Approve and make the video**. Only you can; your agent cannot approve for you.
4. Watch the video on the same page, leave notes, and your agent re-makes just the parts you asked about.

Your own themes, music, your name and handle and your voice settings are under **Library** and **Connect and
settings**; your week of posts and carousels is under **Brand Studio**.

The full guide is [docs/GUIDE.md](docs/GUIDE.md). The storyboard reference your agent works from is
[docs/REFERENCE.md](docs/REFERENCE.md); the playbooks it follows are in [skills/](skills/).

## Running it for other people

The same code runs as a hosted service with accounts, a Postgres database, object storage, a job queue and render
workers in containers. See [CONTRIBUTING.md](CONTRIBUTING.md) for that setup (`npm run setup -- --stack`), how the code
is organised, the rules it follows and how to test it. Agents working on the code read [AGENTS.md](AGENTS.md).

## License

MIT, see [LICENSE](LICENSE). What it uses from other projects is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
