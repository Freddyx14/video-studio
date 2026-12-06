// Pointer, paid or free: a talking-head comparison. For each pair two tiles sit above the speaker's head: the paid tool
// with its price under PAID on the left, the free one with "$0" under FREE on the right, both blurred. The speaker
// points at each in turn ("this costs 20 … but this is free") and that tile comes into focus on the word. Then the next
// pair, same place. The rules it follows are in README.md, "The rules".
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {extname, join} from 'node:path';

const KIT = 'ui/bad-good-great';
const PAIR = {y: 280, tile: 310, label: 62};                                  // library/ui/bad-good-great/ui.js
const rowBottom = row => row.y + row.label * .62 + row.tile;
const LEAD = .07;                // a tile sharpens two frames before its word is spoken
const HOLD = .45;                // the longest a new pair waits, blurred, before the speaker points at the paid one
const POINTING = /^(this|that|these|those|here)$/;
const bare = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const digits = s => String(s ?? '').replace(/[^0-9]/g, '');
const r3 = x => Math.round(x * 1000) / 1000;

export default async function build(ctx) {
  const {spec, dir, project} = ctx, rounds = spec.rounds ?? [];
  if (!spec.video) throw Error('The spec needs "video": the recording (cut it first with npm run cut, or add "uncut": true for a clip that is already edited).');
  if (!rounds.length) throw Error('The spec needs "rounds": one entry per pair, each with a "paid" tool ({name, price, picture}) and a "free" one ({name, picture}).');
  rounds.forEach((round, i) => {
    if (!round.paid || !round.free) throw Error(`Round ${i + 1} needs both "paid" and "free": the tool that costs money and the one that replaces it.`);
    if (!String(round.paid.price ?? '').trim()) throw Error(`Round ${i + 1} ("${round.paid.name ?? ''}") needs "price" on its paid tool, as it should read on the tile ("$20/mo"). It is never guessed.`);
  });

  // 1. The footage: 1080x1920, face track, word timings.
  if (!existsSync(join(dir, 'footage.mp4')) || spec.refresh) {
    const args = ['pipeline/footage.mjs', project, ctx.resolve(spec.video)];
    if (spec.words) args.push(ctx.resolve(spec.words));
    args.push('--theme', spec.theme ?? 'modern');
    if (spec.uncut) args.push('--uncut');
    ctx.run('node', args, 'Preparing the footage');
  }
  const words = JSON.parse(readFileSync(join(dir, 'words.json'), 'utf8')).words, faces = JSON.parse(readFileSync(join(dir, 'faces.json'), 'utf8'));
  const duration = faces.duration, heard = () => words.map(w => `${w.start.toFixed(1)} ${w.text}`).join(' | ');

  // 2. When each tile is pointed at: "at" (seconds), or the spoken word ("says"). Without either, the paid tile is found
  //    by its price being heard ("$20/mo" by "20") and the free one by the word "free"; the tile then sharpens on the
  //    pointing word that opens the phrase ("this costs 20", "but this is free"), which is where the hand goes up.
  let from = 0;
  const cue = (entry, what, anchor, hint) => {
    if (typeof entry.at === 'number') {
      const k = words.findIndex(w => w.start >= entry.at - .01);
      from = Math.max(from, k < 0 ? words.length : k + 1);
      return {t: entry.at, index: k < 0 ? words.length : k};
    }
    const says = entry.says ? bare(entry.says) : null;
    const j = words.findIndex((w, k) => k >= from && (says ? bare(w.text ?? w.word) === says : anchor(bare(w.text ?? w.word))));
    if (j < 0) throw Error(`${what}: could not hear ${says ? `"${says}"` : hint}. Give it "at" (seconds) or "says" (the word that is said). The words: ${heard()}`);
    let k = j;
    if (!says) for (let b = j - 1; b >= Math.max(from, j - 4); b--) if (POINTING.test(bare(words[b].text ?? words[b].word))) { k = b; break; }
    from = j + 1;
    return {t: words[k].start, index: k};
  };
  const timed = rounds.map((round, i) => {
    const price = digits(round.paid.price), freePrice = digits(round.free.price).replace(/^0+$/, '');
    const paid = cue(round.paid, `Round ${i + 1}, the paid tile ("${round.paid.name ?? ''}")`, w => price ? digits(w) === price && /^[0-9]+$/.test(w) : /^costs?$/.test(w), price ? `its price, "${price}"` : '"costs"');
    const free = cue(round.free, `Round ${i + 1}, the free tile ("${round.free.name ?? ''}")`, w => freePrice ? w === freePrice : w === 'free', freePrice ? `its price, "${freePrice}"` : '"free"');
    // The pair appears, blurred, in the pause before its sentence: never before the last sentence has ended.
    const before = words[paid.index - 1], start = i === 0 && round.at === undefined ? 0
      : typeof round.at === 'number' ? round.at : Math.max((before?.end ?? 0) + .1, paid.t - HOLD);
    return {start: Math.min(start, Math.max(0, paid.t - LEAD)), reveal: [paid.t, free.t]};
  });
  const cta = spec.cta === false ? null : (spec.cta ?? {});
  const ctaAt = !cta ? duration : typeof cta.at === 'number' ? cta.at : (() => {
    const tail = words.findIndex((w, k) => k >= from && /[.!?]$/.test(words[k - 1]?.text ?? '') && /^(so|and|follow|save|send|share|tag|dm|comment|subscribe|like|if|hit)$/.test(bare(w.text)) && w.start >= duration - 10);
    return tail < 0 ? duration : words[tail].start;
  })();
  const starts = timed.map((t, i) => r3(i === 0 ? t.start : Math.max(0, t.start)));
  const ends = starts.map((_, i) => i + 1 < starts.length ? starts[i + 1] : r3(Math.min(duration, Math.max(timed[i].reveal[1] + .8, ctaAt - LEAD))));

  // 3. Pictures: each tile's logo (or two, for tools used together) is copied into the project.
  const assets = join(dir, 'assets', 'pairs'), url = name => `/projects/${project}/assets/pairs/${name}`;
  mkdirSync(assets, {recursive: true});
  const copyIn = (path, name) => { const file = name + (extname(path) || '.png').toLowerCase(); copyFileSync(ctx.resolve(path), join(assets, file)); return url(file); };
  const item = (tool, name, price) => {
    const paths = (tool.pictures?.length ? tool.pictures : [tool.picture]).filter(Boolean).slice(0, 2), urls = paths.map((path, k) => copyIn(path, k ? `${name}-${k + 1}` : name));
    return {name: tool.name ?? '', price, ...(urls.length === 2 ? {pictures: urls} : urls.length ? {picture: urls[0]} : {})};
  };

  // The head has to start below the tiles. Footage shot for it (phone further back, the top of the hair a third of the
  // way down) plays as it is. A head that sits too high is lowered: the whole picture moves down until the hair clears
  // the tiles (the strip this opens at the very top shows the blurred backdrop, behind the labels).
  const row = {...PAIR, ...spec.row}, overlays = [], layouts = [];
  const headTop = (faces.bounds.y - faces.bounds.h * .12) * 1920, need = rowBottom(row) + 10;      // .12: the forehead and hair above the tracked face
  const drop = Math.min(260, Math.max(0, Math.ceil(need - headTop)));
  if (drop) {
    layouts.push({at: 0, x: 0, y: drop, width: 1080, height: 1920, radius: 0, shadow: 0, ramp: 0, backdrop: 'blur'});
    console.warn(`The speaker's head starts at y ${Math.round(headTop)}, under the tiles (they end at y ${Math.round(rowBottom(row))}). The picture is lowered by ${drop} px${need - headTop > 260 ? ', which is as far as it goes: the tiles still touch the hair' : ''}. For the look without it, record with the phone further back: the top of your hair a third of the way down the frame.`);
  }
  // An optional pill per round ("For Coding?") goes on the chest: under the chin, and above the app's own caption.
  const chin = (faces.bounds.y + faces.bounds.h) * 1920 + drop, topicY = spec.topicY ?? Math.round(Math.min(1400, Math.max(1100, chin + 110)));
  if (rounds.some(round => round.topic) && !spec.topicY && chin + 60 > 1400) console.warn(`The speaker's chin reaches y ${Math.round(chin)}: there is no room under it for the pill, so it sits on the face. Record with the phone further back (chin above y 1250), place the pill yourself with "topicY", or leave "topic" out.`);

  // 4. The storyboard: one pair per round, swapped in the same place with a hard cut.
  rounds.forEach((round, i) => {
    const start = starts[i], end = ends[i], n = String(i + 1).padStart(2, '0');
    overlays.push({piece: 'overlays/price-pair', theme: KIT, start, end, props: {
      items: [item(round.paid, `${n}-paid`, String(round.paid.price).trim()), item(round.free, `${n}-free`, String(round.free.price ?? '$0').trim())],
      reveal: timed[i].reveal.map(t => r3(Math.max(0, t - LEAD - start))),
      ...(spec.labels ? {labels: spec.labels} : {}), ...(spec.colors ? {colors: spec.colors} : {}), y: row.y, tile: row.tile}});
    if (round.topic) overlays.push({piece: 'overlays/topic-pill', theme: KIT, start, end, props: {text: round.topic, y: topicY}});
  });
  const outroAt = ends.at(-1);
  if (cta?.lines?.length && outroAt < duration - .1) overlays.push({piece: 'overlays/tabs', theme: 'ui/watchlist', start: outroAt, end: duration, props: {lines: cta.lines}});

  const existing = existsSync(join(dir, 'storyboard.json')) ? JSON.parse(readFileSync(join(dir, 'storyboard.json'), 'utf8')) : {};
  const storyboard = {
    title: spec.name ?? project, theme: spec.theme ?? 'modern',
    captions: spec.captions ?? existing.captions,
    captionTrack: [{start: 0, end: duration, hide: true}],      // the tiles carry the names and the prices; no "plan": the template is the plan
    footage: {...existing.footage, file: 'footage.mp4', duration},
    ...(layouts.length ? {layouts} : {}),
    zooms: [], effects: [], transitions: [],
    overlays,
    // one scene per pair, and one for the closing ask: what the storyboard page shows a frame and a card for
    sections: [
      ...rounds.map((round, i) => ({id: `pair-${i + 1}`, title: `${round.paid.name} ${String(round.paid.price).trim()} or ${round.free.name}`, start: starts[i], end: ends[i], job: i ? 'pair' : 'hook'})),
      ...(outroAt < duration - .1 ? [{id: 'ask', title: 'The closing ask', start: outroAt, end: duration, job: 'ask'}] : []),
    ],
    template: {id: 'pointer-paid-free', rounds: rounds.length},
  };
  writeFileSync(join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 2) + '\n');
  console.log(`${rounds.length} pairs at ${starts.join(', ')}s, tiles pointed at ${timed.map(t => t.reveal.map(x => x.toFixed(1)).join('/')).join(', ')}s, closing ask at ${outroAt}s of ${duration}s.${drop ? ` Picture lowered by ${drop} px.` : ''}`);
}
