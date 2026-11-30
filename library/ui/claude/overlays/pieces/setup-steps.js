import {C, EDGE, stage, group, rr, circle, text, node, topBar} from '../../ui.js';

// A closing "how to set this up" screen in the app's look: a title, numbered steps that land one by one (anything in
// "double quotes" is shown in orange, as the words to type) and one closing line. It fills the frame.
// Timing: step i lands at `first + i * every`; the closing line one `every` after the last step.
export const meta = {duration: 6.5, live: true};
export const defaults = {
  title: 'How to set this up 👇',
  steps: ['Open your coding agent', 'Type "setup"', 'Type "make a video"'],
  note: '', first: 0.45, every: 0.85, size: 50,
};

const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

/** Greedy wrap by an estimate of Inter's width (no measuring, so the layout is the same in every renderer). */
function wrap(s, max) {
  const lines = [];
  for (const para of String(s).split('\n')) {                       // "\n" in a step forces a break
    lines.push('');
    for (const w of para.trim().split(/\s+/)) {
      const cur = lines[lines.length - 1];
      if (cur && (cur + ' ' + w).length > max) lines.push(w); else lines[lines.length - 1] = cur ? cur + ' ' + w : w;
    }
  }
  return lines;
}

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, svg = stage(el), base = group(svg), live = group(svg);
  topBar(base);
  const size = Number(p.size), lineH = size * 1.42, max = Math.floor(822 / (size * .54));
  const rows = p.steps.map(s => wrap(s, max));
  let y = 440; const boxes = rows.map(lines => { const h = 92 + lines.length * lineH, b = {y, h}; y += h + 26; return b; });
  const noteY = y + 78;
  return {
    seek(t) {
      live.replaceChildren();
      const a0 = ease(t / .3);
      text(live, 540, 320 + (1 - a0) * 24, p.title, 74, 700, C.text, 'middle', {opacity: a0});
      rows.forEach((lines, i) => {
        const a = ease((t - (p.first + i * p.every)) / .28); if (a <= 0) return;
        const {y: by, h} = boxes[i], g = group(live, {opacity: a, transform: `translate(0 ${(1 - a) * 36})`});
        rr(g, 50, by, 1030, by + h, 36, C.surf, EDGE);
        circle(g, 122, by + h / 2, 40, C.orange); text(g, 122, by + h / 2, String(i + 1), 46, 700, '#fff', 'middle');
        let quoted = false;
        lines.forEach((ln, k) => {
          const tx = text(g, 190, by + h / 2 + (k - (lines.length - 1) / 2) * lineH, '', size, 500, C.text);
          for (const part of ln.split(/(")/)) {                       // words inside "quotes" are what you type: orange
            if (part === '"') { if (quoted) { node(tx, 'tspan', {fill: C.orangeHot, 'font-weight': 650}, '"'); quoted = false; } else { quoted = true; node(tx, 'tspan', {fill: C.orangeHot, 'font-weight': 650}, '"'); } continue; }
            if (part) node(tx, 'tspan', quoted ? {fill: C.orangeHot, 'font-weight': 650} : {}, part);
          }
        });
      });
      if (p.note) {
        const a = ease((t - (p.first + rows.length * p.every)) / .3);
        if (a > 0) {
          const w = Math.min(960, String(p.note).length * 31 + 110), s = .9 + .1 * a;
          const g = group(live, {opacity: a, transform: `translate(540 ${noteY}) scale(${s}) translate(-540 ${-noteY})`});
          rr(g, 540 - w / 2, noteY - 62, 540 + w / 2, noteY + 62, 62, C.orange);
          text(g, 540, noteY, p.note, 54, 700, '#fff', 'middle');
        }
      }
    },
  };
}
