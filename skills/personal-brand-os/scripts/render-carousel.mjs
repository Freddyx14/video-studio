#!/usr/bin/env node
/**
 * Zero-install Carousel Renderer for Personal Brand OS.
 * Renders styled HTML/CSS carousel slides (4:5 1080x1350 or 1:1 1080x1080)
 * using the user's style.json + slides.json into crisp PNGs via local Chrome/Chromium/Edge
 * (no npm install required; optional preview.html only with --preview).
 *
 * Usage:
 *   node render-carousel.mjs --style style/carousels/<slug>/style.json --slides slides.json --out weeks/2026-11-30/01-mon-ig-carousel
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    if (key === "--preview") {
      args.preview = true;
    } else if (key.startsWith("--") && i + 1 < argv.length) {
      args[key.slice(2)] = argv[++i];
    }
  }
  return args;
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightText(text, highlight, accentColor, template) {
  const safe = escapeHtml(text);
  if (!highlight) return safe;
  const safeHighlight = escapeHtml(highlight);
  const idx = safe.toLowerCase().indexOf(safeHighlight.toLowerCase());
  if (idx === -1) return safe;
  const before = safe.slice(0, idx);
  const match = safe.slice(idx, idx + safeHighlight.length);
  const after = safe.slice(idx + safeHighlight.length);
  if (template === "bold-creator") {
    return `${before}<span class="hl-pill">${match}</span>${after}`;
  }
  return `${before}<span class="hl-accent">${match}</span>${after}`;
}

function findFileRecursive(dir, targetName, maxDepth = 5) {
  if (!dir || maxDepth < 0 || !fs.existsSync(dir)) return null;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isFile() && ent.name === targetName) return full;
    if (ent.isDirectory()) {
      const hit = findFileRecursive(full, targetName, maxDepth - 1);
      if (hit) return hit;
    }
  }
  return null;
}

function findBrowserBinary() {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(scriptDir, "..", "..", "..");
  const headlessName = "chrome-headless-shell" + (process.platform === "win32" ? ".exe" : "");
  const bundledCandidates = [
    path.join(process.cwd(), ".tools", "browser"),
    path.join(repoRoot, ".tools", "browser"),
    path.join(os.homedir(), "contentskills", ".tools", "browser")
  ];

  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
  ].filter(Boolean);

  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  for (const dir of bundledCandidates) {
    const found = findFileRecursive(dir, headlessName, 5);
    if (found) return found;
  }
  for (const cmd of ["google-chrome", "chromium", "chromium-browser"]) {
    try {
      const resolved = execFileSync("which", [cmd], { encoding: "utf8" }).trim();
      if (resolved) return resolved;
    } catch {
      // continue
    }
  }
  return null;
}

// style.json is a workspace file, and its values are written into a <style> block: only plain colours and font
// names get through, so a crafted value cannot close the block or pull in anything from the network.
const COLOR = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\(\s*[\d.]+%?(\s*[,\s/]\s*[\d.]+%?){2,3}\s*\))$/i;
const FONT = /^[a-z0-9][a-z0-9 ._-]{0,47}$/i;
const TEMPLATES = ["editorial-paper", "dark-neon", "bold-creator"];
const only = (pattern, value) => (typeof value === "string" && pattern.test(value.trim()) ? value.trim() : undefined);

/** A copy of the style with every value that reaches the CSS checked; anything else falls back to the template's default. */
function safeStyle(style) {
  const colors = {}, fonts = {};
  for (const key of ["paper", "ink", "accent", "accent2"]) colors[key] = only(COLOR, style?.colors?.[key]);
  for (const key of ["display", "text"]) fonts[key] = only(FONT, style?.fonts?.[key]);
  const template = TEMPLATES.includes(style?.carousel?.template) ? style.carousel.template : "editorial-paper";
  return { ...style, colors, fonts, carousel: { ...style?.carousel, template } };
}

