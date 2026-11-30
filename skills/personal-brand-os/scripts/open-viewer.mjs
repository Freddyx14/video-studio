#!/usr/bin/env node
/**
 * Live 3-Board Studio Server for Personal Brand OS.
 * Serves ONE live local web app on http://localhost:4610 with 3 tabs:
 *   1. Weekly Board    (#week)      — Dated weeks (Nov 30 – Dec 6, 2026), active default styles, 7-day posts, carousel slider & MP4 player
 *   2. Carousel Styles (#carousels) — Saved styles in style/carousels/ + 3 starters, each with slide slider & instructions.md
 *   3. Video Styles    (#videos)    — Live Active Default spotlight card + custom styles + Sabrina's 13 themes + 1-click Video Editor (?theme=...)
 *
 * ZERO .html files are created inside the user's brand folder. Zero npm dependencies.
 *
 * Usage:
 *   node open-viewer.mjs --root /path/to/my-brand [--tab week|carousels|videos] [--restart] [--no-open]
 */

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const STUDIO_VERSION = "2.4.0";
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_UI_PATH = path.join(SCRIPT_DIR, "studio-ui.html");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".md": "text/plain; charset=utf-8"
};

const BUILTIN_CAROUSEL_META = {
  "editorial-paper": { label: "Editorial Paper", accent: "#D95D39" },
  "dark-neon": { label: "Dark Neon", accent: "#38BDF8" },
  "bold-creator": { label: "Bold Creator", accent: "#FFD23F" }
};
const BUILTIN_CAROUSEL_IDS = new Set(Object.keys(BUILTIN_CAROUSEL_META));

