# Platform Playbooks, Hook Formulas & Anti-AI-Slop Rules

Use these rules during **Mode 2 (Plan)**, **Mode 3 (Write)**, and **Mode 5 (Pre-Publish Check)** so every post feels written by a sharp human — never copy-pasted AI filler.

---

## 1. Proven Hook Patterns (Pick One Per Post — Vary Across the Week)

The opening line does 50%+ of the work. Never open with a warm-up sentence.

1. **The Contrarian Flip** *(pull directly from `Strong Opinion / Wedge`)*
   - Pattern: *"Most [industry people] think X. Here's why that keeps you stuck."*
   - Example: *"Stop buying $800 ergonomic chairs. Your lower back still hurts because of what you do between calls."*
2. **The Receipts / Specific Number**
   - Pattern: *"I tested [N] [things] over [time]. Only [small N] worked."*
   - Example: *"I tracked 47 desk workers' back pain for 30 days. One 2-minute habit beat every gadget."*
3. **The Parallel Contrast**
   - Pattern: *"[Group A] focuses on X. [Group B] focuses on Y."*
4. **The Vulnerable Confession**
   - Pattern: *"I made [specific embarrassing mistake] for [time]. Here's what fixed it."*
5. **The Customer Transformation** *(pull from `Real Stories & Proof`)*
   - Pattern: *"[Name] dealt with [specific pain] for [duration]. [Small change] fixed it in [timeframe]."*
6. **The Common Mistake Callout**
   - Pattern: *"If you're doing [common habit], stop — it's making [problem] worse."*
7. **The Direct Question**
   - Pattern: *"What's the first thing you'd change if [pain] disappeared this week?"*

---

## 2. Platform-Native Formatting Rules

Adapt length, rhythm, hashtags, and CTAs natively for each platform:

### Instagram (Carousel or Reel)
- **Carousel:** 5–7 crisp slides.
  - Slide 1: Bold 6–10 word hook + visual cue (must stop a thumb scroll).
  - Slides 2–5: One punchy point per slide (under 25 words per slide; no walls of text).
  - Final Slide: Clear single CTA (*"Save this for 3 PM"* or *"Comment `KEYWORD` for the free guide"*).
- **Caption:** Strong opening line before the fold (~125 chars), short skimmable lines, clear CTA.
- **Hashtags:** 3–5 niche-relevant hashtags at the bottom.
- **Hard requirement:** Media (`mediaUrls`) is **mandatory** for Instagram publishing.

### LinkedIn
- **Length:** 900–1,500 characters (sweet spot for skimmability + dwell time).
- **Opening:** Hook in the first 2 lines (~140 characters before *"...see more"*).
- **Body:** One core idea per post. Short 1–2 sentence paragraphs with generous line breaks. Concrete story, receipt, or tactical checklist.
- **CTA:** End with a genuine comment-driving question or keyword CTA.
- **Hard rules:** **Zero external links** in the main post body (put links in a follow-up comment or DM). **0 hashtags** (clean editorial look performs better).

### X (Twitter) — Single Post or Short Thread
- **Single Post:** Under 280 characters. One sharp take, receipt, or contrast.
- **Thread:** 4–6 tweets.
  - Tweet 1: Standalone hook + curiosity gap (under 240 chars).
  - Tweets 2–5: One tight point per tweet (under 260 chars each).
  - Final Tweet: Short takeaway + CTA.
- **Hashtags:** **0 hashtags.**

### TikTok / YouTube Shorts / Instagram Reels (30–45s Spoken Script)
- **Length:** 75–120 spoken words (30–45 seconds at natural pace).
- **Structure:**
  - `0:00–0:03` **Visual + Spoken Hook:** Immediate pattern interrupt — no *"Hey guys, welcome back!"*
  - `0:03–0:30` **Value / Story:** 2–3 concrete steps or one vivid before/after story. Short spoken sentences.
  - `0:30–0:40` **Single CTA:** Comment a keyword, follow for Part 2, or grab the link.
- **Hashtags:** Max 3–5 on TikTok; title under 100 chars on YouTube Shorts.

### Threads / Bluesky / Facebook
- **Threads:** Conversational, under 500 chars, 0 hashtags, ends with a question.
- **Bluesky:** Strict **300-character limit**, 0 hashtags.
- **Facebook:** Story-first, conversational, 0 hashtags (requires `pageId` when scheduling via Blotato).

---

## 3. Anti-AI-Slop Filter & Pre-Publish Checklist

Run this check on every post before saving `post.md` AND again before **Mode 5 (`Schedule it`)**:

- [ ] **No robotic openers:** Cut *"In today's fast-paced world," "Let's dive in," "Here's the truth," "Game-changer," "Unlock your potential," "Imagine a world where."*
- [ ] **No AI vocabulary clutter:** Avoid *"delve," "testament," "landscape," "tapestry," "elevate," "leverage," "streamline," "synergy," "masterclass."*
- [ ] **No em-dash spam:** Use periods, commas, or line breaks instead of chaining `—` in every paragraph. (Target 0 em dashes in final social posts.)
- [ ] **No weak filler words:** Cut unnecessary *"really," "very," "just," "basically," "literally," "actually."*
- [ ] **Active voice & contractions:** Use *"don't," "won't," "you're," "it's"* so it reads like a human talking.
- [ ] **Concrete specifics:** Every post includes at least one real number, named example, vivid sensory detail, or contrarian opinion from `brand-brief.md`.
- [ ] **Platform hygiene passed:**
  - Character limits respected (X ≤ 280/tweet, Bluesky ≤ 300, YouTube title ≤ 100)
  - Hashtag counts match platform (0 for X/LinkedIn/Threads/Bluesky/FB; 3–5 for IG; ≤ 5 for TikTok)
  - Instagram has a real media URL before scheduling
  - LinkedIn has zero external links in post body