function resolveThemeDefaults(style) {
  const tpl = style?.carousel?.template || "editorial-paper";
  const presets = {
    "editorial-paper": {
      bg: style?.colors?.paper || "#FAF7F2",
      surface: "#FFFFFF",
      text: style?.colors?.ink || "#18181B",
      muted: "#57534E",
      accent: style?.colors?.accent || "#D95D39",
      accent2: style?.colors?.accent2 || "#2A9D8F",
      border: "rgba(24, 24, 27, 0.14)",
      displayFont: `'${style?.fonts?.display || "Georgia"}', Georgia, 'Times New Roman', serif`,
      bodyFont: `'${style?.fonts?.text || "Inter"}', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
    },
    "dark-neon": {
      bg: style?.colors?.ink || "#0E1015",
      surface: "#171B24",
      text: style?.colors?.paper || "#F4F6FA",
      muted: "#9CA3AF",
      accent: style?.colors?.accent || "#38BDF8",
      accent2: style?.colors?.accent2 || "#22C55E",
      border: "rgba(244, 246, 250, 0.14)",
      displayFont: `'${style?.fonts?.display || "Inter"}', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,
      bodyFont: `'${style?.fonts?.text || "Inter"}', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
    },
    "bold-creator": {
      bg: style?.colors?.paper || "#FFFDF7",
      surface: "#FFFFFF",
      text: style?.colors?.ink || "#111111",
      muted: "#3F3F46",
      accent: style?.colors?.accent || "#FFD23F",
      accent2: style?.colors?.accent2 || "#FF5A36",
      border: "#111111",
      displayFont: `'${style?.fonts?.display || "Montserrat"}', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,
      bodyFont: `'${style?.fonts?.text || "Inter"}', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
    }
  };
  return { template: tpl, ...(presets[tpl] || presets["editorial-paper"]) };
}

function buildSlideCss(t, width, height) {
  const isDark = t.template === "dark-neon";
  const isBold = t.template === "bold-creator";
  const gridBg = isDark
    ? "background-image: radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px); background-size: 32px 32px;"
    : isBold
      ? "background-image: radial-gradient(rgba(17,17,17,0.07) 1.5px, transparent 1.5px); background-size: 28px 28px;"
      : "";

  return `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      background: ${t.bg};
      color: ${t.text};
      font-family: ${t.bodyFont};
      -webkit-font-smoothing: antialiased;
    }
    .canvas {
      position: relative;
      width: ${width}px;
      height: ${height}px;
      padding: 84px 86px 76px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background-color: ${t.bg};
      ${gridBg}
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 26px;
      border-bottom: ${isBold ? "3px solid " + t.border : "1.5px solid " + t.border};
    }
    .brand-lockup {
      display: flex;
      align-items: center;
      gap: 16px;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.01em;
    }
    .brand-dot {
      width: 14px;
      height: 14px;
      border-radius: 999px;
      background: ${t.accent};
      ${isBold ? "border: 2.5px solid #111;" : ""}
    }
    .brand-handle {
      color: ${t.muted};
      font-weight: 500;
      margin-left: 6px;
    }
    .slide-num {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: ${t.muted};
      font-variant-numeric: tabular-nums;
    }
    .main {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 34px;
      padding: 36px 0;
    }
    .eyebrow {
      display: inline-flex;
      align-self: flex-start;
      align-items: center;
      padding: ${isBold ? "10px 22px" : "8px 18px"};
      border-radius: ${isBold ? "12px" : "999px"};
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      ${isBold
        ? `background: ${t.accent}; color: #111; border: 3px solid #111; box-shadow: 5px 5px 0 #111;`
        : isDark
          ? `background: rgba(56, 189, 248, 0.14); color: ${t.accent}; border: 1.5px solid rgba(56, 189, 248, 0.35);`
          : `background: rgba(217, 93, 57, 0.10); color: ${t.accent}; border: 1.5px solid rgba(217, 93, 57, 0.28);`}
    }
    .big-num {
      font-family: ${t.displayFont};
      font-size: 112px;
      line-height: 0.9;
      font-weight: 900;
      color: ${t.accent};
      ${isBold ? "-webkit-text-stroke: 3px #111;" : ""}
      letter-spacing: -0.04em;
    }
    h1 {
      font-family: ${t.displayFont};
      font-size: 84px;
      line-height: 1.06;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: ${t.text};
    }
    h1.point-title {
      font-size: 72px;
      line-height: 1.09;
    }
    .hl-accent {
      color: ${t.accent};
    }
    .hl-pill {
      background: ${t.accent};
      color: #111;
      padding: 2px 14px 6px;
      border-radius: 14px;
      border: 3px solid #111;
      display: inline-block;
      line-height: 1.02;
    }
    .body {
      font-size: 38px;
      line-height: 1.42;
      font-weight: 450;
      color: ${t.muted};
      max-width: 880px;
    }
    .callout-card {
      padding: 36px 40px;
      border-radius: 24px;
      background: ${t.surface};
      border: ${isBold ? "3.5px solid #111" : "1.5px solid " + t.border};
      ${isBold ? "box-shadow: 10px 10px 0 #111;" : isDark ? "box-shadow: 0 24px 60px rgba(0,0,0,0.45);" : "box-shadow: 0 18px 40px rgba(24,24,27,0.06);"}
    }
    .bullets {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .bullets li {
      display: flex;
      align-items: flex-start;
      gap: 20px;
      font-size: 34px;
      line-height: 1.38;
      color: ${t.text};
      font-weight: 500;
    }
    .bullet-mark {
      flex-shrink: 0;
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: ${t.accent};
      color: ${isBold || isDark ? "#111" : "#FFF"};
      font-size: 20px;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: 5px;
      ${isBold ? "border: 2.5px solid #111;" : ""}
    }
    .cta-box {
      display: inline-flex;
      align-self: flex-start;
      align-items: center;
      gap: 14px;
      margin-top: 8px;
      padding: 24px 36px;
      border-radius: 20px;
      font-size: 34px;
      font-weight: 800;
      background: ${t.accent};
      color: ${isBold || isDark ? "#111" : "#FFF"};
      ${isBold ? "border: 3.5px solid #111; box-shadow: 8px 8px 0 #111;" : ""}
    }
    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 26px;
      border-top: ${isBold ? "3px solid " + t.border : "1.5px solid " + t.border};
      font-size: 24px;
      color: ${t.muted};
    }
    .swipe {
      font-weight: 700;
      color: ${t.text};
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .progress {
      display: flex;
      gap: 8px;
    }
    .progress span {
      height: 8px;
      width: 28px;
      border-radius: 999px;
      background: ${t.border};
    }
    .progress span.active {
      width: 58px;
      background: ${t.accent};
    }
  `;
}

function buildSlideInnerHtml(slide, idx, total, style, theme) {
  const brandName = escapeHtml(style?.brand?.displayName || "Your Brand");
  const handle = escapeHtml(style?.brand?.handle || "@yourhandle");
  const numStr = `${String(idx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  const isCover = slide.type === "cover" || idx === 0;
  const isCta = slide.type === "cta" || idx === total - 1;

  const progressDots = Array.from({ length: total }, (_, i) =>
    `<span class="${i === idx ? "active" : ""}"></span>`
  ).join("");

  const headlineHtml = highlightText(
    slide.headline || "",
    slide.highlight,
    theme.accent,
    theme.template
  );

  let mainContent = "";
  if (slide.eyebrow) {
    mainContent += `<div class="eyebrow">${escapeHtml(slide.eyebrow)}</div>`;
  }
  if (!isCover && !isCta && slide.number) {
    mainContent += `<div class="big-num">${escapeHtml(slide.number)}</div>`;
  }
  mainContent += `<h1 class="${isCover ? "" : "point-title"}">${headlineHtml}</h1>`;

  if (Array.isArray(slide.bullets) && slide.bullets.length > 0) {
    const items = slide.bullets
      .map(
        (b, bi) =>
          `<li><span class="bullet-mark">${bi + 1}</span><span>${escapeHtml(b)}</span></li>`
      )
      .join("");
    mainContent += `<div class="callout-card"><ul class="bullets">${items}</ul></div>`;
  } else if (slide.body) {
    const wrapCard = !isCover && !isCta && theme.template !== "editorial-paper";
    mainContent += wrapCard
      ? `<div class="callout-card"><p class="body" style="color: ${theme.text}">${escapeHtml(slide.body)}</p></div>`
      : `<p class="body">${escapeHtml(slide.body)}</p>`;
  }

  if (isCta && slide.ctaBadge) {
    mainContent += `<div class="cta-box">${escapeHtml(slide.ctaBadge)}</div>`;
  }

  const swipeLabel = isCta ? "Save &amp; Share" : "Swipe →";

  return `
    <div class="canvas">
      <div class="topbar">
        <div class="brand-lockup">
          <span class="brand-dot"></span>
          <span>${brandName}</span>
          <span class="brand-handle">${handle}</span>
        </div>
        <div class="slide-num">${numStr}</div>
      </div>
      <div class="main">
        ${mainContent}
      </div>
      <div class="footer">
        <div class="progress">${progressDots}</div>
        <div class="swipe">${swipeLabel}</div>
      </div>
    </div>
  `;
}

function main() {
  const args = parseArgs(process.argv);
  if (!args.style || !args.slides || !args.out) {
    console.error("Usage: node render-carousel.mjs --style <style.json> --slides <slides.json> --out <output-dir>");
    process.exit(1);
  }

  const style = safeStyle(JSON.parse(fs.readFileSync(args.style, "utf8")));
  const deck = JSON.parse(fs.readFileSync(args.slides, "utf8"));
  const slides = deck.slides || [];
  if (!slides.length) {
    console.error("Error: slides.json contains no slides.");
    process.exit(1);
  }

  const aspect = deck.aspect || style?.carousel?.aspect || "4:5";
  const width = 1080;
  const height = aspect === "1:1" ? 1080 : 1350;
  const theme = resolveThemeDefaults(style);
  const css = buildSlideCss(theme, width, height);

  fs.mkdirSync(args.out, { recursive: true });

  const browser = findBrowserBinary();
  const renderedPngs = [];
  const tempHtmlFiles = [];
  const slideCardsForPreview = [];
  const chromeProfileDir = path.join(os.tmpdir(), `brand-os-chrome-${process.pid}`);
  let chromeOk = Boolean(browser);
  let chromeError = null;

  try {
    if (browser) {
      fs.mkdirSync(chromeProfileDir, { recursive: true });
    }

    for (let i = 0; i < slides.length; i++) {
      const num = String(i + 1).padStart(2, "0");
      const inner = buildSlideInnerHtml(slides[i], i, slides.length, style, theme);
      const fullDoc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:" />
<style>${css}</style>
</head>
<body>${inner}</body>
</html>`;

      const slideHtmlPath = path.resolve(args.out, `_slide-${num}.html`);
      const slidePngPath = path.resolve(args.out, `slide-${num}.png`);
      fs.writeFileSync(slideHtmlPath, fullDoc, "utf8");
      tempHtmlFiles.push(slideHtmlPath);

      if (chromeOk) {
        try {
          execFileSync(
            browser,
            [
              "--headless=new",
              `--user-data-dir=${chromeProfileDir}`,
              "--disable-gpu",
              "--no-first-run",
              "--no-default-browser-check",
              "--disable-crash-reporter",
              "--hide-scrollbars",
              `--window-size=${width},${height}`,
              "--force-device-scale-factor=1",
              `--screenshot=${slidePngPath}`,
              pathToFileURL(slideHtmlPath).href
            ],
            { stdio: "pipe", timeout: 30000 }
          );
          if (fs.existsSync(slidePngPath)) {
            renderedPngs.push(slidePngPath);
          } else {
            chromeOk = false;
          }
        } catch (err) {
          chromeOk = false;
          chromeError = String(err?.stderr || err?.message || err).slice(0, 240);
        }
      }

      slideCardsForPreview.push({ num, png: `slide-${num}.png`, inner });
    }
  } finally {
    try { fs.rmSync(chromeProfileDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }

  // Clean up temporary individual slide HTMLs only if all PNGs rendered
  const allPngsReady = chromeOk && renderedPngs.length === slides.length;
  if (allPngsReady) {
    for (const f of tempHtmlFiles) {
      try { fs.unlinkSync(f); } catch { /* ignore */ }
    }
  }

  // Only write optional standalone preview.html when explicitly requested (--preview) or when Chrome failed
  let previewPath = null;
  if (args.preview || !allPngsReady) {
    previewPath = path.resolve(args.out, "preview.html");
    const previewHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src file: data:; frame-src file:" />
<title>Carousel Preview — ${escapeHtml(style?.brand?.handle || "Personal Brand OS")}</title>
<style>
  body { margin: 0; padding: 32px; background: #111318; color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  header { max-width: 1400px; margin: 0 auto 24px; display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 12px; }
  h1 { font-size: 20px; margin: 0; }
  .meta { color: #a1a1aa; font-size: 14px; }
  .grid { max-width: 1400px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 20px; }
  .card { background: #1c1f26; border: 1px solid #2b2f3a; border-radius: 14px; padding: 12px; }
  .card img { width: 100%; height: auto; border-radius: 8px; display: block; }
  .label { margin-top: 8px; font-size: 13px; color: #a1a1aa; display: flex; justify-content: space-between; }
  .iframe-wrap { width: 100%; aspect-ratio: ${width} / ${height}; overflow: hidden; border-radius: 8px; position: relative; }
  .iframe-wrap iframe { width: ${width}px; height: ${height}px; border: 0; transform: scale(0.26); transform-origin: top left; pointer-events: none; }
</style>
</head>
<body>
  <header>
    <h1>${escapeHtml(style?.brand?.displayName || "Carousel Preview")} · ${escapeHtml(style?.brand?.handle || "")}</h1>
    <div class="meta">Style: <strong>${escapeHtml(theme.template)}</strong> · ${slides.length} slides · ${width}×${height}px</div>
  </header>
  <div class="grid">
    ${slideCardsForPreview
      .map(
        (c) => `<div class="card">
          ${
            allPngsReady
              ? `<img src="${c.png}" alt="Slide ${c.num}" />`
              : `<div class="iframe-wrap"><iframe src="_slide-${c.num}.html"></iframe></div>`
          }
          <div class="label"><span>Slide ${c.num}</span><span>${allPngsReady ? c.png : "HTML preview"}</span></div>
        </div>`
      )
      .join("\n")}
  </div>
</body>
</html>`;
    fs.writeFileSync(previewPath, previewHtml, "utf8");
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        template: theme.template,
        dimensions: `${width}x${height}`,
        chromeFound: Boolean(browser),
        pngsRendered: allPngsReady,
        chromeError: allPngsReady ? null : chromeError,
        previewHtml: previewPath,
        renderedPngs
      },
      null,
      2
    )
  );
}

main();