const SABRINA_VIDEO_THEMES = [
  {
    id: "editorial",
    label: "Editorial",
    vibe: "Magazine-page daylight canvas, refined serif headlines, hairline dividers, calm pacing.",
    bestWith: "Warm Editorial / Editorial Paper",
    colors: { paper: "#FAF7F2", ink: "#18181B", accent: "#D95D39", accent2: "#2A9D8F" },
    fonts: { display: "Georgia", text: "Inter" },
    captions: { font: "Montserrat", weight: 700, size: 6.2, case: "none", color: "#FAF7F2", words: 3, bg: "#18181B" },
    pace: { cutsPerSecond: 0.4, medianShot: 2.0, textOnScreen: 0.5 },
    instructions: [
      "# Editorial — Video Style Instructions",
      "- Base Theme: Built-in `editorial` theme in blotato/contentskills.",
      "- Look & Feel: Daylight magazine aesthetic, refined serif title cards, clean hairline dividers.",
      "- Pacing: Calm, confident ~2.0s median shot cadence — trim dead air without frantic jump cuts.",
      "- Captions: Crisp 3-word boxed lower-thirds with subtle accent highlight on emphasis words.",
      "- Best For: Founders, coaches, and thoughtful teaching reels."
    ].join("\n")
  },
  {
    id: "minimal",
    label: "Minimal",
    vibe: "Quiet near-black canvas, one visual focal point, one crisp line of text at a time.",
    bestWith: "Editorial Paper / Dark Neon",
    colors: { paper: "#0D0E12", ink: "#F4F4F6", accent: "#E5E7EB", accent2: "#9CA3AF" },
    fonts: { display: "Inter", text: "Inter" },
    captions: { font: "Inter", weight: 600, size: 5.8, case: "none", color: "#FFFFFF", words: 3, bg: "#0D0E12" },
    pace: { cutsPerSecond: 0.35, medianShot: 2.4, textOnScreen: 0.4 },
    instructions: [
      "# Minimal — Video Style Instructions",
      "- Base Theme: Built-in `minimal` theme in blotato/contentskills.",
      "- Look & Feel: Quiet near-black negative space, one focal object or thought per beat, zero visual noise.",
      "- Pacing: Deliberate ~2.4s median shot rhythm so the message lands with authority.",
      "- Captions: Clean white lower-third lines (3 words max), ultra-subtle opacity box, no flashy effects.",
      "- Best For: High-trust essays, calm founder perspectives, and luxury/minimal brands."
    ].join("\n")
  },
  {
    id: "modern",
    label: "Modern",
    vibe: "Fast charcoal opener, bold sans-serif kinetic typography, crisp high-retention default.",
    bestWith: "Dark Neon / Bold Creator",
    colors: { paper: "#11131A", ink: "#FFFFFF", accent: "#38BDF8", accent2: "#22C55E" },
    fonts: { display: "Montserrat", text: "Inter" },
    captions: { font: "Montserrat", weight: 800, size: 6.6, case: "none", color: "#FFFFFF", words: 3, bg: "#11131A" },
    pace: { cutsPerSecond: 0.55, medianShot: 1.7, textOnScreen: 0.6 },
    instructions: [
      "# Modern — Video Style Instructions",
      "- Base Theme: Built-in `modern` theme in blotato/contentskills.",
      "- Look & Feel: Charcoal studio base, bold kinetic hook opener, crisp motion callouts.",
      "- Pacing: Punchy ~1.7s average shot pace with snappy dead-air removal for high retention.",
      "- Captions: High-contrast 3-word bold Montserrat captions with bright cyan emphasis pops.",
      "- Best For: Fast tutorials, creator playbooks, and viral hook-driven Shorts/TikToks."
    ].join("\n")
  },
  {
    id: "glass",
    label: "Glass",
    vibe: "Frosted translucent glass cards, rounded UI overlays, clean modern SaaS/creator feel.",
    bestWith: "Dark Neon",
    colors: { paper: "#101624", ink: "#F8FAFC", accent: "#60A5FA", accent2: "#38BDF8" },
    fonts: { display: "Inter", text: "Inter" },
    captions: { font: "Inter", weight: 700, size: 6.2, case: "none", color: "#F8FAFC", words: 3, bg: "#101624" },
    pace: { cutsPerSecond: 0.45, medianShot: 1.9, textOnScreen: 0.55 },
    instructions: [
      "# Glass — Video Style Instructions",
      "- Base Theme: Built-in `glass` theme in blotato/contentskills.",
      "- Look & Feel: Frosted translucent glassmorphic cards, soft rounded UI badges, subtle glow borders.",
      "- Pacing: Smooth ~1.9s rhythm with ease-out card transitions whenever citing stats or steps.",
      "- Captions: Clean semi-translucent frosted caption pill with luminous blue word highlights.",
      "- Best For: AI workflows, product demos, software builders, and modern educational reels."
    ].join("\n")
  },
  {
    id: "futuristic",
    label: "Futuristic",
    vibe: "Sci-fi cyan line-work, HUD corner brackets, crisp monospace readouts for tech & AI.",
    bestWith: "Dark Neon",
    colors: { paper: "#080D14", ink: "#E0F2FE", accent: "#22D3EE", accent2: "#818CF8" },
    fonts: { display: "Inter", text: "Inter" },
    captions: { font: "Montserrat", weight: 800, size: 6.2, case: "upper", color: "#E0F2FE", words: 3, bg: "#080D14" },
    pace: { cutsPerSecond: 0.5, medianShot: 1.8, textOnScreen: 0.6 },
    instructions: [
      "# Futuristic — Video Style Instructions",
      "- Base Theme: Built-in `futuristic` theme in blotato/contentskills.",
      "- Look & Feel: Sci-fi HUD framing, cyan corner brackets, animated telemetry/stat readouts.",
      "- Pacing: Crisp ~1.8s technical cut cadence paired with subtle synth/UI transition SFX.",
      "- Captions: Uppercase geometric captions with glowing cyan highlight accents.",
      "- Best For: AI news, automation builds, tech breakdowns, and futuristic demos."
    ].join("\n")
  },
  {
    id: "comic",
    label: "Comic",
    vibe: "Print comic panels, halftone dots, bold primary accents, thick ink borders.",
    bestWith: "Bold Creator",
    colors: { paper: "#FFFDF5", ink: "#111111", accent: "#FFD23F", accent2: "#FF5A36" },
    fonts: { display: "Montserrat", text: "Inter" },
    captions: { font: "Montserrat", weight: 900, size: 6.8, case: "upper", color: "#111111", words: 2, bg: "#FFD23F" },
    pace: { cutsPerSecond: 0.6, medianShot: 1.5, textOnScreen: 0.65 },
    instructions: [
      "# Comic — Video Style Instructions",
      "- Base Theme: Built-in `comic` theme in blotato/contentskills.",
      "- Look & Feel: High-energy print comic frames, halftone texture, thick black ink outlines.",
      "- Pacing: Fast ~1.5s punchy cuts with pop-in speech/callout panels and comic SFX hits.",
      "- Captions: Big 2-word bold uppercase captions inside high-contrast yellow/ink boxes.",
      "- Best For: Pattern-interrupt hooks, entertaining explainers, and bold myth-busting clips."
    ].join("\n")
  },
  {
    id: "gta6",
    label: "GTA 6",
    vibe: "Coastal sunset palette, angled panels, bold inked outlines, high-energy storytelling.",
    bestWith: "Bold Creator",
    colors: { paper: "#1A1025", ink: "#FFFFFF", accent: "#FB7185", accent2: "#F59E0B" },
    fonts: { display: "Montserrat", text: "Inter" },
    captions: { font: "Montserrat", weight: 900, size: 6.6, case: "upper", color: "#FFFFFF", words: 3, bg: "#1A1025" },
    pace: { cutsPerSecond: 0.55, medianShot: 1.6, textOnScreen: 0.6 },
    instructions: [
      "# GTA 6 — Video Style Instructions",
      "- Base Theme: Built-in `gta6` theme in blotato/contentskills.",
      "- Look & Feel: Warm Miami sunset grade, angled inked title slats, dramatic contrast.",
      "- Pacing: Energetic ~1.6s storytelling cadence with bold intro title card and quick transitions.",
      "- Captions: Bold uppercase captions with sunset-coral word highlights.",
      "- Best For: Bold founder stories, contrarian opinions, and scroll-stopping hooks."
    ].join("\n")
  },
  {
    id: "fashion",
    label: "Fashion",
    vibe: "Footage carries everything — one crisp white word at a time, zero visual clutter.",
    bestWith: "Editorial Paper / Warm Editorial",
    colors: { paper: "#141414", ink: "#FFFFFF", accent: "#D4D4D8", accent2: "#A1A1AA" },
    fonts: { display: "Georgia", text: "Inter" },
    captions: { font: "Inter", weight: 500, size: 5.6, case: "none", color: "#FFFFFF", words: 1, bg: "#141414" },
    pace: { cutsPerSecond: 0.35, medianShot: 2.3, textOnScreen: 0.35 },
    instructions: [
      "# Fashion — Video Style Instructions",
      "- Base Theme: Built-in `fashion` theme in blotato/contentskills.",
      "- Look & Feel: Aesthetic-first framing where raw video carries the mood with near-zero overlays.",
      "- Pacing: Unhurried ~2.3s editorial cuts — never over-edited or cluttered.",
      "- Captions: One crisp white word at a time with generous letter-spacing and no heavy background box.",
      "- Best For: Lifestyle, aesthetic routines, wellness, design, and luxury personal brands."
    ].join("\n")
  },
  {
    id: "lifestyle",
    label: "Lifestyle",
    vibe: "Warm sunlit tones, relaxed everyday creator storytelling, authentic UGC vibe.",
    bestWith: "Warm Editorial / Editorial Paper",
    colors: { paper: "#F7F1E8", ink: "#241E18", accent: "#E07A5F", accent2: "#81B29A" },
    fonts: { display: "Georgia", text: "Montserrat" },
    captions: { font: "Montserrat", weight: 700, size: 6.0, case: "none", color: "#FAF7F2", words: 3, bg: "#241E18" },
    pace: { cutsPerSecond: 0.4, medianShot: 2.1, textOnScreen: 0.45 },
    instructions: [
      "# Lifestyle — Video Style Instructions",
      "- Base Theme: Built-in `lifestyle` theme in blotato/contentskills.",
      "- Look & Feel: Warm natural sunlit color grade, authentic everyday UGC camera feel.",
      "- Pacing: Conversational ~2.1s cadence that feels like talking to a friend, not a TV ad.",
      "- Captions: Warm cream 3-word captions on soft dark-espresso backdrop with terracotta highlights.",
      "- Best For: Day-in-the-life, honest stories, health/mobility routines, and relatable UGC."
    ].join("\n")
  },
  {
    id: "lines-of-light",
    label: "Lines of Light",
    vibe: "Dark cinematic glow streaks, atmospheric light leaks, high-impact story hooks.",
    bestWith: "Dark Neon",
    colors: { paper: "#0B0B10", ink: "#F8FAFC", accent: "#A855F7", accent2: "#38BDF8" },
    fonts: { display: "Inter", text: "Inter" },
    captions: { font: "Montserrat", weight: 700, size: 6.2, case: "none", color: "#F8FAFC", words: 3, bg: "#0B0B10" },
    pace: { cutsPerSecond: 0.45, medianShot: 1.9, textOnScreen: 0.5 },
    instructions: [
      "# Lines of Light — Video Style Instructions",
      "- Base Theme: Built-in `lines-of-light` theme in blotato/contentskills.",
      "- Look & Feel: Moody cinematic dark grade with glowing light-streak dividers and soft prism leaks.",
      "- Pacing: Dramatic ~1.9s cadence with rhythmic emphasis beats on key plot turns.",
      "- Captions: Crisp white text with soft violet glow accents on focal words.",
      "- Best For: Cinematic stories, mindset shifts, late-night founder reflections."
    ].join("\n")
  },
  {
    id: "historical",
    label: "Historical",
    vibe: "Warm documentary texture, archival framing, authoritative essay storytelling.",
    bestWith: "Editorial Paper",
    colors: { paper: "#F2EADF", ink: "#1F1B16", accent: "#B45309", accent2: "#78350F" },
    fonts: { display: "Georgia", text: "Georgia" },
    captions: { font: "Georgia", weight: 700, size: 6.0, case: "none", color: "#F2EADF", words: 4, bg: "#1F1B16" },
    pace: { cutsPerSecond: 0.35, medianShot: 2.5, textOnScreen: 0.5 },
    instructions: [
      "# Historical — Video Style Instructions",
      "- Base Theme: Built-in `historical` theme in blotato/contentskills.",
      "- Look & Feel: Warm archival parchment tones, subtle film grain, documentary chapter cards.",
      "- Pacing: Measured ~2.5s essay rhythm with slow Ken Burns zooms on supporting visuals.",
      "- Captions: Classic serif captions (3–4 words) on deep sepia/charcoal bar.",
      "- Best For: Case studies, origin stories, business history, and deep-dive breakdowns."
    ].join("\n")
  },
  {
    id: "horror",
    label: "Horror",
    vibe: "High-tension dark thriller cuts, dramatic shadows, suspenseful pacing.",
    bestWith: "Dark Neon",
    colors: { paper: "#09090B", ink: "#F4F4F5", accent: "#EF4444", accent2: "#991B1B" },
    fonts: { display: "Montserrat", text: "Inter" },
    captions: { font: "Montserrat", weight: 800, size: 6.4, case: "upper", color: "#F4F4F5", words: 2, bg: "#09090B" },
    pace: { cutsPerSecond: 0.5, medianShot: 1.7, textOnScreen: 0.55 },
    instructions: [
      "# Horror — Video Style Instructions",
      "- Base Theme: Built-in `horror` theme in blotato/contentskills.",
      "- Look & Feel: Cold high-contrast shadows, suspenseful framing, stark crimson warning accents.",
      "- Pacing: Tight ~1.7s thriller cuts with deliberate half-second beats before major reveals.",
      "- Captions: Stark 2-word uppercase white captions with crimson red emphasis words.",
      "- Best For: Warning hooks ('Stop doing X'), cautionary tales, and myth-exposing reels."
    ].join("\n")
  },
  {
    id: "grunge",
    label: "Grunge",
    vibe: "Raw textured paper grain, bold torn-edge accents, edgy contrarian hot takes.",
    bestWith: "Bold Creator",
    colors: { paper: "#181715", ink: "#F5F2EB", accent: "#F97316", accent2: "#EAB308" },
    fonts: { display: "Montserrat", text: "Inter" },
    captions: { font: "Montserrat", weight: 900, size: 6.5, case: "upper", color: "#F5F2EB", words: 3, bg: "#181715" },
    pace: { cutsPerSecond: 0.55, medianShot: 1.6, textOnScreen: 0.6 },
    instructions: [
      "# Grunge — Video Style Instructions",
      "- Base Theme: Built-in `grunge` theme in blotato/contentskills.",
      "- Look & Feel: Tactile paper grain, raw distressed overlays, rugged unpolished creator energy.",
      "- Pacing: Snappy ~1.6s handheld cadence with gritty transition texture.",
      "- Captions: Heavy uppercase distressed-feel captions with burnt-orange highlight pops.",
      "- Best For: Unfiltered contrarian hot takes, raw rants, and anti-corporate positioning."
    ].join("\n")
  },
  {
    id: "psychedelic",
    label: "Psychedelic",
    vibe: "UV blacklight poster look: deep navy space/forest art, neon cyan rimmed type, magenta glow, highlighter accents.",
    bestWith: "Dark Neon / Bold Creator",
    colors: { paper: "#050826", ink: "#FFFFFF", accent: "#19E3FF", accent2: "#FF2BD6" },
    fonts: { display: "Poppins", text: "Poppins" },
    captions: { font: "Poppins", weight: 700, size: 6.2, case: "none", color: "#FFFFFF", words: 3, bg: "#0B1452" },
    pace: { cutsPerSecond: 0.45, medianShot: 2.0, textOnScreen: 0.55 },
    instructions: [
      "# Psychedelic — Video Style Instructions",
      "- Base Theme: Built-in `psychedelic` theme in blotato/contentskills.",
      "- Look & Feel: UV blacklight poster aesthetic with deep navy canvas, neon cyan rimmed Poppins lettering, and magenta glow.",
      "- Pacing: Smooth ~2.0s subtle floating motion with highlighter-yellow emphasis words.",
      "- Captions: Crisp white/cyan Poppins Bold captions against deep navy contrast.",
      "- Best For: Eye-catching visual explainers, creative hooks, and playful storytelling reels."
    ].join("\n")
  }
];
const SABRINA_THEME_MAP = new Map(SABRINA_VIDEO_THEMES.map((t) => [t.id, t]));

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--serve") args.serve = true;
    else if (k === "--no-open") args.noOpen = true;
    else if (k === "--restart") args.restart = true;
    else if (k.startsWith("--") && i + 1 < argv.length) args[k.slice(2)] = argv[++i];
  }
  return args;
}

