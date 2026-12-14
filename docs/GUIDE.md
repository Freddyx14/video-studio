# ContentSkills guide

Everything beyond the README: more prompts, how a video gets made, the library, your own themes, voices and music, the
Brand Studio, your settings, Windows, macOS and Linux.

You do two things: you talk to your agent (Claude Code, Codex, Cursor, …) and you press buttons in the web app. This
guide says which is which. Text in *italics* is something you say to your agent; text in **bold** is a button or a
label in the web app.

## Before your first video

1. Open this folder in your coding agent and say **set me up**. It installs what is missing, starts everything and
   connects itself. It runs on your own computer: there is no account to create and nothing to sign in to.
2. Open `http://localhost:3000` when it says it is ready.
3. That is all. If you use another agent later, **Connect and settings** in the sidebar shows the address to give it
   (the **MCP server** card, with a **Copy** button) and the one line for Claude Code. On your own computer an agent
   needs no key.

On a hosted ContentSkills that someone else runs, you sign in instead, and **Connect and settings** also has an
**API keys** card for an agent that cannot open a browser: type a name, press **Create key**, press **Copy key** and
paste it to your agent. The key is shown only once. A key cannot approve storyboards for you.

Never give your agent your password. It does not need it.

## How it works

Every video takes four steps.

1. **Ask.** Tell your agent what you want (examples below).
2. **Approve the plan.** Your agent sends a link to the video's page, which opens on the **Storyboard** tab: a
   phone-size live preview, and one card per scene with its picture and its words. Press **👍** on the scenes you like.
   On the ones you don't, type in the box that says **Type what should change…** and press **Add note**. If you left
   notes, press **Send my notes to my agent**: this copies a request, and you paste it into your agent's chat. When
   every scene looks right, press **Approve and make the video**. Only you can approve; your agent cannot do it for you.
   **Quick draft** makes a half-size video first, which is quicker, for a first look.
3. **Fix.** Watch the video on the **Review the video** tab. Pause anywhere, type what's wrong (*"captions smaller"*)
   and press **Add note**. When you have left your notes, press **Make a new version**: it copies a request for all
   your open notes, and you paste it into your agent's chat. To change one thing straight away, press **Fix now**
   instead of **Add note**. To cut a bit out of a talking video, pause there, press **✂ Cut start → here** or
   **✂ Cut here → end**, then **Make the cut**.
4. **Finish.** Press **Finish video ✓**, then **Download** under the video.

The web app has six places, all in the sidebar:

| Page | What it is |
| --- | --- |
| **My videos** | Your videos, one card each with a preview, with where each one stands (**Needs your approval**, **Being made…**, **Ready to watch**, **Final ✓**). **Archived** shows the ones you put away. |
| A video's page | Three tabs: **Storyboard** (review and approve the plan), **Review the video** (watch, leave notes, cut, finish) and **Details** (everything that was made, your files, all notes, earlier storyboards). The **⋯** menu has **Rename**, **Make a copy** and **Archive**. |
| **Library** | The parts: themes (whole looks), effects, captions, charts, app screens, sounds and voices. Your own themes are here too. |
| **Brand Studio** | Your week of posts, your carousel styles and your video styles. |
| **Gallery** | Finished videos and showcase sheets: what the library can make. |
| **Connect and settings** | Connecting your agent, your name and handle, sound and captions, your ElevenLabs key, your music. |

The machine that builds a video (cut, find your face, plan, render, check) and the ready-made video formats are the same
as in the open-source ContentSkills. Here they run on the service; you never run them yourself.

### Best results: give your agent a reference style

Give your agent a **reference**: any Instagram Reel (or TikTok, or Short) whose look you like. Save it to your computer
and add the file to your request:

> *Edit ~/Downloads/take1.mov in the style of ~/Downloads/reel.mp4*

Your agent uploads the reel (or passes its link), and the service measures it: the colour grade, the palette, how often it cuts and how fast
things land. Your agent fills in the fonts, how the captions look and where they sit, and how the title is set. Your
video then gets that look. Without a reference your agent uses the default theme.

