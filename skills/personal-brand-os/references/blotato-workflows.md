> **Video Studio has no Brand Studio page.** Wherever this playbook says to open the Studio or share its link, call
> `contentskills_get_brand_studio` and show the week, the styles or the slides in the conversation instead. Where it says
> the user clicks **Set as default**, ask which one they want and call `contentskills_set_default_style`.

# Blotato MCP Workflows & Tool Reference

This reference maps every Blotato-powered step in `personal-brand-os` to the hosted Blotato MCP tools (`https://mcp.blotato.com/mcp`). Scheduling, Comment-to-DM and analytics stay with the Blotato connector; ContentSkills keeps the week's files (read and written with the `contentskills_*` brand workspace tools) and does not post anything.

> **Beginner Rule:** Keep tool names (`blotato_*`, `contentskills_*`) behind the scenes. Always report results to the user in plain, friendly language — never dump raw JSON or expose API keys.

---

## 1. Graceful Connection Check & Multi-Agent Setup Guide

Before any Blotato step, check whether Blotato MCP tools are available (start with `blotato_get_user` or `blotato_list_accounts`).

### If Blotato MCP IS NOT connected
Never show a scary error or stack trace, and **never ask the user to paste an API key into chat**. Deliver the work first (`calendar.md`, `post.md`, rendered slides/video, all visible in the Brand Studio), then guide them through the one-time connection matching their agent (full step-by-step instructions also live in the `post-scheduler` skill: `contentskills_get_skill {id: "post-scheduler"}`):

- **No Blotato account yet:** give them https://www.blotato.com/?utm_source=contentskills&utm_medium=agent&utm_campaign=contentskills&utm_content=personal-brand-os exactly as written (it tells Blotato they came from ContentSkills), then continue below.
- **Claude.ai / Claude Desktop / Claude Cowork (OAuth):** Customize → Connectors → `+` → Add custom connector → `https://mcp.blotato.com/mcp` → Connect.
- **Claude Code (Terminal):** `claude mcp add --transport http Blotato https://mcp.blotato.com/mcp`, then `/mcp` → `Blotato > Authenticate`.
- **Antigravity, Cursor, Codex, Gemini CLI & API-key clients:** Grab your API key from **my.blotato.com → Settings → API** (include any trailing `=`), add it in your client's MCP settings (`https://help.blotato.com/api/mcp/setup`), and restart if prompted.

Then come back and type **`Check my Blotato connection`**.

### If user types `Check my Blotato connection`
Call:
1. `blotato_get_user` — confirm account active
2. `blotato_list_accounts` — list connected platforms & account names
3. `blotato_get_credits` — check remaining AI credits

Display a clean 3-line summary: Connection (`Connected ✓`), Connected Accounts (grouped by platform), and AI Credits available. Never print the API key.

---

## 2. Research, Link Extraction & Top Winners (Mode 2)

### Pull past winners (when account has history)
1. Call `blotato_list_accounts` to see which platforms are connected.
2. Call `blotato_list_top_posts` (last 30 days) to identify which formats and topics performed best.
3. If zero posts exist yet (Day-0 account), skip quietly and build from the brand brief (`contentskills_get_brand_brief`).

### Repurpose a URL or mine a topic (`blotato_create_source`)
When the user pastes a link or asks to research a topic:
1. Call `blotato_create_source` with the matching `sourceType`:
   - `youtube`, `tiktok`, `twitter`, `article`, `pdf`, `audio`, `text`, or `perplexity-query` (for live trend/news research).
2. If the response returns a pending source `id`, poll `blotato_get_source_status` until `completed`.
3. Extract the 3–5 sharpest facts, quotes, or contrarian angles and translate them through the brand brief before drafting.

---

## 3. Credit-Gated Visual Templates (Mode 3)

**HARD SAFETY RULE:** Never spend Blotato AI credits without checking the balance and getting user confirmation first.

1. Call `blotato_get_credits`.
2. Report remaining credits clearly in chat and ask: *"You have **X credits** available. Want me to generate the carousel/visual for [Day]?"*
3. Wait for explicit confirmation.
4. Call `blotato_list_design_templates` to find a matching template and inspect its exact `templateId` and required inputs.
5. Call `blotato_create_design` with the validated `templateId`, `inputs` / `prompt`, and `render: true`.
6. Poll `blotato_get_design_status` (every ~15 seconds) until `status` is `done`.
7. Extract the returned `imageUrls` or `mediaUrl`, save them onto that day's `**Media:**` line in `weeks/YYYY-MM-DD/<day-folder>/post.md` (`contentskills_write_brand_file`), and share clickable links for review. To show them on the Weekly board as well, upload each image into the post folder as `slide-01.png` … (`contentskills_create_brand_upload`, PUT the bytes, `contentskills_complete_brand_upload`).