function openBrowser(url) {
  const platform = process.platform;
  try {
    if (platform === "darwin") {
      spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
    } else if (platform === "win32") {
      spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
    } else {
      spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
    }
  } catch { /* ignore */ }
}

function safeJsonRead(filePath) {
  try {
    if (fs.existsSync(filePath)) return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch { /* ignore */ }
  return null;
}

function safeTextRead(filePath) {
  try {
    if (fs.existsSync(filePath)) return fs.readFileSync(filePath, "utf8");
  } catch { /* ignore */ }
  return "";
}

// ---------- what the Studio server serves and accepts ----------
// The workspace also holds private files (settings, drafts, keys in .env.local), so the server hands out only what
// the boards show: pictures and videos under weeks/ and style/.
const SLUG = /^[a-z0-9][a-z0-9-_]{0,60}$/i;
const COLOR = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\(\s*[\d.]+%?(\s*[,\s/]\s*[\d.]+%?){2,3}\s*\))$/i;
const FONT = /^[a-z0-9][a-z0-9 ._-]{0,47}$/i;
const LOOK_DEFAULTS = { paper: "#FAF7F2", ink: "#18181B", accent: "#F29356", accent2: "#F29356" };
const plain = (pattern, value, fallback) => (typeof value === "string" && pattern.test(value.trim()) ? value.trim() : fallback);
const MEDIA = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".mov", ".webm"]);
const SERVED_DIRS = ["weeks", "style"];
const mediaPath = (parts) =>
  parts.length > 1 && SERVED_DIRS.includes(parts[0]) && !parts.some((p) => p.startsWith(".")) &&
  MEDIA.has(path.extname(parts[parts.length - 1]).toLowerCase());

/** The real path of a workspace file the UI may show, or null. A symlink is followed and judged by where it leads. */
function servable(rootDir, rel) {
  const parts = String(rel).split(/[\\/]+/).filter(Boolean);
  if (!mediaPath(parts)) return null;
  try {
    const root = fs.realpathSync(rootDir);
    const real = fs.realpathSync(path.join(root, ...parts));
    if (!real.startsWith(root + path.sep) || !fs.statSync(real).isFile()) return null;
    return mediaPath(path.relative(root, real).split(path.sep)) ? real : null;
  } catch {
    return null;
  }
}

/** True for the names this server answers to; any other Host header is another site pointed at this port (DNS rebinding). */
const localHost = (host, port) => new RegExp(`^(localhost|127\\.0\\.0\\.1|\\[::1\\]):${port}$`, "i").test(String(host ?? ""));

/** True when the request comes from a Studio page or was typed into the address bar, not from another site. */
function sameOrigin(req, port) {
  const origin = req.headers.origin;
  if (origin) {
    try {
      const from = new URL(origin);
      return from.protocol === "http:" && localHost(from.host, port);
    } catch {
      return false;
    }
  }
  const site = req.headers["sec-fetch-site"];
  return !site || site === "same-origin" || site === "none";
}

/** The page, with a policy that runs only its own script: inline handlers and injected scripts are refused by the browser. */
function serveStudioPage(res) {
  const html = fs.readFileSync(STUDIO_UI_PATH, "utf8");
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((m) => `'sha256-${crypto.createHash("sha256").update(m[1], "utf8").digest("base64")}'`);
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Security-Policy": `default-src 'none'; script-src ${hashes.join(" ") || "'none'"}; style-src 'unsafe-inline'; img-src 'self' data:; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
  });
  res.end(html);
}

/**
 * The ContentSkills installation whose dashboard Studio may start: the one this script is part of, or
 * ~/contentskills. Never the brand workspace: its files are data, and starting its code would run whatever a
 * downloaded workspace contains.
 */
function trustedContentskills() {
  for (const dir of [path.resolve(SCRIPT_DIR, "..", "..", ".."), path.join(os.homedir(), "contentskills")]) {
    if (fs.existsSync(path.join(dir, "skills", "make-video", "SKILL.md")) && fs.existsSync(path.join(dir, "dashboard", "serve.mjs"))) return dir;
  }
  return null;
}