- **Any reel works**, not only edits like yours: a podcast clip, a style reel, a tutorial. Pick it for the *look*.
- **Long reel?** Say which part matters: *"just analyze the first 15 seconds"*.
- **A file or a public link.** Give your agent the reel's file, or its link when anyone can open it without signing in:
  the service downloads it. Not available in the hosted service: using your browser's Instagram login. Instagram often
  asks for one; when a link fails, save the reel to your Downloads folder and give your agent the file.
- **A reference sets the style, nothing else**: colours, type, captions and pace. The other creator's graphics,
  logos and words are never reused. Your own rules still win (no text on your face, captions out of the app's buttons).
- **Keep it for next time**: *"make this my style"* turns the reference into your default look for every video.

## Things to ask your agent

**Start a video**

- *Edit ~/Downloads/take1.mov in the style of ~/Downloads/reel.mp4*
- *Make a video from ~/Downloads/take1.mov* — your talking video (use your file's name and where it is; `~/Downloads` is
  your Downloads folder). Your agent uploads the clip; the service cuts the pauses and ums and adds captions and graphics
  on your words. The clip is the only thing that leaves your computer.
- *Make a 30-second video about 5 ways creators make money* — no camera: your agent writes the script, adds a free voice
  and a visual for every line.
- *Make a video from ~/Downloads/take1.mov in the comic theme* — pick a whole look. Themes: editorial (the default), modern,
  minimal, glass, fashion, futuristic, comic, lifestyle, historical, grunge, horror, lines-of-light, psychedelic and
  chalkboard. The **Library** page shows every one, playing.

**Add something specific** (names are under each card in the **Library**: open a theme and look through its tabs)

- *Put text_behind_slice on the hook* — big words behind you, sliced on the beat.
- *Use cel_poster when I say "five ways"* — turns you into a comic-cover poster for a moment.
- *Add the spatial windows effect behind me* — frosted glass windows float around you with live stats; it takes on
  the colours and fonts of whichever theme the video uses.
- *Show feed_scroll when I mention my best reels*
- *Add a bar chart of the numbers I say at 0:20*
- *Glitch on every cut* · *cel shade the whole video* · *add a vhs look to the intro*

**Fix things** (or type these as notes on the **Review the video** tab)

- *Captions smaller and lower* · *This card covers my face* · *Too many graphics in the middle* · *Make the hook punchier*

**Your look**

- *Make my style from this reel: ~/Downloads/reel.mp4* — your agent takes its colours, type and pace as a style
  reference (never its graphics or words).
- *Hate the blue, never use it again* — notes about taste are remembered for every next video.

**Ready-made formats**

- *Make an effects showcase: me typing /effect text-behind-slice, /effect reel-flythrough … and the result of each*
- *Put my raw clip and the edited video side by side*

## Reviewing, notes and approval

**On the Storyboard tab** (before the video is made)

- Click a scene's picture to watch that scene in the phone preview. **Show safe zones** draws where TikTok's and
  Instagram's buttons and captions will sit.
- **Draw the scenes** makes a picture of every scene (later: **Redraw scenes**). For a talking video, **Your video at a
  glance** → **Draw it** makes one picture every few seconds, as the video will look.
- A note you leave shows under its scene. When your agent has dealt with it, the note is struck through with its
  reply under it, and the scene is marked **Updated**.
- If a yellow box says there are things to fix before this can be approved, ask your agent to fix them. The page
  updates when it saves.
- After you approve, **Withdraw approval** takes it back. If your agent changes the storyboard after you approved it,
  the page asks you again.

**On the Review the video tab** (after the video is made)

- A note is about the section the video is paused in. For an exact stretch, press **Start here** and **End here**, or
  drag on the timeline's ruler. **Whole section** goes back.
- Next to **Add note**, choose what kind of note it is: **Change**, **Cut**, **Keep** or **Question**.
  **Add screenshot** attaches a picture of the moment on screen.
- **Fix now** saves the note and copies a request for just that part; paste it into your agent's chat and keep
  reviewing. **Apply now** on a saved note does the same. **Make a new version** covers all your open notes at once.
- When your agent is done with a note it replies on the note. Press **Not right yet: reopen** if it is not, or
  **Mark as done** to close one yourself.
- Keys: Space plays, ← → move one frame (with Shift, one second), ↑ ↓ move between sections, M writes a note, L loops,
  Esc clears the range.
- For a talking video, **Changes made** lists each change with an **Undo** button.
- After **Finish video ✓** the video is kept as it is. **Reopen video** lets you change it again.

**On the Details tab**: **What was made** (every result, with **Download the video** and **Open the quality sheet**),
**Your files** (add a recording of you talking, pictures or clips, or a voiceover yourself, then tell your agent what
they are), **All notes**, **Scene by scene**, **Storyboard file**, and **Earlier storyboards**, where **Restore** brings an older
storyboard back.

## Themes and your own themes

The **Library** page shows every theme. Open one to play its pieces, effects, transitions, captions and fonts; the
filter box searches the whole theme. To use a theme, name it to your agent: *"in the glass theme"*.

To make a theme of your own:

1. On the **Library** page press **New theme**.
2. Give it a **Name**. The **Id** is what your agent calls it; it cannot be changed later.
3. Under **Start from**, pick a built-in theme. Your theme keeps its pieces, effects and transitions. Themes marked
   **takes your colours** repaint their own pieces in your colours; the others change shared pieces, fonts and the
   frame only.
4. Set your colours under **Look** and **Palette**, then press **Create theme**.
5. On your theme's page, the **Your fonts** card (**Your fonts and pieces** where pieces are allowed) adds a font file (.ttf, .otf or .woff2): choose the **File**, type its
   **Font family** and press **Add**. Then press **Edit** and name that family in the theme's look.

Your themes are listed under **Your themes** with a **Yours** label. Then say *"make it in my <id> theme"*.

Your agent can do all of this for you: *"make me a theme from minimal with my colours #111111 and #ff5a36 and the Sora
font"*. It can also write new pieces (a graphic of your own) into your theme: *"add a card to my theme that shows my
podcast cover"*.

## Voices

A talking video uses your own voice from your recording. A video from a script needs a voice. Choose it on
**Connect and settings**, under **Sound and captions** → **Voice**, then **Save settings**:

- **Built-in voice**: free, and the default.
- **My own recording**: you read the script aloud, give your agent the recording (*"use ~/Downloads/voice.m4a as the
  voiceover"*), and the service cuts it to the script.
- **ElevenLabs (your own key)**: a paid voice. On the same page, in the **ElevenLabs voice** card, paste your key and
  press **Save key**. It is billed to your ElevenLabs account. Only the last four characters of the key are shown
  afterwards; **Remove** deletes it.

**Voice loudness (LUFS)** on the same page is how loud the voice is made in every video (-14 suits most apps).

## Music

No music is included. Add tracks you have the right to use: on **Connect and settings**, in the **Music** card, press
**Choose a track** (an .mp3, .wav or .m4a file, up to 40 MB), give it a **Name**, optionally say where it kicks in
under **Main beat at (seconds)**, and press **Add music**. Then ask your agent: *"put my summer track under the voice"*.

## Writing and posting skills, and the Brand Studio

Your agent has these skills. You do not install anything; just say something like:

| Skill | Say something like |
| --- | --- |
| automate-instagram, automate-facebook | "Automate my Instagram." The easiest start if this is all new to you: your agent walks you through it one small step at a time and does the work. Your brand brief, an opening line, the video, the caption, scheduling it through Blotato, and an automatic message to everyone who comments your keyword. |
| automate-youtube, automate-linkedin | "Automate my YouTube." The same walk, ending with the video scheduled. |
| automate-twitter | "Automate my Twitter." The same walk for written posts: no video. |
| content-coach | "I don't know what to post." The front door: runs the others. |
| brand-brief | "Set up my brand." One-time: your business, customer, call to action and voice. |
| post-writer | "Write me a post about X for Instagram." |
| post-grader | "Is this post any good?" Scores a draft and lists the top 3 fixes. |
| viral-hooks | "Give me a hook for X." 100 proven hook frameworks. |
| repurpose | "Turn this blog post into a week of content." |
| reverse-engineer | "Reverse engineer this video." Drop a video or image into the chat: it breaks down the hook and the style, frame by frame. |
| post-scheduler | "Schedule this to LinkedIn." Posts through Blotato. |
| personal-brand-os | "Schedule my week." Plans a week of posts from your brand brief, draws the carousels and makes the videos. You watch it in the Brand Studio. |
| generate | AI-generated clips through kie.ai (a paid service). This one runs on your own computer with your own key. For videos made free by the service, just ask for a video. |

The **Brand Studio** page shows what your agent planned and lets you choose your defaults. Its buttons that ask for
work (**Schedule my week**, **Ask for a change**, **Redraw this week in it**, **Change the style**, **Make a variation**)
copy a request: paste it into your agent's chat.

- **Weekly board**: each post of the week with its date, platform, goal, slides or video, **Spoken script** and
  **Caption** (each with **Copy**). **Schedule …'s post** asks your agent to schedule it through Blotato.
- **Carousel styles**: the looks your carousels are drawn in. **Add a style from references** asks your agent to save a
  style from a few screenshots you like. **Set as default** picks the one every carousel uses.
- **Video styles**: your default video style, your own styles and the themes. **Set as default** makes your videos use
  that style. **Add a style from a reference reel** asks your agent to measure a reel into a style of your own.
  **Edit a clip in this style** asks for a video in it.

Press **Refresh** if your agent has just written something and you do not see it yet. **Add files** puts reference
screenshots or reels, raw clips of you and your avatar or logo into the workspace for your agent to work from.

## What's inside

**Prompt-based video editor.** Watch the video, pause anywhere, type what should change: the **Review the video** tab.

**D3.js charts and diagrams**, **Three.js 3D scenes** and **2D animations**: bar and line charts, ring gauges, funnels,
dot maps, timelines, plasma orbs, globes, neon terrain, radar sweeps, countdown rings and more. Every one plays in the
**Library**, and the **Gallery** shows finished videos made with them.

## Good to know

- **Free by default.** The voice, transcription and effects run on the service at no cost. Paid voices (ElevenLabs)
  are used only with your own key, and posting is never done without asking you first.
- **Nothing is rendered until you approve the storyboard.** Scene pictures and the live preview need no approval; the
  video does.
- **Only your media leaves your computer**: the clips, pictures, recordings and music you give your agent or add in the
  web app.
- **Every video is checked** before you see it: no text on your face, nothing hidden under TikTok's or Instagram's
  buttons and captions, steady loudness, no frozen or black frames. **Quality sheet** under the video shows the result.
- **Old versions are kept.** On the **Review the video** tab, the **Watching: latest** box lets you watch an earlier
  version; you can finish with that one instead.
- **Browse everything** on the **Library** and **Gallery** pages. It all plays live.

## Your settings

Nothing about you is written into the code. Your settings are kept with your account, in two parts:

| Part | What it holds |
| --- | --- |
| Your settings | Who you are and how you like your videos. Fill them in on **Connect and settings** and press **Save settings**, or just tell your agent ("my handle is @…", "make my voice a little louder") and it saves them. |
| Your style | Your look: colours, fonts, captions, grade and tastes learnt from your review notes. Your agent writes it from a reel you like; **Set as default** on a video style in the **Brand Studio** sets it too. |

On **Connect and settings**:

- **You, on screen** (**Name**, **Handle**, **Role**, **Brand**, **Comment keyword**) fills in every graphic that shows
  a person: the name plate, the Instagram comment-to-DM card, the end card's "Comment …" line. A storyboard can still
  override any of them for one video.
- **Voice loudness (LUFS)** is how loud your voice is made in every video (default −14 LUFS).
- **Lowest caption line** is where you like the caption line, in pixels from the top, of 1920.
- **Voice** is the voice for videos from a script (see Voices above).

Only the values that differ from the defaults are stored. This is what your agent sees:

```json
{
  "me": {"name": "Alex Rivera", "handle": "alexmakes", "role": "Founder · Example Co", "keyword": "GUIDE"},
  "audio": {"voiceLufs": -13}
}
```

How far under your voice the music and sound effects sit is under **The mix** on the same page (music level, how far it
dips under speech, sound effects level, the peak limit). The defaults suit most videos; you can also just ask your agent
(*"make the music quieter in all my videos"*).

Not available in the hosted service: `style.cookiesBrowser` (the service never uses your browser's Instagram login), and
`CONTENTSKILLS_SETTINGS` for a different settings file for one command (there are no commands; ask your agent to
override a value in one video's storyboard instead).

## Windows, macOS and Linux

Setup needs three things: Node 22 or newer, FFmpeg and uv. No Docker. **Set me up** checks for them, installs what
it can, and tells you in plain words what is missing.

The first setup downloads a few gigabytes and takes a while. If you are short on disk space or only want videos from a
script, say *"set me up, the lite way"*: it is about 1 GB instead of 2.5 GB and leaves out editing your own footage.

**Windows**

- Use the Claude desktop app's **Code** tab, or another coding agent, with this folder open.
- If "Set me up" can't install a tool on its own, open **PowerShell** and run:
  `winget install OpenJS.NodeJS.LTS Gyan.FFmpeg astral-sh.uv`, then close and reopen the Claude app and say **Set me up** again.
- On Windows on ARM (Snapdragon laptops), setup installs the x64 Python by itself: the video tools have no ARM builds for Windows.
- Setup asks uv for Python 3.13. On Windows 11, Smart App Control may block a module in a uv-managed Python installation, or the Python launcher itself, if Windows cannot verify its publisher. The voice import check can still pass because it tests only the packages used for narration, so setup also checks that Python starts and loads those modules, in a new environment and in one that already exists, and stops with a message that names Smart App Control. If Windows reports a block, pause setup, keep your security protections enabled and note the blocked filename from the Windows Code Integrity log when reporting the issue.

**macOS**

- Use the Claude desktop app's **Code** tab, or another coding agent, with this folder open.
- If "Set me up" can't install a tool on its own, install [Homebrew](https://brew.sh) first, then open **Terminal** and run:
  `brew install node ffmpeg uv`, then close and reopen the Claude app and say **Set me up** again.
- **Intel Macs:** Homebrew stopped building packages for Intel Macs in September 2026 and drops them in 2027
  ([support tiers](https://docs.brew.sh/Support-Tiers)), so skip it. Install Node with the macOS installer from
  [nodejs.org](https://nodejs.org), uv with `curl -LsSf https://astral.sh/uv/install.sh | sh`, and the static Intel builds of
  both `ffmpeg` and `ffprobe` from [evermeet.cx](https://evermeet.cx/ffmpeg/) (the macOS builds
  [ffmpeg.org](https://ffmpeg.org/download.html#build-mac) links to; they are two separate downloads), copied into a folder
  on your PATH. Check each download against the `.sig` signature published beside it first: the signing key's fingerprint
  is `20F6 EA3E 0CFD 6B4C 5344 7A73 476C 4B61 1A66 0874`.
  Not sure which Mac you have? Open the Apple menu and choose **About This Mac**: it says **Processor** on Intel and
  **Chip** on Apple silicon. In Terminal, `uname -m` prints `x86_64` on Intel and `arm64` on Apple silicon.
- Check that `node --version` prints 22 or newer.

**Linux**

- There is no Claude desktop app for Linux. Use Claude Code in the terminal instead: install it with
  `curl -fsSL https://claude.ai/install.sh | bash`, then go into this folder (`cd` to it), type `claude` and say **Set me up**.
- If a tool is missing, install it with your package manager, e.g. on Ubuntu: `sudo apt install ffmpeg nodejs`
  (Node must be version 22 or newer) and `curl -LsSf https://astral.sh/uv/install.sh | sh`.
- The smooth shader transitions need OpenGL, which every desktop has. On a server without a screen, ask your agent to
  use other transitions.
