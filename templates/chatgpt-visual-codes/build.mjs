// ChatGPT visual codes: a talking-head list of slash commands for a chat app. The speaker fills the frame; over the hook a white
// label says what the video is. For each command a phone screen cuts in over the speaker: the picture is attached,
// the command is typed while it is spoken and sent as the sentence turns to what it does; the chat shows it being
// made, then the finished picture pops up and stays until the next command. The closing ask is the speaker again
// under a second label. Captions are one word at a time at one fixed spot. The rules are in README.md, "The rules".
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {extname, join} from 'node:path';
import {execFileSync} from 'node:child_process';

const KIT = 'ui/chatgpt';
const HOOK_MIN = .5;            // the first screen never lands before this: the label and the face get a beat
const CARD_LEAD = .13;          // the first screen lands this long before "type" is said
const WAIT = .9;                // from the send to the picture: long enough to read "it is being made", short enough to keep pace
const POP_LEAD = .03;           // the picture lands a frame before the word it lands on
const HOLD_MIN = 1;             // a picture is on screen at least this long
const STOP = new Set(['into', 'in', 'on', 'to', 'it', 'and', 'then', 'with', 'you', 'your']);      // words that never belong to a command
const SHAPE = 9 / 16;           // every result picture is this shape, the video's own
const SHAPE_SLACK = .04;        // how far off it may be (a 1024 x 1792 or 768 x 1344 picture passes)
const RESULT_BOX = {x: 90, y: 180, width: 900, height: 1600};       // a 9:16 box, most of the frame; the caption line crosses its lower part
const FACE_LEAD = .12;          // with "faceBetween", a screen cuts in this long before "slash"
const pictureSize = file => {
  try {
    const [width, height] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', file], {encoding: 'utf8'}).trim().split('x').map(Number);
    return width > 0 && height > 0 ? {width, height} : null;
  } catch { return null; }
};
const bare = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const ends = w => /[.!?]$/.test(w?.text ?? '');
const r3 = x => Math.round(x * 1000) / 1000;