function toFileUrl(rootDir, absPath) {
  if (!absPath || !fs.existsSync(absPath)) return null;
  const relPath = path.relative(rootDir, absPath);
  if (!servable(rootDir, relPath)) return null;
  return `/files/${relPath.split(path.sep).map(encodeURIComponent).join("/")}`;
}

function humanizeSlug(slug) {
  return String(slug || "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function detectContentskills(rootDir) {
  const repoFromScript = path.resolve(SCRIPT_DIR, "..", "..", "..");
  const candidates = [
    path.resolve(rootDir),
    repoFromScript,
    path.join(os.homedir(), "contentskills")
  ].filter((v, i, arr) => arr.indexOf(v) === i);

  for (const dir of candidates) {
    const hasSkill = fs.existsSync(path.join(dir, "skills", "make-video", "SKILL.md"));
    if (hasSkill) {
      const toolsReady = fs.existsSync(path.join(dir, ".tools"));
      const themesDir = path.join(dir, "docs", "readme", "themes");
      const iconPath = path.join(dir, ".claude-plugin", "icon.png");
      const dashNote = safeJsonRead(path.join(dir, ".cache", "dashboard.json"));
      const dashPort = Number(dashNote?.port) || 4600;
      return {
        installed: true,
        toolsReady,
        dir,
        themesDir: fs.existsSync(themesDir) ? themesDir : null,
        iconPath: fs.existsSync(iconPath) ? iconPath : null,
        dashboardPort: dashPort,
        dashboardUrl: `http://localhost:${dashPort}/dashboard/`
      };
    }
  }
  return {
    installed: false,
    toolsReady: false,
    dir: null,
    themesDir: null,
    iconPath: null,
    dashboardPort: 4600,
    dashboardUrl: "http://localhost:4600/dashboard/"
  };
}

function parseBrandBrief(rootDir) {
  const md = safeTextRead(path.join(rootDir, "brand-brief.md"));
  const getField = (label) => {
    const re = new RegExp(`\\*\\*${label}:\\*\\*\\s*(.+)`, "i");
    const m = md.match(re);
    return m ? m[1].replace(/`/g, "").trim() : "";
  };
  return {
    displayName: getField("Display Name") || "Your Brand",
    handle: getField("Locked Handle") || "@yourhandle",
    product: getField("Product") || "",
    keyword: getField("Keyword") || "GUIDE"
  };
}

function parsePostMd(md) {
  const getMeta = (label) => {
    const re = new RegExp(`\\*\\*${label}:\\*\\*\\s*(.+)`, "i");
    const m = md.match(re);
    return m ? m[1].trim() : "";
  };
  const titleMatch = md.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : "Post";

  const sections = {};
  const parts = md.split(/^##\s+/m);
  for (let i = 1; i < parts.length; i++) {
    const nl = parts[i].indexOf("\n");
    if (nl === -1) continue;
    const heading = parts[i].slice(0, nl).trim().toLowerCase();
    const body = parts[i].slice(nl + 1).trim();
    sections[heading] = body;
  }

  return {
    title,
    day: getMeta("Day"),
    date: getMeta("Date"),
    platform: getMeta("Platform"),
    format: getMeta("Format"),
    pillar: getMeta("Pillar"),
    goal: getMeta("Goal"),
    keyword: getMeta("DM Keyword").replace(/`/g, ""),
    status: getMeta("Status") || "Draft",
    hook: sections["hook"] || sections["hook / title"] || "",
    caption: sections["caption"] || sections["post copy"] || sections["thread"] || "",
    script: sections["script"] || sections["spoken script"] || ""
  };
}

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_OFFSET = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 };

function parseIsoDate(str) {
  const m = String(str || "").match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDayDate(d) {
  return `${DAYS_SHORT[d.getDay()]}, ${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
}

function formatWeekRange(startDate) {
  const endDate = addDays(startDate, 6);
  const sameMonth = startDate.getMonth() === endDate.getMonth() && startDate.getFullYear() === endDate.getFullYear();
  if (sameMonth) {
    return `${MONTHS_SHORT[startDate.getMonth()]} ${startDate.getDate()} – ${endDate.getDate()}, ${endDate.getFullYear()}`;
  }
  const sameYear = startDate.getFullYear() === endDate.getFullYear();
  if (sameYear) {
    return `${MONTHS_SHORT[startDate.getMonth()]} ${startDate.getDate()} – ${MONTHS_SHORT[endDate.getMonth()]} ${endDate.getDate()}, ${endDate.getFullYear()}`;
  }
  return `${MONTHS_SHORT[startDate.getMonth()]} ${startDate.getDate()}, ${startDate.getFullYear()} – ${MONTHS_SHORT[endDate.getMonth()]} ${endDate.getDate()}, ${endDate.getFullYear()}`;
}

function resolveWeekStartDate(weekFolderName, calendarMd) {
  const fromName = parseIsoDate(weekFolderName);
  if (fromName) return fromName;
  const m = String(calendarMd || "").match(/\*\*(?:Start Date|Week of):\*\*\s*(\d{4}-\d{2}-\d{2})/i);
  if (m) return parseIsoDate(m[1]);
  const now = new Date();
  const dow = now.getDay();
  const delta = dow === 1 ? 0 : (8 - dow) % 7;
  return addDays(now, delta);
}

function scanWeeks(rootDir) {
  const weeksRoot = path.join(rootDir, "weeks");
  if (!fs.existsSync(weeksRoot)) return [];

  const weekDirs = fs
    .readdirSync(weeksRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  return weekDirs.map((wd) => {
    const weekDir = path.join(weeksRoot, wd.name);
    const calMd = safeTextRead(path.join(weekDir, "calendar.md"));
    const startDate = resolveWeekStartDate(wd.name, calMd);
    const weekLabel = formatWeekRange(startDate);

    const postDirs = fs
      .readdirSync(weekDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^\d{2}-/.test(d.name))
      .sort((a, b) => a.name.localeCompare(b.name));

    const posts = postDirs.map((pd, idx) => {
      const dirPath = path.join(weekDir, pd.name);
      const mdPath = path.join(dirPath, "post.md");
      const md = safeTextRead(mdPath) || `# ${pd.name}`;
      const parsed = parsePostMd(md);

      let postDate = parseIsoDate(parsed.date);
      if (!postDate) {
        const dayKey = (parsed.day || pd.name.split("-")[1] || "").slice(0, 3).toLowerCase();
        const offset = Object.prototype.hasOwnProperty.call(DAY_OFFSET, dayKey) ? DAY_OFFSET[dayKey] : idx;
        postDate = addDays(startDate, offset);
      }
      const dateIso = toIsoDate(postDate);
      const dateLabel = formatDayDate(postDate);

      const files = fs.readdirSync(dirPath).sort();
      const slides = files
        .filter((f) => /^slide-\d+\.(png|jpg|jpeg|webp)$/i.test(f))
        .map((f) => toFileUrl(rootDir, path.join(dirPath, f)))
        .filter(Boolean);
      const videoFile = files.find((f) => /\.(mp4|mov|webm)$/i.test(f));
      const video = videoFile ? toFileUrl(rootDir, path.join(dirPath, videoFile)) : null;

      let tweets = [];
      if (parsed.platform.toLowerCase() === "x" && parsed.caption) {
        tweets = parsed.caption
          .split(/\n(?=\*\*\d+\/\d+:?\*\*)/)
          .map((t) => t.replace(/^\*\*\d+\/\d+:?\*\*\s*/, "").trim())
          .filter(Boolean);
      }

      return {
        folder: pd.name,
        ...parsed,
        dateIso,
        dateLabel,
        slides,
        video,
        tweets
      };
    });

    return {
      id: wd.name,
      startDate: toIsoDate(startDate),
      label: weekLabel,
      posts
    };
  });
}

