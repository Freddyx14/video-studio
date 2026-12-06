// Pointer, bad, good, great: a talking-head ranking. For each question ("For Writing?") three tiles sit above the
// speaker's head under BAD, GOOD and GREAT, all blurred. The speaker points at each in turn and names it, and that tile
// comes into focus on the word. The question stays on a pill over the chest. Then the next question, same place.
// The rules it follows are in README.md, "The rules".
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {extname, join} from 'node:path';

const KIT = 'ui/bad-good-great';
const ROW = {y: 330, tile: 280, lift: 56, label: 62};                                  // library/ui/bad-good-great/ui.js
const rowBottom = row => row.y + row.label * .62 + row.tile;
const PILL = {size: 66, air: 56, rest: 130};                                  // the question's type size; the least clear space between the chin and the pill; and the space it gets when there is room (on the chest, not under the chin)
const SAFE_TOP = 220, SAFE_BOTTOM = 1470;                                     // library/_shared/safe-zone.json: the app's top bar ends and its own caption starts here
const LEAD = .07;                // a tile sharpens two frames before its name is spoken
const bare = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const r3 = x => Math.round(x * 1000) / 1000;

export default async function build(ctx) {
  const {spec, dir, project} = ctx, rounds = spec.rounds ?? [];
  if (!spec.video) throw Error('The spec needs "video": the recording (cut it first with npm run cut, or add "uncut": true for a clip that is already edited).');
  if (!rounds.length) throw Error('The spec needs "rounds": one entry per question, each with a "topic" and three "tiers" (bad, good, great).');
  rounds.forEach((round, i) => { if ((round.tiers ?? []).length !== 3) throw Error(`Round ${i + 1} ("${round.topic ?? ''}") needs exactly three "tiers": the bad one, the good one and the great one, in that order.`); });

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

  // 2. When each round starts and when each tile is named: "at" (seconds), or the spoken word ("says"). Without either,
  //    a round is found by the last word of its topic ("For Writing?" by "writing") and a tile by the first word of its name.
  let from = 0;
  const find = (wanted, what) => {
    const j = words.findIndex((w, k) => k >= from && bare(w.text ?? w.word) === wanted);
    if (j < 0) throw Error(`${what}: could not hear "${wanted}". Give it "at" (seconds) or "says" (the word that is said). The words: ${heard()}`);
    from = j + 1;
    return words[j].start;
  };
  const when = (entry, fallback, what) => {
    if (typeof entry.at === 'number') { from = Math.max(from, words.findIndex(w => w.start >= entry.at)); return entry.at; }
    return find(bare(entry.says ?? fallback), what);
  };
  const timed = rounds.map((round, i) => {
    const topicWords = String(round.topic ?? '').split(/\s+/).filter(Boolean);
    const start = i === 0 && round.at === undefined && !round.says ? 0 : when(round, topicWords.at(-1), `Round ${i + 1} ("${round.topic ?? ''}")`);
    const reveal = round.tiers.map((tier, k) => when(tier, String(tier.name ?? '').split(/\s+/)[0], `Round ${i + 1}, tile ${k + 1} ("${tier.name ?? ''}")`));
    return {start, reveal};
  });
  const cta = spec.cta === false ? null : (spec.cta ?? {});
  const ctaAt = !cta ? duration : typeof cta.at === 'number' ? cta.at : (() => {
    const tail = words.findIndex((w, k) => k >= from && /[.!?]$/.test(words[k - 1]?.text ?? '') && /^(so|and|follow|save|send|share|tag|dm|comment|subscribe|like|if|hit)$/.test(bare(w.text)) && w.start >= duration - 10);
    return tail < 0 ? duration : words[tail].start;
  })();
  const starts = timed.map((t, i) => r3(i === 0 ? 0 : Math.max(0, t.start - LEAD)));
  const ends = starts.map((_, i) => i + 1 < starts.length ? starts[i + 1] : r3(Math.min(duration, Math.max(timed[i].reveal[2] + .8, ctaAt - LEAD))));

  // 3. Pictures: each tile's picture is copied into the project.
  const assets = join(dir, 'assets', 'tiers'), url = name => `/projects/${project}/assets/tiers/${name}`;
  mkdirSync(assets, {recursive: true});
  const copyIn = (path, name) => { if (!path) return undefined; const file = name + (extname(path) || '.png').toLowerCase(); copyFileSync(ctx.resolve(path), join(assets, file)); return url(file); };

  // The head has to start below the row. Footage shot for it (phone further back, the top of the hair a third of the
  // way down) plays as it is. A head that sits too high is lowered: the whole picture moves down until the hair clears
  // the tiles (the strip this opens at the very top shows the blurred backdrop, behind the labels).
  const row = {...ROW, ...spec.row}, overlays = [], layouts = [];
  const headTop = (faces.bounds.y - faces.bounds.h * .12) * 1920, headroom = spec.headroom ?? 10;      // .12: the forehead and hair above the tracked face
  const dropFor = tile => Math.min(260, Math.max(0, Math.ceil(rowBottom({...row, tile}) + headroom - headTop)));
  // Where the chin is: the bottom of the tracked face, at its lowest outside the odd frame (an open mouth, a nod).
  const bottoms = (faces.track ?? []).map(box => (box[2] + box[4]) * 1920).sort((a, b) => a - b);
  const chinShot = bottoms.length ? bottoms[Math.floor(.95 * (bottoms.length - 1))] : (faces.bounds.y + faces.bounds.h) * 1920;
  // The pill has to fit between the chin and the app's own caption, with air above it. Its words may not pass
  // SAFE_BOTTOM, so the only way to make room under a big head is to take less: smaller tiles (the picture is lowered
  // less, so the chin comes up) and a smaller pill. A size given in the spec ("row.tile", "topicY") is left alone.
  const lowest = size => Math.floor(SAFE_BOTTOM - 2 - size * .6), air = (tile, size) => lowest(size) - size * .75 - (chinShot + dropFor(tile));
  let pill = spec.topicSize ?? PILL.size;
  // First the row: before the picture is lowered at all (the strip that opens at the top reads as a grey bar), the row
  // goes up as far as the app's top bar allows (the middle column is raised less, so the side columns can rise) and the
  // tiles get smaller. Only what is still missing after that is taken by lowering the picture.
  if (spec.row?.y === undefined && spec.row?.tile === undefined && spec.row?.lift === undefined) {
    while (dropFor(row.tile) && row.lift > 30) { row.lift -= 2; row.y = Math.min(row.y, SAFE_TOP + row.label / 2 + row.lift); }
    while (dropFor(row.tile) && row.tile > 208) row.tile -= 4;
  }
  if (spec.row?.tile === undefined && spec.topicY === undefined && spec.topicSize === undefined) {
    while (air(row.tile, pill) < PILL.air && ((row.tile > 232 && dropFor(row.tile)) || pill > 52)) {
      if (row.tile > 232 && dropFor(row.tile)) row.tile -= 4;
      if (pill > 52) pill -= 1;
    }
  }
  const drop = dropFor(row.tile), need = rowBottom(row) + headroom;
  if (drop) {
    layouts.push({at: 0, x: 0, y: drop, width: 1080, height: 1920, radius: 0, shadow: 0, ramp: 0, backdrop: 'blur'});
    console.warn(`The speaker's head starts at y ${Math.round(headTop)}, under the tiles (they end at y ${Math.round(rowBottom(row))}). The picture is lowered by ${drop} px${need - headTop > 260 ? ', which is as far as it goes: the tiles still touch the hair' : ''}. For the look without it, record with the phone further back: the top of your hair a third of the way down the frame.`);
  }
  // The pill goes on the chest: under the chin, and above the app's own caption (its words end by y 1470).
  const chin = chinShot + drop, topicY = spec.topicY ?? Math.round(Math.min(lowest(pill), Math.max(1100, chin + PILL.rest + pill * .75)));
  const left = topicY - pill * .75 - chin;
  if (left < 24) console.warn(`The speaker's chin reaches y ${Math.round(chin)} and the question's pill starts at y ${Math.round(topicY - pill * .75)}: ${left < 0 ? 'the pill sits on the face' : 'it is tight under the chin'}. Record with the phone further back (chin above y 1250), or place the pill yourself with "topicY" and "topicSize".`);

  // 4. The storyboard: one row and one pill per round, swapped in the same place with a hard cut.
  rounds.forEach((round, i) => {
    const start = starts[i], end = ends[i];
    overlays.push({piece: 'overlays/tier-row', theme: KIT, start, end, props: {
      items: round.tiers.map((tier, k) => ({name: tier.name ?? '', picture: copyIn(tier.picture, `${String(i + 1).padStart(2, '0')}-${k + 1}`)})),
      reveal: timed[i].reveal.map(t => r3(Math.max(0, t - LEAD - start))),
      ...(spec.labels ? {labels: spec.labels} : {}), ...(spec.colors ? {colors: spec.colors} : {}), y: row.y, tile: row.tile, lift: row.lift}});
    if (round.topic) overlays.push({piece: 'overlays/topic-pill', theme: KIT, start, end, props: {text: round.topic, y: topicY, size: pill}});
  });
  const outroAt = ends.at(-1);
  if (cta?.lines?.length && outroAt < duration - .1) overlays.push({piece: 'overlays/tabs', theme: 'ui/watchlist', start: outroAt, end: duration, props: {lines: cta.lines}});

  const existing = existsSync(join(dir, 'storyboard.json')) ? JSON.parse(readFileSync(join(dir, 'storyboard.json'), 'utf8')) : {};
  const storyboard = {
    title: spec.name ?? project, theme: spec.theme ?? 'modern',
    captions: spec.captions ?? existing.captions,
    captionTrack: [{start: 0, end: duration, hide: true}],      // the pill and the tiles carry the words; no "plan": the template is the plan
    footage: {...existing.footage, file: 'footage.mp4', duration},
    ...(layouts.length ? {layouts} : {}),
    zooms: [], effects: [], transitions: [],
    overlays,
    template: {id: 'pointer-bad-good-great', rounds: rounds.length},
  };
  writeFileSync(join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 2) + '\n');
  console.log(`${rounds.length} rounds at ${starts.join(', ')}s, tiles named at ${timed.map(t => t.reveal.map(x => x.toFixed(1)).join('/')).join(', ')}s, closing ask at ${outroAt}s of ${duration}s.${drop ? ` Picture lowered by ${drop} px.` : ''}`);
}