export default async function build(ctx) {
  const {spec, dir, project} = ctx, items = spec.items ?? [];
  if (!spec.video) throw Error('The spec needs "video": the raw recording (it is cut here), or an edited clip with "uncut": true.');
  if (!items.length) throw Error('The spec needs "items": one entry per command, each with "command" and "result" (the picture it made).');
  // The results are real: each is the picture the app gave back for that command on the attached picture. An item
  // names its file ("result"), or it is looked up as results/<nn>-<command>.<png|jpg|jpeg|webp> beside the spec. The
  // agent makes the missing ones by running the commands in the app (README.md, "Getting the results"); nothing here
  // generates or stands in for one.
  const stem = (item, i) => `${String(i + 1).padStart(2, '0')}-${bare(item.command) || 'result'}`;
  const missing = [];
  items.forEach((item, i) => {
    if (item.result && existsSync(ctx.resolve(item.result))) return;
    const saved = ['png', 'jpg', 'jpeg', 'webp'].map(ext => `results/${stem(item, i)}.${ext}`).find(file => existsSync(ctx.resolve(file)));
    if (saved) item.result = saved; else missing.push(`  ${item.command ?? `item ${i + 1}`}  ->  ${ctx.resolve(item.result ?? `results/${stem(item, i)}.png`)}`);
  });
  if (missing.length) throw Error(`${missing.length} of ${items.length} results are not there yet:\n${missing.join('\n')}\n` +
    `Agent: make them yourself, do not ask the user to. In the browser you control, open the app the video is about (ChatGPT), and for each command: new chat, attach the "upload" picture${spec.upload ? ` (${ctx.resolve(spec.upload)})` : ''}, send the command exactly as typed, wait for the picture, save it to the path above. ` +
    `Each picture must be 9:16 (upright, like the video). Steps and rules: templates/chatgpt-visual-codes/README.md, "Getting the results". Never make a result with another image model, and never reuse a picture from somewhere else.`);
  // Every result is 9:16, the shape of the video, so it fills its frame the same way each time. A picture of another
  // shape stops the build: it is made again as 9:16 in the app, never cropped or stretched here.
  if (!spec.anyShape) {
    const off = [];
    for (const item of items) {
      const file = ctx.resolve(item.result), size = pictureSize(file);
      if (!size) off.push(`  ${item.command}: ${file} could not be read as a picture`);
      else if (Math.abs(size.width / size.height / SHAPE - 1) > SHAPE_SLACK) off.push(`  ${item.command}: ${file} is ${size.width} x ${size.height} (${(size.width / size.height).toFixed(2)}; 9:16 is 0.56)`);
    }
    if (off.length) throw Error(`${off.length} of ${items.length} results are not 9:16:\n${off.join('\n')}\n` +
      `Agent: make each of these again as a 9:16 picture in ChatGPT and save it over the file (README.md, "Getting the results", step 3). Do not crop, pad or stretch it yourself. ` +
      `Only when the user wants other shapes: "anyShape": true in the spec.`);
  }

  // 1. The footage. A raw take is cut first (dead air, fillers, repeated takes; levelled to the house voice level),
  //    then prepared as 1080x1920 with a face track and word timings. The words as heard are kept in words.heard.json:
  //    step 2 rewrites words.json, and a rebuild must start from what was heard.
  const heardFile = join(dir, 'words.heard.json');
  if (!existsSync(join(dir, 'footage.mp4')) || !existsSync(heardFile) || spec.refresh) {
    const video = ctx.resolve(spec.video), theme = ['--theme', spec.theme ?? 'modern'];
    if (spec.uncut) ctx.run('node', ['pipeline/footage.mjs', project, video, ...(spec.words ? [ctx.resolve(spec.words)] : []), ...theme, '--uncut'], 'Preparing the footage');
    else {
      const cut = spec.cut ?? {};
      ctx.run('node', ['pipeline/cut.mjs', project, video, ...(spec.words ? [ctx.resolve(spec.words)] : []), ...(cut.drop ? ['--drop', String(cut.drop)] : []), ...(cut.keep ? ['--keep', String(cut.keep)] : [])], 'Cutting the raw take');
      ctx.run('node', ['pipeline/footage.mjs', project, join(dir, 'edit/clean.mp4'), join(dir, 'edit/words.json'), ...theme], 'Preparing the footage');
    }
    copyFileSync(join(dir, 'words.json'), heardFile);
  }
  const heard = JSON.parse(readFileSync(heardFile, 'utf8')), faces = JSON.parse(readFileSync(join(dir, 'faces.json'), 'utf8'));
  const words = heard.words.map(w => ({...w, text: w.text ?? w.word})), duration = faces.duration;
  const listing = () => words.map((w, k) => `${k}:${w.start.toFixed(2)} ${w.text}`).join(' | ');

  // 2. Where each command is said: the word "slash" and the words after it that spell the command. They become one
  //    caption word ("/poster") that remembers what was said ("spoken"), so the captions show the command as typed.
  let from = 0;
  const found = items.map((item, i) => {
    const want = bare(item.command), fail = why => { throw Error(`Item ${i + 1} (${item.command ?? '?'}): ${why} Give it "at" (the second "slash" is said) and "words" (how many words the command takes, "slash" included). The words: ${listing()}`); };
    let a = typeof item.at === 'number' ? words.findIndex((w, k) => k >= from && w.end > item.at) : words.findIndex((w, k) => k >= from && (bare(w.text) === 'slash' || /^\//.test(w.text)));
    if (a < 0) fail('could not hear "slash".');
    const typedOut = /^\//.test(words[a].text);              // the transcriber already wrote "/command"
    let b = a;
    if (item.words) b = a + item.words - 1;
    else if (!typedOut) {
      let said = '';
      while (b + 1 < words.length && want && want.startsWith(said + bare(words[b + 1].text)) && bare(words[b + 1].text)) { said += bare(words[++b].text); if (said === want) break; }
      if (b === a) while (b + 1 < words.length && b - a < 3 && !STOP.has(bare(words[b + 1].text))) { b++; if (/[,.!?]$/.test(words[b].text)) break; }      // heard differently from how it is spelled: up to the next pause
      if (b === a) fail('could not hear the command after "slash".');
    }
    if (b >= words.length) fail('"words" runs past the end of the recording.');
    const spoken = words.slice(a, b + 1), command = item.command ?? '/' + spoken.slice(typedOut ? 0 : 1).map(w => bare(w.text)).join('');
    from = b + 1;
    return {a, b, command, spoken};
  });

  // 3. The moments. A screen lands where the command's sentence starts (the first one a beat into the hook, just before
  //    "type"), typing runs while the command is said, the send is the next word, and the picture lands on the first
  //    word about a second later. It stays until the next sentence: the next command, or the closing ask.
  const sentenceStart = (k, floor) => { let s = k; while (s > floor && !ends(words[s - 1])) s--; return s; };
  const wordAt = (says, lo, hi) => words.findIndex((w, k) => k >= lo && k < hi && bare(w.text) === bare(says));
  const beats = found.map((f, i) => {
    const item = items[i], floor = i ? found[i - 1].b + 1 : 0, s = sentenceStart(f.a, floor);
    let cardIn = words[s].start;
    if (!i && cardIn < HOOK_MIN) { const type = wordAt('type', s, f.a); cardIn = Math.max(HOOK_MIN, (type >= 0 ? words[type].start : words[f.a].start - .5) - CARD_LEAD); }
    cardIn = Math.min(cardIn, words[f.a].start - .2);
    // "faceBetween": the speaker is back between two commands. The picture still ends where the next sentence starts;
    // the next screen waits until just before "slash". A number is the least time the face gets (the picture then ends sooner).
    let faceFrom = null;
    if (i && spec.faceBetween) { faceFrom = cardIn; cardIn = Math.max(cardIn, words[f.a].start - FACE_LEAD); if (typeof spec.faceBetween === 'number') faceFrom = Math.min(faceFrom, cardIn - spec.faceBetween); }
    const typeFrom = words[f.a].start, typeTo = Math.max(words[f.b].end, typeFrom + .4), sendAt = Math.max(typeTo + .04, words[f.b + 1]?.start ?? 0);
    return {item, ...f, cardIn: r3(Math.max(0, cardIn)), faceFrom: faceFrom == null ? null : r3(faceFrom), typeFrom, typeTo, sendAt};
  });
  const cta = spec.cta === false ? null : (spec.cta ?? {}), last = beats.at(-1);
  const closing = !cta ? duration : typeof cta.at === 'number' ? cta.at : (() => {
    const k = words.findIndex((w, j) => j > last.b + 2 && ends(words[j - 1]) && w.start >= last.sendAt + WAIT + HOLD_MIN);
    return k < 0 ? duration : words[k].start;
  })();
  beats.forEach((beat, i) => {
    const {item} = beat, next = beats[i + 1], end = next ? Math.max(next.faceFrom ?? next.cardIn, Math.min(next.cardIn, beat.sendAt + WAIT + HOLD_MIN)) : closing, limit = Math.max(beat.sendAt + .25, end - HOLD_MIN);
    let at = typeof item.resultAt === 'number' ? item.resultAt : null;
    if (at == null && item.resultSays) { const k = wordAt(item.resultSays, beat.b + 1, words.length); if (k >= 0) at = words[k].start - POP_LEAD; }
    if (at == null) { const k = words.findIndex((w, j) => j > beat.b && w.start >= beat.sendAt + WAIT); at = Math.min(k >= 0 ? words[k].start - POP_LEAD : beat.sendAt + WAIT, limit); }
    Object.assign(beat, {resultAt: r3(Math.max(beat.sendAt + .2, at)), end: r3(end)});
    if (beat.end - beat.resultAt < .6) console.warn(`Item ${i + 1} (${beat.command}): its picture is on screen for only ${(beat.end - beat.resultAt).toFixed(1)} s. Say a little more about what it does, or give it "resultAt".`);
    if (beat.end - beat.cardIn > 8) console.warn(`Item ${i + 1} (${beat.command}) runs ${(beat.end - beat.cardIn).toFixed(1)} s: this format moves at 4 to 6 s a command.`);
  });

  // 4. The captions' words: each command is one word, written as typed.
  const out = [];
  for (let k = 0; k < words.length; k++) {
    const beat = beats.find(x => x.a === k);
    if (!beat) { const {word, ...w} = words[k]; out.push(w); continue; }
    const tail = /[,.!?]+$/.exec(words[beat.b].text)?.[0] ?? '';
    out.push({text: beat.command + tail, start: words[beat.a].start, end: words[beat.b].end, solo: true, spoken: beat.spoken.map(w => bare(w.text)).filter(Boolean)});
    k = beat.b;
  }
  writeFileSync(join(dir, 'words.json'), JSON.stringify({...heard, words: out}, null, 2) + '\n');

  // 5. Pictures: the attached picture and each result are copied into the project.
  const assets = join(dir, 'assets', 'chatgpt-visual-codes'), url = name => `/projects/${project}/assets/chatgpt-visual-codes/${name}`;
  mkdirSync(assets, {recursive: true});
  const copyIn = (path, name) => { if (!path) return ''; const file = name + (extname(path) || '.jpg').toLowerCase(); copyFileSync(ctx.resolve(path), join(assets, file)); return url(file); };
  const upload = copyIn(spec.upload, 'upload');
  if (!upload && !items.some(item => item.upload)) console.warn('No "upload": the phone screen shows an empty attachment. Give the picture the commands are run on.');

  // 6. The storyboard.
  const app = {...(spec.accent ? {accent: spec.accent} : {}), ...(spec.screen ?? {})};
  // "ownText": the clip already has its own labels and captions in the picture, so no label is added and the captions
  // run only while the app or a picture covers the clip's own.
  const own = !!spec.ownText;
  const overlays = [], sections = [], title = own ? [] : [].concat(spec.title ?? []).filter(Boolean), label = spec.labelY ? {y: spec.labelY} : {};
  const hookEnd = beats[0].cardIn;
  if (title.length && hookEnd > .1) overlays.push({piece: 'overlays/label-tabs', start: 0, end: hookEnd, sound: null, props: {lines: title, ...label}});
  if (hookEnd > .05) sections.push({id: 'hook', title: title.join(' ') || 'Hook', start: 0, end: hookEnd, job: 'hook'});
  beats.forEach((beat, i) => {
    const {item} = beat, n = String(i + 1).padStart(2, '0'), image = item.upload ? copyIn(item.upload, n + '-upload') : upload;
    overlays.push({piece: 'overlays/composer', theme: KIT, start: beat.cardIn, end: r3(beat.sendAt), sound: item.sound ?? 'key_run', props: {
      text: beat.command, image, ...app, typeFrom: r3(beat.typeFrom - beat.cardIn), typeTo: r3(beat.typeTo - beat.cardIn), sendAt: r3(beat.sendAt - beat.cardIn)}});
    overlays.push({piece: 'overlays/chat', theme: KIT, start: r3(beat.sendAt), end: beat.resultAt, sound: 'pop', props: {text: beat.command, image, ...(spec.statuses ? {statuses: spec.statuses} : {}), ...app}});
    overlays.push({piece: 'overlays/picture-pop', start: beat.resultAt, end: beat.end, sound: item.resultSound ?? 'whoosh_fast', props: {src: copyIn(item.result, n), ...RESULT_BOX, ...(spec.result ?? {})}});
    sections.push({id: `code-${i + 1}`, title: `${beat.command}: typed, sent, then ${item.does ?? 'its picture'}`, start: i || hookEnd > .05 ? beat.cardIn : 0, end: beats[i + 1]?.cardIn ?? beat.end, job: 'demo'});
  });
  if (closing < duration - .1) {
    if (cta.lines?.length && !own) overlays.push({piece: 'overlays/label-tabs', start: r3(closing), end: duration, sound: null, props: {lines: cta.lines, ...label}});
    sections.push({id: 'ask', title: (cta.lines ?? []).join(' ') || 'Closing ask', start: r3(closing), end: duration, job: 'ask'});
  } else sections.at(-1).end = duration;

  // The label sits above the head. A head that starts higher than the label ends cannot be moved by the template.
  const headTop = faces.bounds ? faces.bounds.y * 1920 : null, labelBottom = (spec.labelY ?? 290) + (Math.max(title.length, cta?.lines?.length ?? 0) - .5) * 93 + 10;
  if (headTop != null && !own && (title.length || cta?.lines?.length) && headTop < labelBottom - 40) console.warn(`The label (down to y ${Math.round(labelBottom)}) sits on the speaker's forehead (the head starts at y ${Math.round(headTop)}). Record with a little more room above the head, use one line, or move it with "labelY".`);

  const existing = existsSync(join(dir, 'storyboard.json')) ? JSON.parse(readFileSync(join(dir, 'storyboard.json'), 'utf8')) : {};
  const storyboard = {
    title: spec.name ?? ([].concat(spec.title ?? []).join(' ') || project), theme: spec.theme ?? 'modern',
    captions: spec.captions ?? existing.captions,
    captionPlacement: 'fixed',
    captionsOnGraphics: true,      // the captions keep their one spot over the phone screen and the pictures on purpose
    ...(spec.captionAt ? {captionAt: spec.captionAt} : {}),
    captionTrack: own ? [...(hookEnd > .05 ? [{start: 0, end: hookEnd, hide: true}] : []),
      ...beats.flatMap((beat, i) => [{start: beat.cardIn, end: beat.end, style: 'outline-word', theme: 'modern'}, ...(beats[i + 1] && beats[i + 1].cardIn - beat.end > .05 ? [{start: beat.end, end: beats[i + 1].cardIn, hide: true}] : [])]),
      ...(closing < duration - .1 ? [{start: r3(closing), end: duration, hide: true}] : [])]
      : [{start: 0, end: duration, style: 'outline-word', theme: 'modern'}],      // no "plan": the template is the plan
    footage: {...existing.footage, file: 'footage.mp4', duration},
    sections,
    zooms: [], effects: [], transitions: [],
    overlays,
    template: {id: 'chatgpt-visual-codes', items: items.length},
  };
  writeFileSync(join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 2) + '\n');
  console.log(`Hook 0-${hookEnd}s. ${beats.map(b => `${b.command}: screen ${b.cardIn}s, send ${r3(b.sendAt)}s, picture ${b.resultAt}s`).join('; ')}. Closing ask at ${r3(closing)}s of ${duration}s.`);
}
