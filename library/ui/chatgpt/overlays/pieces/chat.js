import {SCREEN, C, clamp, easeOut, stage, group, node, rr, circle, text, measure, show, phone, topBar, replyBar, loadPicture, accentOf, clipRect} from '../../ui.js';

// The ChatGPT app's chat right after a message is sent: your picture (optional) and your message as a bubble on the
// right, then the answer on the left in one of three forms:
//   - a picture being made (the default): the status line ("Thinking", then "Sketching it out") shimmers over a dot
//     grid that ripples; with `result` the finished picture resolves out of the grid at `resultAt`;
//   - `reply`: a plain answer that streams in word by word from `replyAt`;
//   - `grid: false` and no reply: only the status line.
// The screen cuts in whole, like a screen recording. Times are seconds into the overlay.
// Props: text (your message or command), image (the picture you sent), statuses, statusHold (seconds the first status
// shows), grid, result (the finished picture), resultAt, reply, replyAt, replyFor, placeholder, accent (the app's
// accent colour: blue here, "#000000" for the app's default black and grey), x / y / width (the screen).
export const meta = {duration: 1.6, live: true};
export const defaults = {text: '/poster', image: '', statuses: ['Thinking', 'Sketching it out'], statusHold: .25, grid: true, result: '', resultAt: 1.2,
  reply: '', replyAt: .5, replyFor: 1.2, placeholder: 'Ask ChatGPT', accent: C.blue, x: SCREEN.x, y: SCREEN.y, width: SCREEN.width};

const COLS = 22, ROWS = 30, PITCH = 28, GRID = {x: 58, y: 612};

/** Break a string into lines that fit `width`. */
function wrap(svg, s, width, size) {
  const lines = []; let line = '';
  for (const word of String(s).split(/\s+/).filter(Boolean)) { const next = line ? line + ' ' + word : word; if (line && measure(svg, next, size) > width) { lines.push(line); line = word; } else line = next; }
  if (line) lines.push(line);
  return lines;
}

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, svg = stage(el), [pic, made] = await Promise.all([loadPicture(p.image), loadPicture(p.result)]);
  const g = phone(svg, p), tint = accentOf(p.accent);
  // your turn: the picture hangs from the top right (the top bar's buttons float over it), the message under it
  let y = 40;
  if (pic) { const s = Math.min(330 / pic.width, 330 / pic.height), w = pic.width * s, h = pic.height * s; node(g, 'image', {href: pic.href, x: 790 - w, y: 8, width: w, height: h}); y = 8 + h + 17; }
  else y = 170;
  topBar(g, svg, {mode: 'chat'});
  if (p.title) text(g, 390, 76, p.title, 34, 600, C.text, 'middle');
  const lines = String(p.text).split('\n').flatMap(line => wrap(svg, line, 560, 36)), bw = Math.max(...lines.map(s => measure(svg, s, 36)), 20) + 72, bh = 48 + lines.length * 48;
  rr(g, 790 - bw, y, bw, bh, 48, tint.bubble);
  lines.forEach((s, i) => text(g, 790 - bw + 36, y + 49 + i * 48, s, 36, 400, tint.bubbleText));
  const answerY = y + bh + 94;

  // the answer
  const status = text(g, 35, answerY, '', 33, 400, C.muted), dots = [], grid = group(g), words = [];
  const usesGrid = p.grid && !p.reply, gy = answerY + 67;
  if (usesGrid) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (gy + r * PITCH < 1490) dots.push({c, r, n: circle(grid, GRID.x + c * PITCH, gy + r * PITCH, 1, tint.dots)});
  let picture = null, tour = null;
  if (made && p.resultTour?.length) {
    tour = imageTour(g, svg, made, {x: 35, y: gy - 30, width: 750, height: Math.min(850, 1415 - (gy - 30))}, p.resultTour);
  } else if (made) {
    const box = {w: 600, h: 1490 - gy - 20}, s = Math.min(box.w / made.width, box.h / made.height), w = made.width * s, h = made.height * s;
    picture = node(g, 'image', {href: made.href, x: 35, y: gy - 30, width: w, height: h, 'clip-path': clipRect(svg, 35, gy - 30, w, h, 28)});
  }
  if (p.reply) {
    let ly = answerY;
    for (const line of wrap(svg, p.reply, 740, 36)) { let x = 35; for (const w of line.split(' ')) { words.push(text(g, x, ly, w, 36, 400, C.text)); x += measure(svg, w + ' ', 36); } ly += 54; }
  }
  const busyBar = group(g);
  replyBar(busyBar, svg, {placeholder: p.placeholder, busy: true, send: tint.send});
  const readyBar = tour ? group(g) : null;
  if (readyBar) replyBar(readyBar, svg, {placeholder: p.placeholder, busy: false, send: tint.send});

  let label = null;
  return {
    seek(t) {
      const done = made && t >= p.resultAt, answering = p.reply && t >= p.replyAt;
      const now = done && tour ? 'Image created' : done || answering ? '' : p.statuses[t < p.statusHold || p.statuses.length < 2 ? 0 : 1] ?? '';
      if (now !== label) { status.textContent = now; label = now; }
      status.setAttribute('opacity', done && tour ? 1 : .72 + .28 * Math.sin(t * 5 + 1));                                   // the status line shimmers
      if (usesGrid) {
        const rise = clamp((t - .1) / .5), fade = done ? 1 - clamp((t - p.resultAt) / .25) : 1;
        show(grid, fade > 0);
        if (fade > 0) for (const d of dots) {
          const wave = .5 + .5 * Math.sin(d.c * .34 + d.r * .27 - t * 4.6), blob = Math.pow(wave, 3) * rise;
          d.n.setAttribute('r', (.9 + 3.3 * blob).toFixed(2)); d.n.setAttribute('opacity', ((.22 + .78 * blob) * fade).toFixed(2));
        }
      }
      if (tour) {
        tour.seek(done ? clamp((t - p.resultAt) / Math.max(.01, (p.life ?? meta.duration) - p.resultAt)) : 0);
        show(tour.root, done);
        tour.root.setAttribute('opacity', done ? easeOut((t - p.resultAt) / .15) : 0);
        show(busyBar, !done); show(readyBar, done);
      }
      if (picture) { show(picture, done); if (done) picture.setAttribute('opacity', easeOut((t - p.resultAt) / .3)); }
      if (words.length) { const n = answering ? Math.ceil(clamp((t - p.replyAt) / Math.max(.05, p.replyFor)) * words.length) : 0; words.forEach((w, i) => show(w, i < n)); }
    },
  };
}


