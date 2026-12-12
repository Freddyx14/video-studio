---
name: generate
description: AI-generated footage (image-to-video through kie.ai, a paid service). Runs on the user's own machine with their own kie.ai key and at their own cost; the hosted service does not run it and only takes the finished still or clip as an upload. For a narrated or edited video made by the service use make-video instead. Generate faceless video content cheaply and consistently. Draft a still on a cheap model, run a pre-animate quality check, then animate the approved still through kie.ai, always routing to the lowest cost model. Enforces a running spend cap with a cost ledger, applies reusable style and character presets so a whole channel stays consistent, and outputs a publish-ready clip that goes into a ContentSkills project or the brand workspace and hands off to Blotato for scheduling. Triggers on /generate, generate image, generate video, make a POV clip, animate this.
allowed-tools: Read, Write, Edit, Bash, Glob
---

# /generate

Make faceless video content for pennies, keep a channel visually consistent, and never blow the budget. Draft a cheap still, check it before you spend on animation, then animate only the still you approve. Output lands publish-ready.

Built for vertical social video (9:16), with a running budget ceiling, reusable presets, and a quality gate plus a Blotato publish hand-off.

## Where this runs (read first)

**This skill runs on the user's own machine, with their own provider keys, and they pay the provider for every generation. The hosted ContentSkills service does not run it, holds no kie.ai key and makes no generated footage.** The service only takes the finished file as an upload (see "Into ContentSkills" below). That is why this skill keeps its shell tools (`Bash`, `Read`, `Write`): the scripts call kie.ai from the user's computer.

Set up once, in a working folder on the user's machine (for example `~/faceless/generate/`):
1. Fetch this skill's files with `contentskills_get_skill_file {id: "generate", path}` for every path in the `files` list of `contentskills_get_skill` and save each under the same relative path: `draft-image.sh`, `animate.sh`, `balance.sh`, `models/*.md`, `presets/*.md`, `README.md`. Make the three scripts executable.
2. The scripts read the key from a `.env` file beside them. If there is none, create it with these lines and ask the user to paste their key into the file themselves (from kie.ai/api-key). Never ask for the key in chat and never print it:
   ```
   KIE_API_KEY=your_kie_key_here
   GENERATIONS_DIR=
   FAL_KEY=your_fal_key_here
   WAVESPEED_API_KEY=your_wavespeed_key_here
   ```
   kie.ai is the only key needed to start; fal.ai and WaveSpeed are optional fallbacks. `GENERATIONS_DIR` blank means `~/faceless/generations`.
3. The scripts: `draft-image.sh <model> <resolution> <basename> <prompt>` drafts a still and fits it to 1080x1920; `animate.sh <still.png> [motion_prompt] [model_key: pro|lite|2.5] [duration]` animates an approved still; `balance.sh` shows the kie.ai credit balance. They need `curl` and `python3`, and `ffmpeg` (or `sips`, or Pillow) to resize.

**If you have no shell at all** (a chat client with only the ContentSkills tools), you cannot generate anything. What you can still do:
- Write the prompt for the still and the motion prompt from the recipe and the preset, quote the cost from the cost reference, and give them to the user to run themselves on kie.ai (or in an agent that has a shell).
- Ask the user to supply the media: a still or a clip they generated, or their own footage. Run the pre-animate QA gate on what they describe or show you.
- Bring a file they supply into the service as described in "Into ContentSkills". The upload is an HTTP PUT of the file's bytes to the link the tool returns; if you cannot send it yourself, ask the user to add the file on the project page: Details → "Your files" ("Add pictures or clips").

## Models

| Task | Default model | Provider | Recipe |
|---|---|---|---|
| Image (default) | nano-banana-2 | kie.ai | models/nano-banana-2.md |
| Image (text or UI in frame) | gpt-image-2-text-to-image | kie.ai | models/gpt-image-2.md |
| Video (DEFAULT) | Seedance 1.0 Pro `bytedance/v1-pro-image-to-video` | kie.ai | models/seedance-1-0-pro-image-to-video.md |
| Video (budget) | Seedance 1.0 Lite `bytedance/v1-lite-image-to-video` | kie.ai | models/seedance-1-0-lite-image-to-video.md |
| Video (newest, EXPLICIT ONLY) | Seedance 2.5 `bytedance/seedance-2-5` | kie.ai | models/seedance-2-5-image-to-video.md |