function scanStudioData(rootDir) {
  const brief = parseBrandBrief(rootDir);
  const legacyStyle =
    safeJsonRead(path.join(rootDir, "style", "brand-style.json")) ||
    safeJsonRead(path.join(rootDir, "brand-style.json"));
  const activeJson = safeJsonRead(path.join(rootDir, "style", "active.json")) || {};

  const active = {
    carousel: activeJson.carousel || legacyStyle?.carousel?.template || "editorial-paper",
    video: activeJson.video || legacyStyle?.video?.baseTheme || "editorial"
  };

  // Resolve brand avatar
  let avatarUrl = null;
  const assetsDir = path.join(rootDir, "style", "assets");
  if (legacyStyle?.brand?.avatar) {
    const abs = path.resolve(rootDir, legacyStyle.brand.avatar);
    if (fs.existsSync(abs)) avatarUrl = toFileUrl(rootDir, abs);
  }
  if (!avatarUrl && fs.existsSync(assetsDir)) {
    const img = fs.readdirSync(assetsDir).find((f) => /\.(png|jpg|jpeg|webp)$/i.test(f));
    if (img) avatarUrl = toFileUrl(rootDir, path.join(assetsDir, img));
  }

  const weeks = scanWeeks(rootDir);
  const allPosts = weeks.flatMap((w) => w.posts);
  const sampleHook = allPosts[0]?.hook || "Stop guessing what to post every Monday.";
  const sampleKeyword = allPosts.find((p) => p.keyword)?.keyword || brief.keyword || "GUIDE";

  // Scan Carousel Styles: style/carousels/<slug>/ + fallback style/presets/
  const customCarouselMap = new Map();

  const registerCarouselDir = (dirPath, fallbackSlug) => {
    const styleObj = safeJsonRead(path.join(dirPath, "style.json")) || {};
    const instructions = safeTextRead(path.join(dirPath, "instructions.md")).trim();
    // The folder name is the style's id: several saved styles may share one built-in template, and the id is
    // what "Set as Default" stores and what the agent is told to edit.
    const id = fallbackSlug;
    if (!SLUG.test(id) || (BUILTIN_CAROUSEL_IDS.has(id) && !instructions)) return;

    const files = fs.existsSync(dirPath) ? fs.readdirSync(dirPath).sort() : [];
    const slideFiles = files.filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f) && !/^avatar/i.test(f));
    let slides = slideFiles.map((f) => toFileUrl(rootDir, path.join(dirPath, f)))
        .filter(Boolean);

    if (!slides.length && id === active.carousel) {
      const firstC = allPosts.find((p) => p.slides.length > 0);
      if (firstC) slides = firstC.slides.slice();
    }

    const notesText = Array.isArray(styleObj.notes) ? styleObj.notes.map((n) => `- ${n}`).join("\n") : "";
    customCarouselMap.set(id, {
      id,
      label: styleObj.name || humanizeSlug(id),
      desc:
        styleObj.description ||
        styleObj?.carousel?.graphicStyle ||
        (Array.isArray(styleObj.notes) && styleObj.notes[0]) ||
        "Custom carousel style saved in style/carousels/",
      isCustom: true,
      isDefault: id === active.carousel,
      slides,
      colors: {
        paper: styleObj?.colors?.paper || "#FAF7F2",
        ink: styleObj?.colors?.ink || "#18181B",
        accent: styleObj?.colors?.accent || "#F29356"
      },
      fonts: {
        display: styleObj?.fonts?.display || "Georgia",
        text: styleObj?.fonts?.text || "Inter"
      },
      instructions:
        instructions ||
        notesText ||
        "No custom instructions written yet. Edit style/carousels/" + id + "/instructions.md or ask your AI agent to update this style."
    });
  };

  const carouselsDir = path.join(rootDir, "style", "carousels");
  if (fs.existsSync(carouselsDir)) {
    for (const ent of fs.readdirSync(carouselsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (ent.isDirectory()) registerCarouselDir(path.join(carouselsDir, ent.name), ent.name);
    }
  }

  const presetsDir = path.join(rootDir, "style", "presets");
  if (fs.existsSync(presetsDir)) {
    for (const ent of fs.readdirSync(presetsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(presetsDir, ent.name);
      if (ent.isDirectory() && !customCarouselMap.has(ent.name)) {
        registerCarouselDir(full, ent.name);
      } else if (ent.name.endsWith(".json")) {
        const obj = safeJsonRead(full);
        const slug = obj?.carousel?.template || path.basename(ent.name, ".json");
        if (SLUG.test(slug) && !BUILTIN_CAROUSEL_IDS.has(slug) && !customCarouselMap.has(slug)) {
          const sibPng = full.replace(/\.json$/i, ".png");
          const slides = fs.existsSync(sibPng) ? [toFileUrl(rootDir, sibPng)] : [];
          customCarouselMap.set(slug, {
            id: slug,
            label: obj?.name || humanizeSlug(slug),
            desc: obj?.carousel?.graphicStyle || (obj?.notes && obj.notes[0]) || "Saved custom carousel style",
            isCustom: true,
            isDefault: slug === active.carousel,
            slides,
            colors: {
              paper: obj?.colors?.paper || "#FAF7F2",
              ink: obj?.colors?.ink || "#18181B",
              accent: obj?.colors?.accent || "#F29356"
            },
            fonts: {
              display: obj?.fonts?.display || "Georgia",
              text: obj?.fonts?.text || "Inter"
            },
            instructions: Array.isArray(obj?.notes) ? obj.notes.map((n) => `- ${n}`).join("\n") : ""
          });
        }
      }
    }
  }

  const activeCustomCarousel = customCarouselMap.get(active.carousel);
  const activeBuiltinCarousel = BUILTIN_CAROUSEL_META[active.carousel];
  const activeCarouselLabel =
    activeCustomCarousel?.label || activeBuiltinCarousel?.label || humanizeSlug(active.carousel);
  const resolvedAccent =
    activeCustomCarousel?.colors?.accent ||
    activeBuiltinCarousel?.accent ||
    legacyStyle?.colors?.accent ||
    "#F29356";

  const brand = {
    displayName: brief.displayName || legacyStyle?.brand?.displayName || "Your Brand",
    handle: brief.handle || legacyStyle?.brand?.handle || "@yourhandle",
    avatar: avatarUrl,
    accent: resolvedAccent
  };

  // Scan Video Styles:
  // - If a folder in style/videos/<slug>/ matches one of Sabrina's 13 theme IDs, merge it as a Brand Override on that theme (NO confusing duplicate card!)
  // - Otherwise list it cleanly under Your Custom Saved Video Styles (e.g., cloned from a reference reel)
  const cs = detectContentskills(rootDir);
  const themeOverrides = new Map();
  const customVideos = [];
  const videosDir = path.join(rootDir, "style", "videos");
  if (fs.existsSync(videosDir)) {
    for (const ent of fs.readdirSync(videosDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!ent.isDirectory()) continue;
      const dirPath = path.join(videosDir, ent.name);
      const styleObj = safeJsonRead(path.join(dirPath, "style.json")) || {};
      const instructions = safeTextRead(path.join(dirPath, "instructions.md")).trim();
      const id = ent.name;
      if (!SLUG.test(id)) continue;
      const files = fs.readdirSync(dirPath).sort();
      const vidFile = files.find((f) => /\.(mp4|mov|webm)$/i.test(f));
      const imgFile = files.find((f) => /\.(png|jpg|jpeg|webp)$/i.test(f));

      const record = {
        id,
        label: styleObj.name || humanizeSlug(id),
        baseTheme: styleObj?.video?.baseTheme || styleObj.baseTheme || (SABRINA_THEME_MAP.has(id) ? id : "editorial"),
        desc: styleObj.description || "Custom video style saved in style/videos/",
        colors: {
          paper: styleObj?.colors?.paper || "#141414",
          ink: styleObj?.colors?.ink || "#F5EFEA",
          accent: styleObj?.colors?.accent || brand.accent,
          accent2: styleObj?.colors?.accent2 || brand.accent
        },
        fonts: styleObj.fonts || { display: "Montserrat", text: "Inter" },
        captions: styleObj.captions || null,
        pace: styleObj.pace || null,
        instructions: instructions || "",
        previewVideo: vidFile ? toFileUrl(rootDir, path.join(dirPath, vidFile)) : null,
        previewImage: imgFile ? toFileUrl(rootDir, path.join(dirPath, imgFile)) : null,
        isCustom: true,
        isDefault: id === active.video
      };

      if (SABRINA_THEME_MAP.has(id)) {
        themeOverrides.set(id, record);
      } else {
        customVideos.push(record);
      }
    }
  }

  // Merge built-in themes + auto-discover any future themes from library/themes/index.json
  const discoveredThemes = [...SABRINA_VIDEO_THEMES];
  if (cs.dir) {
    const idxList = safeJsonRead(path.join(cs.dir, "library", "themes", "index.json"));
    if (Array.isArray(idxList)) {
      for (const tid of idxList) {
        if (typeof tid !== "string" || SABRINA_THEME_MAP.has(tid) || discoveredThemes.some((x) => x.id === tid)) continue;
        const tj = safeJsonRead(path.join(cs.dir, "library", "themes", tid, "theme.json")) || {};
        const lk = tj.look || {};
        discoveredThemes.push({
          id: tid,
          label: tj.title || humanizeSlug(tid),
          vibe: (tj.summary || `Built-in ${tid} theme in ContentSkills.`).slice(0, 160),
          bestWith: "Editorial Paper / Dark Neon",
          colors: {
            paper: lk.surface || "#120c2e",
            ink: lk.ink || "#efeaff",
            accent: lk.accent || "#3dffa8",
            accent2: lk.accent2 || lk.line || "#ff4fd8"
          },
          fonts: { display: lk.head || "Inter", text: lk.body || "Inter" },
          captions: { font: lk.head || "Inter", weight: 700, size: 6.2, case: "none", color: lk.ink || "#FFFFFF", words: 3, bg: lk.surface || "#120c2e" },
          pace: { cutsPerSecond: 0.45, medianShot: 2.0, textOnScreen: 0.5 },
          instructions: `# ${tj.title || humanizeSlug(tid)} — Video Style Instructions\n- Base Theme: Built-in \`${tid}\` theme in blotato/contentskills.\n- Summary: ${tj.summary || "Built-in ContentSkills video theme."}`
        });
      }
    }
  }

  const sabrinaThemes = discoveredThemes.map((t) => {
    const ov = themeOverrides.get(t.id);
    const thumbFile = cs.themesDir ? path.join(cs.themesDir, `${t.id}.jpg`) : null;
    const hasThumb = Boolean(thumbFile && fs.existsSync(thumbFile));
    return {
      ...t,
      label: ov?.label || t.label,
      baseTheme: t.id,
      desc: ov?.desc || t.vibe,
      colors: ov?.colors || t.colors,
      fonts: ov?.fonts || t.fonts,
      captions: ov?.captions || t.captions,
      pace: ov?.pace || t.pace,
      instructions: ov?.instructions || t.instructions,
      isCustomized: Boolean(ov),
      thumbUrl: hasThumb ? `/_cs-themes/${t.id}.jpg` : (ov?.previewImage || null),
      isDefault: t.id === active.video
    };
  });

  // Resolve the ONE Active Default Video Style object cleanly (custom OR any of Sabrina's 13 themes!)
  const activeVideoStyle =
    customVideos.find((v) => v.id === active.video) ||
    sabrinaThemes.find((t) => t.id === active.video) ||
    sabrinaThemes[0];

  // Colours and font names from workspace files end up in style attributes on the page: plain values only.
  const custom = Array.from(customCarouselMap.values());
  for (const record of [...custom, ...customVideos, ...sabrinaThemes]) {
    record.colors = Object.fromEntries(Object.entries(record.colors || {}).map(([k, v]) => [k, plain(COLOR, v, LOOK_DEFAULTS[k] || "#888888")]));
    record.fonts = { display: plain(FONT, record.fonts?.display, "Inter"), text: plain(FONT, record.fonts?.text, "Inter") };
  }
  brand.accent = plain(COLOR, brand.accent, LOOK_DEFAULTS.accent);

  return {
    studioVersion: STUDIO_VERSION,
    brand,
    active: {
      carousel: active.carousel,
      carouselLabel: activeCarouselLabel,
      video: active.video,
      videoLabel: activeVideoStyle?.label || humanizeSlug(active.video)
    },
    sampleHook,
    sampleKeyword,
    weeks,
    carouselStyles: {
      custom
    },
    videoStyles: {
      contentskills: {
        installed: cs.installed,
        toolsReady: cs.toolsReady,
        dashboardUrl: cs.dashboardUrl,
        themesCount: sabrinaThemes.length
      },
      activeStyle: activeVideoStyle,
      custom: customVideos,
      sabrinaThemes
    }
  };
}

function syncContentskillsProfile(rootDir, videoStyleId) {
  const cs = detectContentskills(rootDir);
  if (!cs.installed || !cs.dir) return { synced: false };

  try {
    const data = scanStudioData(rootDir);
    const brief = parseBrandBrief(rootDir);
    const chosen =
      data.videoStyles.custom.find((v) => v.id === videoStyleId) ||
      data.videoStyles.sabrinaThemes.find((t) => t.id === videoStyleId) ||
      data.videoStyles.activeStyle;

    // 1. Sync locked brand identity -> contentskills/settings/user.json
    const settingsDir = path.join(cs.dir, "settings");
    fs.mkdirSync(settingsDir, { recursive: true });
    const userJsonPath = path.join(settingsDir, "user.json");
    const existingUser = safeJsonRead(userJsonPath) || { me: {} };
    // Fill in only what the video editor does not have yet, and only what the brand brief really says: a name,
    // handle or keyword the user already set there is theirs and stays.
    const me = { ...(existingUser.me || {}) };
    if (!me.name && brief.displayName !== "Your Brand") me.name = brief.displayName;
    if (!me.handle && brief.handle !== "@yourhandle") me.handle = brief.handle.replace(/^@/, "");
    if (!me.keyword && brief.keyword !== "GUIDE") me.keyword = brief.keyword;
    if (JSON.stringify(me) !== JSON.stringify(existingUser.me || {})) {
      existingUser.me = me;
      fs.writeFileSync(userJsonPath, JSON.stringify(existingUser, null, 2) + "\n", "utf8");
    }

    // 2. Sync active video style -> contentskills/style/profile.json (preserving existing learnt prefs!)
    if (chosen) {
      const csStyleDir = path.join(cs.dir, "style");
      fs.mkdirSync(csStyleDir, { recursive: true });
      const profilePath = path.join(csStyleDir, "profile.json");
      const existingProfile = safeJsonRead(profilePath) || {};
      // A profile the user built in the video editor is kept once, beside the one written here.
      const backupPath = path.join(csStyleDir, "profile.before-brand-os.json");
      const ours = (existingProfile.notes || []).some((n) => String(n).startsWith("Synced from Personal Brand OS"));
      if (fs.existsSync(profilePath) && !ours && !fs.existsSync(backupPath)) fs.copyFileSync(profilePath, backupPath);
      const cap = chosen.captions || {};
      const existingPrefs = Array.isArray(existingProfile.prefs) ? existingProfile.prefs : [];
      const profile = {
        ...existingProfile,
        name: `${brief.displayName} — ${chosen.label}`,
        theme: chosen.baseTheme || chosen.id,
        made: toIsoDate(new Date()),
        colors: {
          accent: chosen.colors?.accent || "#F29356",
          accent2: chosen.colors?.accent2 || chosen.colors?.accent || "#D97438",
          accent3: chosen.colors?.paper || "#FAF7F2",
          ink: chosen.colors?.ink || "#141414",
          paper: chosen.colors?.paper || "#FAF7F2"
        },
        fonts: {
          display: chosen.fonts?.display || "Georgia",
          text: chosen.fonts?.text || "Inter"
        },
        captions: {
          font: cap.font || "Montserrat",
          weight: cap.weight || 700,
          size: cap.size || 6.2,
          case: cap.case || "none",
          color: cap.color || "#FAF7F2",
          tracking: -0.01,
          highlight: cap.highlight || { mode: "color", color: chosen.colors?.accent || "#F29356" },
          background: cap.background || {
            mode: "box",
            color: cap.bg || chosen.colors?.ink || "#141414",
            opacity: 0.94,
            radius: 0.06
          },
          future: "show",
          words: cap.words || 3,
          shadow: false
        },
        pace: chosen.pace || { cutsPerSecond: 0.4, medianShot: 2.0, textOnScreen: 0.5 },
        prefs: existingPrefs,
        notes: [
          `Synced from Personal Brand OS (${brief.displayName} / ${brief.handle}).`,
          `Active video style: ${chosen.label} (base theme: ${chosen.baseTheme || chosen.id}).`
        ]
      };
      fs.writeFileSync(profilePath, JSON.stringify(profile, null, 2) + "\n", "utf8");
    }

    return { synced: true, theme: chosen?.baseTheme || videoStyleId };
  } catch {
    return { synced: false };
  }
}

function handleSetDefault(rootDir, body) {
  const { kind, id } = body || {};
  if ((kind !== "carousel" && kind !== "video") || typeof id !== "string" || !SLUG.test(id)) {
    return { ok: false, error: "Invalid style selection" };
  }
  const data = scanStudioData(rootDir);
  const known = kind === "carousel"
    ? [...BUILTIN_CAROUSEL_IDS, ...data.carouselStyles.custom.map((c) => c.id)]
    : [...data.videoStyles.custom, ...data.videoStyles.sabrinaThemes].map((v) => v.id);
  if (!known.includes(id)) return { ok: false, error: "Unknown style" };
  const styleDir = path.join(rootDir, "style");
  fs.mkdirSync(styleDir, { recursive: true });
  const activePath = path.join(styleDir, "active.json");
  const current = safeJsonRead(activePath) || { carousel: "editorial-paper", video: "editorial" };
  current[kind] = id;
  fs.writeFileSync(activePath, JSON.stringify(current, null, 2) + "\n", "utf8");

  let editorSync = { synced: false };
  if (kind === "video") {
    editorSync = syncContentskillsProfile(rootDir, id);
  }
  return { ok: true, active: current, editorSync };
}

function serveFile(req, res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || "application/octet-stream";
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    if (isNaN(start) || isNaN(end) || start >= stat.size || end >= stat.size) {
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": end - start + 1,
      "Content-Type": contentType,
      "Cache-Control": "no-store"
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    "Content-Length": stat.size,
    "Accept-Ranges": "bytes",
    "Content-Type": contentType,
    "Cache-Control": "no-store"
  });
  fs.createReadStream(filePath).pipe(res);
}