---

## 4. Handing Carousels (PNGs) & Videos (MP4s) to Blotato Before Scheduling

The slides and videos of a post are kept by the ContentSkills service, in the post folder of the brand workspace (`weeks/YYYY-MM-DD/<day-folder>/slide-01.png` … `slide-NN.png` or `weeks/YYYY-MM-DD/<day-folder>/video.mp4`). Nothing is on the user's machine:
1. Call `contentskills_list_brand_files {prefix: "weeks/YYYY-MM-DD/<day-folder>"}`. Each file comes with a `url` that reads it for one hour.
2. That link expires long before a scheduled post is published, so never pass it to `blotato_create_post`. For each image or video in order (`slide-01.png` → `slide-NN.png`, or `video.mp4`), call `blotato_upload_media {url}` (one file per call): Blotato copies the file and returns its own hosted media URL.
3. If Blotato cannot reach the link (a self-hosted ContentSkills on `localhost`), fetch the bytes yourself, call `blotato_create_presigned_upload_url {filename}` and PUT them to the `presignedUrl`; use the `publicUrl` it returned.
4. Preserve exact slide ordering in `mediaUrls` (`[slide1Url, slide2Url, ...]`) when calling `blotato_create_post`.
5. After scheduling succeeds, update `**Status:** Scheduled ✓` in that day's `post.md` and `weeks/YYYY-MM-DD/calendar.md` with `contentskills_write_brand_file` (the Brand Studio shows it on Refresh).

---

## 5. Approval-Gated Multi-Platform Scheduling (Mode 5)

**HARD SAFETY RULE:** Always show the complete approval table — **explicitly naming the connected Blotato account handle** so you never post a brand's content to the wrong account — and wait for explicit `yes` before calling `blotato_create_post`. Always schedule; never post immediately unless explicitly asked.

1. Call `blotato_list_accounts` to map each platform to its exact `accountId` (and subaccount `pageId` for Facebook or `boardId` via `blotato_list_pinterest_boards` for Pinterest).
2. For each approved post, call `blotato_create_post`:
   - `accountId`: exact connected account ID
   - `platform`: `instagram`, `tiktok`, `linkedin`, `twitter`, `youtube`, `facebook`, `threads`, `bluesky`, or `pinterest`
   - `text`: final pre-checked post copy
   - `mediaUrls`: array of hosted URLs (`[]` for text-only platforms; **required** for Instagram)
   - Scheduling: default `useNextFreeSlot: true`, or explicit ISO `scheduledTime` if user chose specific days/times
   - Platform-specific required fields when applicable:
     - **Facebook:** `pageId`
     - **TikTok:** `privacyLevel` (`PUBLIC_TO_EVERYONE` | `MUTUAL_FOLLOW_FRIENDS` | `SELF_ONLY`), `disableDuet`, `disableComment`, `disableStitch`
     - **YouTube:** `title` (≤ 100 chars), `privacyStatus` (`public` | `unlisted` | `private`)
     - **Pinterest:** `boardId`
3. Verify each created post with `blotato_get_post_status`.
4. Return a clean confirmation table (`Day | Platform | Account | Scheduled Time | Status | Post ID`).

---

## 6. Optional Comment-to-DM Lead Capture (Mode 5 Follow-Up)

After scheduling a lead-capture post on **Instagram** or **Facebook**:
1. Offer one optional yes/no prompt: *"Want me to turn on a Comment-to-DM auto-reply for **`<KEYWORD>`** so commenters automatically receive your guide/link?"*
2. If the user confirms:
   - Confirm 3 details: **Trigger Keyword** (e.g. `STRETCH`), **DM Message** (short, warm, human), and **Destination Link**.
   - Create the automation with `blotato_create_automation` (matching the connected IG/FB account).
   - Confirm in plain English that the auto-DM is active.

---

## 7. Weekly Analytics Coach Loop (Mode 6)

When the user asks **`How did I do`** or **`Weekly review`**:
1. Call `blotato_list_top_posts` (last 7–30 days) and `blotato_get_post_analytics` on recent published posts.
2. If zero published posts exist yet, handle warmly (Day-0 message) and offer to show [references/sample-review.md](sample-review.md).
3. Group results into:
   - **Top 2–3 Winners** (metric + *why* it worked: hook pattern, format, pillar)
   - **Bottom 2–3 Posts** (what underperformed + what to drop)
   - **Next Week Adjustments** (exact ratio/topic changes)
4. Save to `weeks/YYYY-MM-DD/review.md` (`contentskills_write_brand_file`) AND append a short dated summary to `## What's Working` in the brand brief (`contentskills_get_brand_brief`, add the summary, then `contentskills_save_brand_brief` with the whole brief).