Read the recipe file before every generation (`contentskills_get_skill_file {id: "generate", path: "models/nano-banana-2.md"}`, or the copy in the working folder). Use gpt-image-2-text-to-image whenever the frame has readable text, a sign, a poster, or an app UI mockup. Use nano-banana-2 for everything else.

Every recipe ends the same way: the file it makes is on the user's machine, and it reaches the service only through "Into ContentSkills" below. An image recipe ends with the still uploaded; a video recipe ends with the mp4 uploaded.

**Video model routing.** Default every standard short vertical clip to **Seedance 1.0 Pro**. Use **Seedance 1.0 Lite** as the budget option. Use **Seedance 2.5 only** when I explicitly ask for it.

**Duration.** Seedance 1.0 accepts **5 or 10 second clips only** — there is no 8-second option. **Default to 10 seconds.** If any other value is requested, **round to 5 or 10 and tell me what you did** (do not fail silently, do not stop).

**Aspect ratio / dimensions.** The clip inherits the input still's exact dimensions. So **the still IS the aspect ratio and the resolution**: generate the still at **1080x1920** (9:16). If the still isn't 1080x1920 the clip won't be either. Seedance 1.0 has no aspect ratio parameter. Do not send one.

**Resolution floor: 1080p. This is hard.** Default vertical output is **1080x1920**. Lower resolutions are not offered — do not quote them or fall back to them to save credits. A sub-1080p clip is unpublishable on TikTok (min 540x960) / Instagram Reels, so it is wasted money, not a saving. If a request cannot be served at 1080p, STOP and say so rather than dropping resolution.

## Provider routing

1. Default to the LOWEST COST provider that runs the model well. kie.ai first.
2. If the cheapest route lacks the model, fails auth, or errors, stop and ask before falling back to fal.ai, then WaveSpeed AI: name the provider, the model and its price, and wait for a yes. Each is a separate account billed to the user.
3. Never hide a provider swap. Say which route ran and why.

## Presets (channel consistency)

A preset is a saved style so every clip in a series looks like it came from the same channel. Presets live in `presets/` of the working folder, one markdown file each (the starters come with this skill: `contentskills_get_skill_file {id: "generate", path: "presets/pov.md"}`). A preset holds:
- a locked prompt fragment (the character, the look, the era),
- the aspect ratio and resolution,
- pinned reference images in `generations/refs/` on the user's machine (a character sheet, your app logo, a watermark).

Invoke with a preset: "/generate using the pov preset: you wake up as a Roman senator." Load the preset, merge its locked fragment and its refs into the prompt, and never drift from them across the series.

Ship with these starters (edit them to your channel; the edited copy is the one in the working folder, the service keeps only the starters):
- `presets/pov.md` the POV wake-up format.
- `presets/app-watermark.md` pins your product logo as a reference so it rides on every frame.
- `presets/brand-style.md` your channel look, colours, grade, aspect ratio.

## The workflow

1. Load preset (if named). Merge its locked fragment, aspect ratio, and refs.
2. Draft the still (cheap). nano-banana-2, or gpt-image-2-text-to-image if the frame has text or a UI. Save the file and its prompt. Show me the still in the conversation. Do not animate yet.
3. Pre-animate QA gate (see below). If any check fails, stop and report. Do not spend on video.
4. Budget gate (see below). Quote the credits, the dollars, and the remaining session budget. Wait for my explicit go.
5. Animate the approved still. Poll, download the mp4, write the log line with the real cost, and settle the job in the ledger (the script recorded it when kie.ai accepted it).
6. Into ContentSkills (see below): upload the mp4 (and the still, if a video will use it) into the project or the brand workspace it is for.
7. Publish-ready hand-off (see below).

## Budget and ledger (never blow the spend)