function pingHttp(url) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 600 }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on("error", () => resolve(false));
    req.on("timeout", () => { req.destroy(); resolve(false); });
  });
}

function isPidAlive(pid) {
  if (!pid || typeof pid !== "number") return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === "EPERM";
  }
}

let embeddedDashboard = null;

async function ensureContentskillsServer() {
  const dir = trustedContentskills();
  if (!dir) return { ok: false, missing: true, error: "ContentSkills video dashboard is not installed yet." };
  const cs = { dir };
  const serveScript = path.join(cs.dir, "dashboard", "serve.mjs");

  // 1. Already running in-process for this exact workspace
  if (embeddedDashboard && embeddedDashboard.dir === cs.dir && embeddedDashboard.port) {
    return { ok: true, port: embeddedDashboard.port };
  }

  // 2. Already running externally for this exact workspace (recorded in .cache/dashboard.json)
  const notePath = path.join(cs.dir, ".cache", "dashboard.json");
  const saved = safeJsonRead(notePath);
  const savedPort = Number(saved?.port);
  if (savedPort && ((saved?.pid && isPidAlive(saved.pid)) || (await pingHttp(`http://127.0.0.1:${savedPort}/dashboard/`)))) {
    return { ok: true, port: savedPort };
  }

  // 3. Preferred & 100% sandbox-proof: import ContentSkills' dashboard/serve.mjs in-process on the first free port (4600-4609)
  try {
    const mod = await import(pathToFileURL(serveScript).href);
    if (typeof mod.start === "function") {
      let chosenPort = null;
      for (let p = 4600; p <= 4609; p++) {
        if (await isPortFree(p)) {
          chosenPort = p;
          break;
        }
      }
      const started = await mod.start(chosenPort ?? 0);
      embeddedDashboard = { dir: cs.dir, port: started.port, server: started.server };
      try {
        fs.mkdirSync(path.dirname(notePath), { recursive: true });
        fs.writeFileSync(notePath, JSON.stringify({ port: started.port, pid: process.pid }) + "\n", "utf8");
      } catch { /* ignore cache write failures in read-only dirs */ }
      return { ok: true, port: started.port };
    }
  } catch (err) {
    // Fall through to detached spawn fallback if dynamic import fails
  }

  // 4. Fallback: detached spawn
  const child = spawn(process.execPath, [serveScript, "4600"], {
    cwd: cs.dir,
    detached: true,
    stdio: "ignore"
  });
  child.unref();

  for (let i = 0; i < 40; i++) {
    const fresh = safeJsonRead(notePath);
    const livePort = Number(fresh?.port) || 4600;
    if ((fresh?.port && isPidAlive(fresh?.pid)) || (await pingHttp(`http://127.0.0.1:${livePort}/dashboard/`))) {
      return { ok: true, port: livePort };
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  return { ok: false, missing: false, error: "Could not start the local video dashboard automatically." };
}

function runServer(rootDir, port, stateFile) {
  const cs = detectContentskills(rootDir);
  const csThemesDir = cs.themesDir || path.join(os.homedir(), "contentskills", "docs", "readme", "themes");
  const blotatoIconPath = cs.iconPath || path.join(os.homedir(), "contentskills", ".claude-plugin", "icon.png");

  const server = http.createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    if (!localHost(req.headers.host, port)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" }).end("Forbidden");
      return;
    }
    let urlObj, reqPath;
    try {
      urlObj = new URL(req.url, `http://127.0.0.1:${port}`);
      reqPath = decodeURIComponent(urlObj.pathname);
    } catch {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" }).end("Bad request");
      return;
    }
    // A link to the page itself may come from anywhere (a chat, the video dashboard). Workspace data, files and
    // anything that changes or starts something are for Studio's own pages only.
    const open = req.method === "GET" && (["/", "/index.html", "/__health", "/_blotato-icon.png"].includes(reqPath) || reqPath.startsWith("/_cs-themes/"));
    if (!["GET", "HEAD", "POST"].includes(req.method) || (!open && !sameOrigin(req, port))) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" }).end("Forbidden");
      return;
    }

    if (reqPath === "/__health") {
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: true, root: rootDir, pid: process.pid, version: STUDIO_VERSION }));
      return;
    }

    if (reqPath === "/_blotato-icon.png") {
      return serveFile(req, res, blotatoIconPath);
    }

    if (reqPath === "/open-video-editor" && req.method === "GET") {
      const started = await ensureContentskillsServer();
      if (!started.ok) {
        res.writeHead(503, { "Content-Type": "text/html; charset=utf-8" });
        const nextStep = started.missing
          ? `<p>Ask your AI agent to run <code>setup https://github.com/blotato/contentskills</code> once, then click again.</p>`
          : `<p>ContentSkills is installed in this folder — ask your AI agent to type <code>open my dashboard</code> (or run <code>npm run link</code>), then refresh this tab.</p>`;
        res.end(`<!doctype html><html><body style="background:#0c0820;color:#efeaff;font-family:-apple-system,sans-serif;padding:40px;max-width:560px;margin:auto"><h2>Video Editor Not Running Yet</h2><p style="color:#a39cd6;line-height:1.6">${started.error}</p>${nextStep}</body></html>`);
        return;
      }
      const pageParam = urlObj.searchParams.get("page");
      const themeParam = urlObj.searchParams.get("theme");
      let target = `http://localhost:${started.port}/dashboard/`;
      if (pageParam === "gallery") {
        target = `http://localhost:${started.port}/dashboard/gallery.html`;
      } else {
        const data = scanStudioData(rootDir);
        const resolvedTheme = themeParam || data.videoStyles.activeStyle?.baseTheme || "editorial";
        const validThemes = new Set((data.videoStyles.sabrinaThemes || []).map((t) => t.id));
        if (validThemes.has(resolvedTheme) || SABRINA_THEME_MAP.has(resolvedTheme)) {
          target = `http://localhost:${started.port}/dashboard/?theme=${encodeURIComponent(resolvedTheme)}`;
        }
      }
      res.writeHead(302, { Location: target });
      res.end();
      return;
    }

    if (reqPath === "/api/studio" && req.method === "GET") {
      try {
        const data = scanStudioData(rootDir);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end(JSON.stringify(data));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: String(err?.message || err) }));
      }
      return;
    }

    if (reqPath === "/api/set-default" && req.method === "POST") {
      // A JSON content type cannot be sent by a plain cross-site form, so this also stops forged requests from
      // browsers that send no Origin header.
      if (!/^application\/json\b/i.test(req.headers["content-type"] || "")) {
        res.writeHead(415, { "Content-Type": "application/json" }).end(JSON.stringify({ ok: false, error: "Send JSON" }));
        return;
      }
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
        if (body.length > 65536) req.destroy();
      });
      req.on("end", () => {
        try {
          const parsed = JSON.parse(body || "{}");
          const result = handleSetDefault(rootDir, parsed);
          res.writeHead(result.ok ? 200 : 400, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify(result));
        } catch {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "Bad JSON" }));
        }
      });
      return;
    }

    if (req.method === "POST") {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
      return;
    }

    if (reqPath === "/" || reqPath === "/index.html") {
      return serveStudioPage(res);
    }

    if (reqPath.startsWith("/_cs-themes/")) {
      const name = path.basename(reqPath);
      if (!/^[a-z0-9-]+\.(jpg|png)$/i.test(name)) return serveFile(req, res, "");
      return serveFile(req, res, path.join(csThemesDir, name));
    }

    if (reqPath.startsWith("/files/")) {
      return serveFile(req, res, servable(rootDir, reqPath.slice("/files/".length)) || "");
    }

    serveFile(req, res, "");   // nothing else in the workspace is served
  });

  server.on("error", () => process.exit(1));
  server.listen(port, "127.0.0.1", () => {
    fs.writeFileSync(
      stateFile,
      JSON.stringify({ port, root: rootDir, pid: process.pid, version: STUDIO_VERSION }),
      "utf8"
    );
  });
}

