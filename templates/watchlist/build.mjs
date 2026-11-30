// Watch list: a talking-head "N videos to watch" listicle. One media window sits under the speaker the whole time: an
// animated clip during the hook, then one video card per item (cut in hard just before the item's number word, on
// screen until the next), then the clip again over the closing ask. Captions run inside the window.
// The rules it follows are in README.md, "The rules".
import {copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {extname, join} from 'node:path';

const WINDOW = {x: 70, y: 930, width: 940};                                  // library/ui/watchlist/ui.js
const cardHeight = w => Math.round(w * 9 / 16) + Math.round(w * .185);       // library/ui/watchlist/overlays/pieces/video-card.js
const LEAD = .07;                // the card lands two frames before the number is spoken
const KIT = 'ui/watchlist';
const NUMBER_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const bare = s => String(s).toLowerCase().replace(/[^a-z0-9#]/g, '');
const r3 = x => Math.round(x * 1000) / 1000;

export default async function build(ctx) {
  const {spec, dir, project} = ctx, items = spec.items ?? [];
  if (!spec.video) throw Error('The spec needs "video": the recording (cut it first with npm run cut, or add "uncut": true for a clip that is already edited).');
  if (!items.length) throw Error('The spec needs "items": one entry per recommended video.');

  // 1. The footage: 1080x1920, face track, word timings.
  if (!existsSync(join(dir, 'footage.mp4')) || spec.refresh) {
    const args = ['pipeline/footage.mjs', project, ctx.resolve(spec.video)];
    if (spec.words) args.push(ctx.resolve(spec.words));
    args.push('--theme', spec.theme ?? 'modern');
    if (spec.uncut) args.push('--uncut');
    ctx.run('node', args, 'Preparing the footage');
  }
  const words = JSON.parse(readFileSync(join(dir, 'words.json'), 'utf8')).words, faces = JSON.parse(readFileSync(join(dir, 'faces.json'), 'utf8'));
  const duration = faces.duration, win = {...WINDOW, ...spec.window}, height = cardHeight(win.width);

  // 2. When each item starts: "at" (seconds), or the spoken word that opens it ("says", default the item's number).
  let from = 0;
  const starts = items.map((item, i) => {
    if (typeof item.at === 'number') { from = words.findIndex(w => w.start >= item.at); return item.at; }
    const wanted = item.says ? [bare(item.says)] : [String(i + 1), NUMBER_WORDS[i], `#${i + 1}`, i === 1 ? 'to' : null, i === 3 ? 'for' : null].filter(Boolean);
    const j = words.findIndex((w, k) => k >= from && wanted.includes(bare(w.text ?? w.word)) && (item.says || k === 0 || /[.!?,]$/.test(words[k - 1].text ?? '') || w.start - words[k - 1].end > .12 || bare(words[k - 1].text) === 'number' || (words[k + 1]?.start ?? 1e9) - w.start > .25));      // said on its own: after a sentence, a pause, "number", or held before the next word
    if (j < 0) throw Error(`Item ${i + 1}: could not hear where it starts. Give it "at" (seconds) or "says" (the word that opens it). The words: ${words.map(w => `${w.start.toFixed(1)} ${w.text}`).join(' | ')}`);
    from = j + 1;
    return words[bare(words[j - 1]?.text) === 'number' ? j - 1 : j].start;
  });
  const cta = spec.cta === false ? null : (spec.cta ?? {});
  const ctaAt = !cta ? duration : typeof cta.at === 'number' ? cta.at : (() => {
    const tail = words.findIndex((w, k) => k >= from && /[.!?]$/.test(words[k - 1]?.text ?? '') && /^(make|so|and|follow|save|send|share|tag|dm|comment|subscribe|like|if|hit)$/.test(bare(w.text)) && w.start >= duration - 10);
    return tail < 0 ? duration : words[tail].start;
  })();
  const cardIn = starts.map(t => r3(Math.max(0, t - LEAD))), hookEnd = cardIn[0], outroAt = r3(Math.min(duration, Math.max(cardIn.at(-1) + 1, ctaAt - LEAD)));

  // 3. Pictures: the thumbnails and channel pictures are copied in; the hook clip becomes a run of stills.
  const assets = join(dir, 'assets', 'watchlist'), url = name => `/projects/${project}/assets/watchlist/${name}`;
  mkdirSync(assets, {recursive: true});
  const copyIn = (path, name) => { if (!path) return ''; const file = name + (extname(path) || '.jpg').toLowerCase(); copyFileSync(ctx.resolve(path), join(assets, file)); return url(file); };
  let frames = [];
  const hook = spec.hook ?? {}, fps = hook.fps ?? 12;
  if (hook.clip) {
    const out = join(assets, 'hook'); rmSync(out, {recursive: true, force: true}); mkdirSync(out, {recursive: true});
    const seconds = Math.min(hook.seconds ?? 4, 6);                             // it loops: a few seconds is plenty
    ctx.run('ffmpeg', ['-v', 'error', '-y', '-ss', String(hook.start ?? 0), '-t', String(seconds), '-i', ctx.resolve(hook.clip), '-an',
      '-vf', `fps=${fps},scale=${win.width}:${height}:force_original_aspect_ratio=increase,crop=${win.width}:${height}`, '-q:v', '4', join(out, '%03d.jpg')], 'Cutting the hook clip into stills');
    frames = readdirSync(out).filter(f => f.endsWith('.jpg')).sort().map(f => url('hook/' + f));
  } else if (hook.image) frames = [copyIn(hook.image, 'hook')];
  else console.warn('No hook clip: the window starts empty until the first card. Give "hook": {"clip": "<a few seconds of video>"}.');

  // 4. The storyboard.
  const box = {x: win.x, y: win.y, width: win.width}, overlays = [], title = [].concat(spec.title ?? []).filter(Boolean);
  const titleProps = {lines: title, ...(spec.titleY ? {y: spec.titleY} : {})};
  const clip = (start, end) => frames.length && end - start > .1 && overlays.push({piece: 'overlays/clip-window', theme: KIT, start, end, props: {frames, fps, ...box, height}});
  const titled = (start, end) => title.length && end - start > .1 && overlays.push({piece: 'overlays/hook-title', theme: KIT, start, end, props: titleProps});
  clip(0, hookEnd); titled(0, hookEnd);
  items.forEach((item, i) => {
    const start = cardIn[i], end = i + 1 < items.length ? cardIn[i + 1] : outroAt;
    overlays.push({piece: 'overlays/video-card', theme: KIT, start, end, props: {
      thumbnail: copyIn(item.thumbnail, String(i + 1).padStart(2, '0')), avatar: copyIn(item.avatar, String(i + 1).padStart(2, '0') + '-channel'),
      title: item.title ?? '', channel: item.channel ?? '', views: item.views ?? '', age: item.age ?? '', duration: item.duration ?? '', dark: !!(item.dark ?? spec.dark), ...box}});
    if (item.label) overlays.push({piece: 'overlays/tabs', theme: KIT, start, end, props: {lines: [item.label]}});
  });
  if (outroAt < duration - .1) {
    clip(outroAt, duration);
    if (cta.lines?.length) overlays.push({piece: 'overlays/tabs', theme: KIT, start: outroAt, end: duration, props: {lines: cta.lines}});
    else titled(outroAt, duration);
  }

  // The speaker stays above the window. Footage shot for it (phone further back, head about a quarter of the
  // frame's height, in the top half) plays full frame. A tighter shot cannot: its head would sit under the title or the
  // window, so the clip goes into a smaller window of its own between them, on a blurred copy of itself.
  const head = {top: faces.bounds.y * 1920, bottom: (faces.bounds.y + faces.bounds.h) * 1920}, headHeight = head.bottom - head.top;
  // A head that is small enough but sits too low is lifted: the whole picture moves up until the chin clears the
  // window (the strip this opens at the very bottom of the frame shows the blurred backdrop).
  const lift = Math.max(0, Math.ceil(head.bottom - (win.y - 15))), fits = head.top - headHeight * .12 - lift >= (title.length ? 400 : 220);   // .12: the forehead above the tracked face
  const framing = spec.framing ?? (fits ? 'full' : 'top'), layouts = [];
  if (framing === 'full' && lift) layouts.push({at: 0, x: 0, y: -lift, width: 1080, height: 1920, radius: 0, shadow: 0, ramp: 0, backdrop: 'blur'});
  if (framing === 'top') {
    const y = title.length ? 440 : 240, room = win.y - 30 - y, scale = Math.max(.4, Math.min(1, room / (headHeight * 1.08)));
    layouts.push({at: 0, x: Math.round(540 - 540 * scale), y, width: Math.round(1080 * scale), height: room, radius: 28, shadow: 1, ramp: 0, backdrop: 'blur', focus: 1, face: [.5, .5]});
    if (!spec.framing) console.warn(`The speaker's head spans y ${Math.round(head.top)}-${Math.round(head.bottom)} (${Math.round(headHeight / 19.2)}% of the frame): too big or too low to sit above the media window (y ${win.y}) and under the title. The clip is shown in a smaller window instead. For the full-frame look, record with the phone further back: head about a quarter of the frame's height, chin above the middle.`);
  }

  const existing = existsSync(join(dir, 'storyboard.json')) ? JSON.parse(readFileSync(join(dir, 'storyboard.json'), 'utf8')) : {};
  const theme = spec.theme ?? 'modern';
  const storyboard = {
    title: spec.name ?? title.join(' ') ?? project, theme,
    captions: spec.captions ?? existing.captions,
    captionPlacement: 'fixed',
    captionsOnGraphics: true,      // the captions run inside the media window on purpose: the quality check skips captions-collide
    captionTrack: [{start: 0, end: duration, style: 'window', theme: KIT}],      // no "plan": the template is the plan
    footage: {...existing.footage, file: 'footage.mp4', duration},
    ...(layouts.length ? {layouts} : {}),
    zooms: [], effects: [], transitions: [],
    overlays,
    template: {id: 'watchlist', items: items.length, framing},
  };
  writeFileSync(join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 2) + '\n');
  console.log(`Hook 0-${hookEnd}s, ${items.length} cards at ${cardIn.join(', ')}s, closing ask at ${outroAt}s of ${duration}s. Framing: ${framing}.`);
}
