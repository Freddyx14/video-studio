// video-effects-showcase: the Claude app running a slash command on your clip, item after item.
// Per item: composer types "/effects <name>" and sends (0.95 s) -> the result reveals in a chat card, sped up (1.2 s)
// -> the card grows to full screen (0.1 s) -> the result's ending at real speed (`full`, 0.85 s) -> hard cut.
// With "music": the track is the audio and every full-screen moment and every cut lands on a beat.
// With "cta": a "comment <keyword>" ending (new chat, keyword typed and sent, Claude's reply, a grid of every result).
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const T = {compose: .15, type: .8, card: 1.2, grow: .1, full: .85, menu: .55, pace: 1.6, greet: .95, end: 3.2};   // menu, pace: the first item opens slower
const CARD = {x: 30, y: 545, width: 632, height: 1125, radius: 30};
const duration = f => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
const r3 = x => +x.toFixed(3);

/** The beat nearest `want` inside [lo, hi], or `want` when no beat falls there. */
function snap(beats, want, lo, hi) {
  let best = null;
  for (const b of beats) if (b >= lo && b <= hi && (best === null || Math.abs(b - want) < Math.abs(best - want))) best = b;
  return best ?? want;
}

export default async function build({spec, resolve, dir, project, root, run, python, templateDir}) {
  const command = spec.command ?? '/effects';
  if (!Array.isArray(spec.items) || !spec.items.length) throw Error('The spec needs "items": [{"name", "desc", "video" | "project"}, ...]');
  const edit = join(dir, 'edit'); mkdirSync(join(edit, 'items'), {recursive: true}); mkdirSync(join(dir, 'tiles'), {recursive: true});
  const items = spec.items.map((it, i) => {
    let video = it.project ? join(root, 'projects', it.project, 'out', 'cut.mp4') : it.video && resolve(it.video);
    if (!video || !existsSync(video)) throw Error(`Item ${i + 1} (${it.name}): no result video at ${video ?? '(none given)'}. Give "video" (a file) or "project" (a made project: its out/cut.mp4).`);
    if (!it.name) throw Error(`Item ${i + 1}: needs a "name" (typed after the command)`);
    // "from" / "to" (seconds): show only that stretch of a longer video, e.g. one effect out of a finished reel
    if (it.from != null || it.to != null) {
      const from = Number(it.from ?? 0), to = Number(it.to ?? duration(video)), part = join(edit, 'items', `${i + 1}.mp4`);
      if (!(to > from)) throw Error(`Item ${i + 1} (${it.name}): "to" (${it.to}) must be after "from" (${it.from}).`);
      run('ffmpeg', ['-v', 'error', '-y', '-ss', String(from), '-i', video, '-t', String(r3(to - from)), '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-pix_fmt', 'yuv420p', part], `Cutting item ${i + 1} (${it.name}) to ${from}-${to} s`);
      video = part;
    }
    return {...it, video, length: duration(video)};
  });

  // music: its beats steer the schedule
  let music = null, beats = [];
  if (spec.music) {
    const m = typeof spec.music === 'string' ? {file: spec.music} : spec.music, file = resolve(m.file);
    if (!existsSync(file)) throw Error(`music: no file at ${file}`);
    music = {file, start: Number(m.start ?? 0), gain: Number(m.gain ?? 0)};
    if (m.snap !== false) {
      const found = JSON.parse(execFileSync(python(), [join(templateDir, 'beats.py'), file, String(music.start), '120']).toString());
      beats = found.beats; if (found.period > .75) beats = beats.flatMap(b => [b, b + found.period / 2]);   // slow songs: half beats too
      console.log(`Music: ${found.bpm} BPM, snapping the zooms and cuts to its beats`);
    }
  }

  // schedule (seconds). The slash-command menu shows on the first item for T.menu extra seconds.
  const menu = spec.menu === false ? null : spec.menu ?? [[command, spec.command_desc ?? 'video effects for your clips'], ['/init', 'set up Claude in this folder'], ['/review', 'review my latest changes']];
  const cta = spec.cta ? {keyword: 'claude', ...spec.cta} : null;
  let t = 0;
  const plan = items.map((it, i) => {
    const first = i === 0, hold = first && menu ? Number(spec.menu_hold ?? T.menu) : 0, pace = first ? Number(spec.first_pace ?? T.pace) : 1, last = i === items.length - 1;
    const want = Number(it.full ?? T.full) + (last && !cta ? Number(spec.end_hold ?? .3) : 0);
    const s = {video: it.video, hold, pace, t0: t, ts: t + T.compose};
    s.tc = s.ts + T.type * pace + hold;
    const card = Number(spec.card ?? T.card);   // seconds the result works in the chat card before it fills the screen
    const tf = snap(beats, s.tc + card + T.grow, s.tc + Math.min(.85, card) + T.grow, s.tc + Math.max(1.7, card) + T.grow);   // full screen lands on a beat
    s.tg = tf - T.grow; s.tf = tf;
    s.t1 = last && !cta ? tf + want : snap(beats, tf + want, tf + Math.max(.55, want - .25), tf + Math.min(it.length * .9, want + .6));   // the cut lands on a beat
    s.full = s.t1 - s.tf; t = s.t1;
    return s;
  });
  const outro = spec.outro?.steps?.length ? spec.outro : null;   // a closing "how to set this up" screen, after the cta if both
  const tEnd = t, tCta = cta ? tEnd + T.greet + Number(cta.hold ?? T.end) : tEnd, total = outro ? tCta + Number(outro.hold ?? 6.5) : tCta;

  const planFile = join(edit, 'showcase-plan.json'), source = join(edit, 'showcase.mp4');
  const thumbFrom = spec.clip ? [resolve(spec.clip), Number(spec.thumb_at ?? .3)] : [items[0].video, .3];
  const tiles = cta ? items.map((it, i) => ({video: it.video, at: it.tile_at ?? it.length * .5, out: join(dir, 'tiles', `${i + 1}.jpg`)})) : [];
  writeFileSync(planFile, JSON.stringify({items: plan, total, thumb_from: thumbFrom, music, tiles}, null, 1));
  console.log(`Assembling ${items.length} items, ${total.toFixed(2)} s ...`);
  run(python(), [join(templateDir, 'assemble.py'), planFile, source, join(dir, 'thumb.jpg')], 'Assembling the footage');

  // the footage project: no speech, so an empty transcript; the base theme is the app UI itself
  const words = join(edit, 'no-words.json'); writeFileSync(words, JSON.stringify({words: []}));
  run('node', [join(root, 'pipeline/footage.mjs'), project, source, words, '--uncut'], 'Preparing the footage');   // already-edited results (no raw take to cut); its starter storyboard is replaced below

  const thumb = `/projects/${project}/thumb.jpg`, commandDesc = spec.command_desc ?? 'video effects for your clips';
  const quiet = music ? -6 : 0;                                                     // sound effects sit under the music
  const keys = Number(spec.keys_gain ?? -10);                                        // typing (key_run) is heard over the music
  const stampOn = spec.stamp === false ? () => false : spec.stamp === 'all' ? () => true : i => i === 0;
  const layouts = [{at: 0, to: 'full', ramp: 0}], overlays = [], sounds = [];
  plan.forEach((s, i) => {
    const it = items[i];
    layouts.push({at: r3(s.tc), ...CARD, shadow: 0, border: 0, ramp: 0, backdrop: '#262624', face: [.5, .45]});
    layouts.push({at: r3(s.tg), to: 'full', ramp: T.grow, ease: 'smooth'});
    overlays.push({piece: 'overlays/composer', start: r3(s.t0), end: r3(s.tc),   // full frame: it paints the app over the (black) footage
      props: {command, commandDesc, name: it.name, desc: it.desc ?? '', thumb, ...(s.hold ? {menu, hold: s.hold} : {}), ...(s.pace !== 1 ? {pace: s.pace} : {})}});
    overlays.push({piece: 'overlays/chat', start: r3(s.tc), end: r3(s.tf), behind: true,
      props: {command: `${command} ${it.name}`, name: it.name, thumb, label: it.label ?? 'SPED UP'}});
    if (stampOn(i)) overlays.push({piece: 'overlays/stamp', start: r3(s.tf), end: r3(s.t1), props: {text: spec.stamp_text ?? 'Edited by Claude', y: 1640}});
    if (spec.sfx !== false) sounds.push({name: 'key_run', at: r3(s.ts + s.hold), gain: keys + quiet}, {name: 'pop', at: r3(s.ts + s.hold + .75 * s.pace), gain: -14 + quiet},
      {name: 'whoosh', at: r3(Math.max(0, s.tg - .12)), gain: -16 + quiet});
    // an item's own sounds ("sounds": [{name, at, gain}], `at` in seconds of its clip): placed where that moment of
    // the clip is on screen, following assemble.py's timing (sped up in the chat card, then real speed full screen)
    const L = it.length, speed = Math.max(1, (L - s.full) / (s.tf - s.tc)), short = L < s.t1 - s.tc;
    const onScreen = v => short ? s.t1 - L + v : v < L - s.full ? s.tc + v / speed : s.tf + v - (L - s.full);
    for (const snd of it.sounds ?? []) sounds.push({name: snd.name, at: r3(onScreen(Number(snd.at))), gain: Number(snd.gain ?? keys) + quiet});
  });
  if (cta) {
    const g = tEnd, e = tEnd + T.greet, total = tCta, hold = Number(cta.hold ?? T.end), more = Number(cta.more ?? 0);
    overlays.push({piece: 'overlays/greeting', start: r3(g), end: r3(e), props: {greeting: cta.greeting ?? 'Hey there', message: cta.keyword}});
    overlays.push({piece: 'overlays/endcard', start: r3(e), end: r3(total), props: {
      keyword: cta.keyword, reply: cta.reply ?? `Comment "${cta.keyword}" and I'll send you every effect`,
      title: cta.title ?? `Comment “${cta.keyword}”`, subtitle: cta.subtitle ?? `for all ${items.length + more} effects`, more,
      tiles: items.map((it, i) => ({name: it.name, image: `/projects/${project}/tiles/${i + 1}.jpg`}))}});
    if (hold < 2) console.warn('cta.hold under 2 s: the end card is on screen too briefly to read');
    if (spec.sfx !== false) sounds.push({name: 'key_run', at: r3(g + .12), gain: keys + quiet}, {name: 'pop', at: r3(g + .8), gain: -14 + quiet},
      {name: 'blip_up', at: r3(e + .45), gain: -18 + quiet}, {name: 'whoosh', at: r3(e + 1.25), gain: -15 + quiet});
  }
  if (outro) {
    const first = Number(outro.first ?? .45), every = Number(outro.every ?? .85);
    overlays.push({piece: 'overlays/setup-steps', start: r3(tCta), end: r3(total), sound: null,
      props: {title: outro.title ?? 'How to set this up 👇', steps: outro.steps, note: outro.note ?? '', first, every}});
    if (spec.sfx !== false) {
      sounds.push({name: 'whoosh', at: r3(Math.max(0, tCta - .12)), gain: -16 + quiet});
      outro.steps.forEach((_, i) => sounds.push({name: 'pop', at: r3(tCta + first + i * every), gain: -14 + quiet}));
      if (outro.note) sounds.push({name: 'blip_up', at: r3(tCta + first + outro.steps.length * every), gain: -16 + quiet});
    }
  }
  writeFileSync(join(dir, 'storyboard.json'), JSON.stringify({
    title: spec.title ?? 'Video effects showcase', theme: 'ui/claude',
    noVoice: true,                 // nobody speaks (sound effects, or the music): the quality check has no voice level to hold the sound to
    footage: {file: 'footage.mp4', duration: r3(total), uncut: true}, layouts, overlays, sounds,
    template: {id: 'video-effects-showcase', items: items.length},
  }, null, 2) + '\n');
  console.log(`Schedule: ${plan.map((s, i) => `${items[i].name} full ${s.tf.toFixed(2)}s cut ${s.t1.toFixed(2)}s`).join(' | ')}${cta ? ` | ending ${tEnd.toFixed(2)}-${tCta.toFixed(2)}s` : ''}${outro ? ` | setup steps ${tCta.toFixed(2)}-${total.toFixed(2)}s` : ''}`);
  // the storyboard page shows the video at a glance: one small frame every few seconds (fast, no quality check)
  run('node', [join(root, 'pipeline/frames.mjs'), project, '--strip'], 'Drawing the strip for the storyboard page');
}