// Scroll the real result inside the assistant reply; the prompt, ChatGPT header, and reply bar stay visible.
// Keyframes are normalized progress, zoom (1 = complete image), and x/y pan travel. No source pixels are altered.
function imageTour(g, svg, made, box, keyframes) {
  const root=group(g), fit=Math.min(box.width/made.width,box.height/made.height);
  const clip=clipRect(svg,box.x,box.y,box.width,box.height,24);
  const shape=svg.querySelector(`#${clip.slice(5,-1)} rect`);
  const viewport=group(root,{'clip-path':clip});
  const picture=node(viewport,'image',{href:made.href,x:box.x,y:box.y,width:made.width*fit,height:made.height*fit,preserveAspectRatio:'xMidYMid meet'});
  const scrollV=rr(root,box.x+box.width-6,box.y+5,3,60,2,'#646B72',{opacity:0});
  const scrollH=rr(root,box.x+5,box.y+box.height-6,60,3,2,'#646B72',{opacity:0});
  const points=keyframes.map(v=>({at:v.at,zoom:v.zoom??1,x:v.x??.5,y:v.y??.5})).sort((a,b)=>a.at-b.at);
  return {root,seek(progress) {
    let a=points[0],b=a;
    for(let i=1;i<points.length;i++){b=points[i];if(progress<=b.at)break;a=b;}
    const t=clamp((progress-a.at)/Math.max(.001,b.at-a.at)),e=t*t*(3-2*t);
    const mix=k=>a[k]+(b[k]-a[k])*e;
    const w=made.width*fit*mix('zoom'),h=made.height*fit*mix('zoom'),vh=Math.min(box.height,h);
    const px=clamp(mix('x')),py=clamp(mix('y'));
    const dx=w<box.width?(box.width-w)/2:-(w-box.width)*px,dy=h<vh?0:-(h-vh)*py;
    shape.setAttribute('height',vh.toFixed(2));
    picture.setAttribute('x',(box.x+dx).toFixed(2));picture.setAttribute('y',(box.y+dy).toFixed(2));
    picture.setAttribute('width',w.toFixed(2));picture.setAttribute('height',h.toFixed(2));
    const sh=Math.min(vh-10,(vh-10)*vh/h),sw=Math.min(box.width-10,(box.width-10)*box.width/w);
    scrollV.setAttribute('height',sh);scrollV.setAttribute('y',box.y+5+(vh-10-sh)*py);scrollV.setAttribute('opacity',h>vh?.4:0);
    scrollH.setAttribute('width',sw);scrollH.setAttribute('x',box.x+5+(box.width-10-sw)*px);scrollH.setAttribute('y',box.y+vh-6);scrollH.setAttribute('opacity',w>box.width?.4:0);
  }};
}