function getHealth(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/__health`, { timeout: 800 }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          resolve(null);
        }
      });
    });
    req.on("error", () => resolve(null));
    req.on("timeout", () => { req.destroy(); resolve(null); });
  });
}

function isPortFree(port) {
  return new Promise((resolve) => {
    const s = http.createServer();
    s.once("error", () => resolve(false));
    s.once("listening", () => s.close(() => resolve(true)));
    s.listen(port, "127.0.0.1");
  });
}

function tryKillPid(pid) {
  if (!pid || pid === process.pid) return;
  try { process.kill(pid, "SIGTERM"); } catch { /* ignore */ }
}

async function main() {
  const args = parseArgs(process.argv);
  const rootDir = path.resolve(args.root || ".");
  const tab = (args.tab || "week").toLowerCase();
  const hash = crypto.createHash("sha1").update(rootDir).digest("hex").slice(0, 10);
  const stateFile = path.join(os.tmpdir(), `personal-brand-os-viewer-${hash}.json`);

  if (args.serve) {
    const port = Number(args.port || 4610);
    runServer(rootDir, port, stateFile);
    return;
  }

  let port = null;
  if (fs.existsSync(stateFile)) {
    const saved = safeJsonRead(stateFile);
    if (saved?.port && saved?.root && path.resolve(saved.root) === rootDir) {
      const h = await getHealth(saved.port);
      const aliveSame = (h?.ok && path.resolve(h.root) === rootDir) || isPidAlive(saved.pid);
      if (aliveSame) {
        const runningVer = h?.version || saved.version;
        if (!args.restart && runningVer === STUDIO_VERSION) {
          port = saved.port;
        } else {
          tryKillPid(h?.pid || saved.pid);
          await new Promise((r) => setTimeout(r, 250));
        }
      }
    }
  }

  if (!port) {
    for (let p = 4610; p <= 4625; p++) {
      const h = await getHealth(p);
      if (h?.ok && path.resolve(h.root) === rootDir) {
        if (!args.restart && h.version === STUDIO_VERSION) {
          port = p;
          break;
        }
        tryKillPid(h.pid);
        await new Promise((r) => setTimeout(r, 250));
      }
      if (await isPortFree(p)) {
        port = p;
        break;
      }
    }
    if (!port) {
      console.error("Could not find a free localhost port between 4610 and 4625.");
      process.exit(1);
    }

    const child = spawn(
      process.execPath,
      [process.argv[1], "--serve", "--root", rootDir, "--port", String(port)],
      { detached: true, stdio: "ignore" }
    );
    child.unref();

    let ready = false;
    for (let i = 0; i < 30; i++) {
      const h = await getHealth(port);
      if (h?.ok && path.resolve(h.root) === rootDir && h.version === STUDIO_VERSION) {
        ready = true;
        break;
      }
      const st = safeJsonRead(stateFile);
      if (st?.pid === child.pid && st?.port === port && st?.version === STUDIO_VERSION && isPidAlive(child.pid)) {
        ready = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!ready) {
      console.error("Studio server did not start in time.");
      process.exit(1);
    }
  }

  const tabHash = tab === "carousels" ? "#carousels" : tab === "videos" ? "#videos" : "";
  const url = `http://localhost:${port}/${tabHash}`;
  if (!args.noOpen) openBrowser(url);
  console.log(
    JSON.stringify(
      {
        ok: true,
        url,
        urls: {
          weeklyBoard: `http://localhost:${port}/`,
          carouselStyles: `http://localhost:${port}/#carousels`,
          videoStyles: `http://localhost:${port}/#videos`
        },
        root: rootDir,
        port,
        version: STUDIO_VERSION
      },
      null,
      2
    )
  );
}

main();