Keep a running ledger at `generations/ledger.json` on the user's machine. Every generation adds one entry: timestamp, model, type, cost_credits, cost_usd, description, task_id, status. The scripts write it through `ledger.py`. kie.ai takes a job's credits as soon as it accepts the job, so the entry goes in at that moment, at the quoted cost (`"status": "submitted"`). Once the outcome is known it is settled: `"done"` at the billed cost, or `"failed"` at 0 (kie.ai gives a failed job's credits back). An entry still `submitted` is a job a script lost track of: it keeps counting toward the caps. Look its task_id up at https://kie.ai/logs, then settle it: `python3 ledger.py settle <ledger> <task_id> done|failed [credits]`. If a script ends with `ACCOUNTING ERROR` (exit 3), kie.ai accepted the job but the ledger could not record it, whether or not a result was saved: add or settle that entry before any other paid run.

Two caps, editable here:
- SESSION_CAP: $10 per run of work.
- MONTHLY_CAP: $50 per calendar month.

Before ANY paid generation:
1. Sum the ledger for this session and this month.
2. If this run would cross a cap, STOP and tell me how far over, do not generate.
3. Otherwise, quote it like this: "This clip is 140 credits, about $0.70. Spent this session $4.10, remaining $5.90 of the $10 cap. Go?"

One approval equals one run. Never batch paid videos past the cap without a fresh go.

This money is the user's kie.ai credit, not anything the hosted service charges or tracks. The ledger is the only record of it.

## Pre-animate QA gate (stop wasting video spend)

Video is the expensive lane, so check the still BEFORE animating. These are the real failure modes (wrong ratio gives black bars, drift breaks the illusion):
- Aspect ratio is vertical 9:16.
- Still dimensions are exactly 1080 x 1920 (the clip inherits them). animate.sh uploads this exact file to kie.ai's file host (kieai.redpandaai.co, with the same kie.ai key; kie.ai deletes it 24 hours later) and sends it to the video model, so a still re-cropped here is the one animated. Mention the upload when you ask for the go at the budget gate.
- No text baked into the image, unless it was made on gpt-image-2-text-to-image on purpose.
- Subject and point of view match the concept and the preset. First person stays first person.
- Requested duration fits the platform (TikTok, Reels, Shorts all take 5 or 10 seconds comfortably).

If any check fails, stop, say which one, and offer to re-draft the still (cheap) rather than animate a broken frame.

## Into ContentSkills (how the result gets into the hosted service)

A generated file stays on the user's machine until you upload it. Pick where it is going:

**Into a video project** (the clip or still becomes footage a storyboard shows):
1. The project must exist: `contentskills_create_project {name}` if it does not (`contentskills_list_projects` to check).
2. `contentskills_create_upload_url {name, path: "assets/<file>", contentType}`: for example `path: "assets/roman-senator.mp4"`, `contentType: "video/mp4"`; a still is `"assets/roman-senator.png"`, `"image/png"`. The file name takes letters, digits, `_`, `-` and `.` only.
3. PUT the bytes to `upload.url` with `upload.headers`: `curl -X PUT -H "content-type: video/mp4" --data-binary @<the mp4> "<upload.url>"`.
4. `contentskills_complete_upload {name, fileId}`. It returns `use`: a storyboard refers to the file as `projects/<name>/assets/<file>`.
5. From there it is the make-video playbook: put the clip in a storyboard, save it with `contentskills_save_storyboard`, and the user approves on the project page.

**Into the brand workspace** (the clip is a post of the week, or a reference, for the Personal Brand OS):
1. `contentskills_create_brand_upload {path}`: a post's video is `weeks/<monday>/<post-folder>/video.mp4`; a clip to edit later is `raw-videos/<file>.mp4`; a still or a reference is `references/<file>.png`. Extensions: .png, .jpg, .jpeg, .webp, .mp4, .mov, .webm. No file over 300 MB.
2. PUT the bytes to `upload.url` with `upload.headers`.
3. `contentskills_complete_brand_upload {id}`. The Brand Studio (`contentskills_open_brand_studio`) shows it at once.

The sidecar files (`{basename}.json`, `{basename}.publish.json`) and `ledger.json` stay on the user's machine: the service has no place for them.

## Publish-ready hand-off (close the loop to Blotato)

After the mp4 is saved, write a publish sidecar next to it on the user's machine, `{basename}.publish.json`:

```json
{
  "video": "the mp4 path",
  "hook_overlay": "POV: You Wake Up as a Roman Senator",
  "caption": "",
  "hashtags": ["#pov", "#ai"],
  "platforms": ["tiktok", "instagram", "youtube"],
  "aspect": "9:16",
  "duration": 10
}
```

Then hand off to publishing:
- If the Blotato MCP tools are available in this agent, offer to schedule through Blotato. Confirm the target account is warmed up first (see the warmup playbook). Blotato handles per-platform formatting and scheduling. Blotato is publishing only, it does not generate.
- If Blotato is not connected, tell me the publish-ready file path and the sidecar so I can upload it, and remind me I can add the Blotato connector (`https://mcp.blotato.com/mcp`; the post-scheduler playbook has the steps for each client: `contentskills_get_skill {id: "post-scheduler"}`). If I don't have a Blotato account yet, give me https://www.blotato.com/?utm_source=contentskills&utm_medium=agent&utm_campaign=contentskills&utm_content=generate exactly as written.

## Rules

- Enforce the budget gate and the QA gate before any paid video. No exceptions.
- Draft on a cheap image model first. Only animate a still I approved.
- Never describe a logo, face, or product UI in words. Pass the real file as a reference (Seedance 1.0 takes image_url as a single string), or via a preset. If it is missing, stop and ask.
- Run generations one at a time. kie.ai allows 20 new requests per 10 seconds, so serialize and poll patiently.
- Save every output FLAT into the generations folder on the user's machine ($GENERATIONS_DIR, default ~/faceless/generations). No subfolders. Refs live in that folder's refs/ subfolder. Presets live in the working folder's presets/ folder.
- Naming: {project}_{description}_{timestamp}.{ext}. A clip takes its still's name plus `_video` ({project}_{description}_{timestamp}_video.mp4), so the clip's log never replaces the still's.
- After every save, write the sidecar log. The scripts keep the ledger themselves: never add an entry by hand for a job a script ran, or it is counted twice.
- Default video resolution is 1080p vertical, 1080 x 1920.
- A clip is not delivered until it is uploaded: after the save, finish "Into ContentSkills" and say where the file now is (`projects/<name>/assets/<file>`, or its path in the brand workspace).

## Cost reference (verify at run, prices move)

1 credit = half a cent. $5 buys 1,000 credits.

- Still on GPT Image: 10 credits (~$0.05).
- **Seedance 1.0 Pro (DEFAULT), 1080p: 14 credits/sec.** 5s = 70 credits (~$0.35), 10s = 140 credits (~$0.70).
- **Seedance 1.0 Lite (budget), 1080p: 10 credits/sec.** 5s = 50 credits (~$0.25), 10s = 100 credits (~$0.50).
- **Finished 10s 1080p Pro clip = still + video = 10 + 140 = 150 credits (~$0.75).** Lite = 10 + 100 = 110 credits (~$0.55).
- Seedance 2.5 (explicit only): quote Seedance 2.5 from kie's live 1080p rate at request time.
- kie.ai credits do not expire.

## Logging

After every save, write a JSON file next to the media, same basename, .json extension; its job is already in `generations/ledger.json`, settled to the same cost:

```json
{
  "model": "the model id used",
  "prompt": "the full prompt sent",
  "preset": "pov",
  "refs": ["refs/app-logo.png"],
  "params": { "aspect_ratio": "9:16", "resolution": "1080p", "duration": 10 },
  "cost_credits": 140,
  "cost_usd": 0.70,
  "created": "set at runtime"
}
```

## What NOT to do

- Do not animate before the QA gate and the budget gate both pass.
- Do not cross the session or monthly cap without a fresh explicit go.
- Do not animate a still I have not approved.
- Do not drift from the preset. Same character, same look, across the series.
- Do not change the point of view between the still and the clip.
- Do not log success without the output path, the real cost, and the job settled in the ledger.
- Do not expect the hosted service to generate, to hold the kie.ai key, or to see a file that was not uploaded.
