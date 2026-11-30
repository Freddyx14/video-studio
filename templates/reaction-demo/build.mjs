// Reaction, then the demo: a short with no voice-over. Four beats, every change a hard cut:
//   1. the reaction: a few seconds of a person reacting, one plain line of text above the head
//   2. the app at work: screen recordings, sped up so each step takes a second or three
//   3. the result: the finished thing, jumping through its best moments, under a label ("the result:")
//   4. the closing ask (optional): one line under the result for the last seconds
// The beats are different clips, so the build joins them into one 1080x1920 clip first and the storyboard only adds
// the words. The rules it follows are in README.md, "The rules".
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const KIT = 'ui/reaction-demo', FPS = 30;
const FRAME = {x: 40, width: 1000, centre: 860};      // where a picture that is not 9:16 sits: side margins, a little above the middle
const BACKDROP = '#0E0E10';
const r3 = x => Math.round(x * 1000) / 1000, even = x => Math.round(x / 2) * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function probe(file) {
  if (!existsSync(file)) throw Error(`No such file: ${file}`);
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height:stream_side_data=rotation:stream_tags=rotate', '-of', 'json', file], {encoding: 'utf8'});
  if (r.status !== 0) throw Error(`Cannot read ${file}`);
  const j = JSON.parse(r.stdout), v = j.streams.find(s => s.codec_type === 'video');
  if (!v) throw Error(`${file} has no picture.`);
  const turned = Math.abs(Number(v.side_data_list?.[0]?.rotation ?? v.tags?.rotate ?? 0)) % 180 === 90;      // a phone clip stored on its side
  return {duration: Number(j.format.duration), width: turned ? v.height : v.width, height: turned ? v.width : v.height, audio: j.streams.some(s => s.codec_type === 'audio')};
}

/** The filters that put one source picture into the 9:16 frame, and the box it lands in (null when it fills the frame). */
function place(info, part, frame, backdrop) {
  const chain = [], c = part.crop;
  let w = info.width, h = info.height;
  if (c) { chain.push(`crop=iw*${c.width ?? 1}:ih*${c.height ?? 1}:iw*${c.x ?? 0}:ih*${c.y ?? 0}`); w *= c.width ?? 1; h *= c.height ?? 1; }
  const fit = part.fit ?? (w / h > .7 ? 'fit' : 'fill');        // a tall picture fills the frame; a wide or square one is shown whole
  if (fit === 'fill') return {chain: [...chain, 'scale=1080:1920:force_original_aspect_ratio=increase', 'crop=1080:1920'], box: null};
  const width = even(frame.width), height = even(Math.min(1400, width * h / w)), y = even(clamp(frame.centre - height / 2, 300, 1920 - 360 - height));
  return {chain: [...chain, `scale=${width}:${height}:force_original_aspect_ratio=increase`, `crop=${width}:${height}`, `pad=1080:1920:${frame.x}:${y}:color=0x${backdrop.replace('#', '')}`], box: {x: frame.x, y, width, height}};
}

export default async function build(ctx) {
  const {spec, dir, project} = ctx;
  const reaction = spec.reaction ?? {}, demo = [].concat(spec.demo ?? []), outcome = spec.outcome ?? {};
  if (!reaction.clip) throw Error('The spec needs "reaction": {"clip": "<the reaction footage>", "text": "<the line above the head>"}.');
  if (!demo.length || demo.some(d => !d.clip)) throw Error('The spec needs "demo": one or more {"clip": "<screen recording>", "start", "end", "seconds"} steps.');
  if (!outcome.clip) throw Error('The spec needs "outcome": {"clip": "<the finished video>", "moments": [seconds, ...]}.');
  const frame = {...FRAME, ...spec.frame}, backdrop = spec.backdrop ?? BACKDROP;

  // 1. Every beat becomes one or more parts: a stretch of a source clip, how fast it plays and where it sits.
  const parts = [];
  const add = (beat, source, from, length, seconds, extra = {}) => {
    const file = ctx.resolve(source.clip), info = probe(file);
    if (from >= info.duration) throw Error(`${beat}: starts at ${from}s, but ${source.clip} is only ${info.duration.toFixed(1)}s long.`);
    length = Math.min(length ?? info.duration - from, info.duration - from);
    parts.push({beat, file, info, from, length, seconds: seconds ?? length, ...place(info, source, frame, backdrop), ...extra});
  };
  add('reaction', reaction, reaction.start ?? 0, reaction.seconds ?? 3, reaction.seconds ?? 3);
  demo.forEach((step, i) => {
    const from = step.start ?? 0, length = step.end != null ? step.end - from : undefined;
    add('demo', step, from, length, step.seconds ?? Math.min(2.5, length ?? 2.5), {step: i, label: step.label});
  });
  const each = outcome.each ?? .8, length = probe(ctx.resolve(outcome.clip)).duration;
  const moments = outcome.moments?.length ? outcome.moments : Array.from({length: 6}, (_, i) => r3(length * (i + .5) / 6));      // without a list: six, evenly spread
  moments.forEach(m => add('outcome', outcome, m, each, each));

  // 2. Join them: each part 1080x1920 at 30 fps without sound, then end to end.
  const work = join(dir, 'assets', 'reaction-demo'); rmSync(work, {recursive: true, force: true}); mkdirSync(work, {recursive: true});
  let at = 0;
  parts.forEach((p, i) => {
    const file = join(work, `part-${String(i + 1).padStart(2, '0')}.mp4`), speed = p.length / p.seconds;
    ctx.run('ffmpeg', ['-v', 'error', '-y', '-ss', String(p.from), '-t', String(p.length), '-i', p.file, '-an',
      '-vf', [`setpts=(PTS-STARTPTS)/${speed}`, ...p.chain, 'setsar=1', `fps=${FPS}`].join(','), '-t', String(p.seconds),
      '-c:v', 'libx264', '-crf', '15', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', file], `Preparing part ${i + 1} (${p.beat})`);
    p.out = file; p.start = r3(at); at += probe(file).duration; p.end = r3(at);
  });
  const total = r3(at), list = join(work, 'parts.txt'), silent = join(work, 'picture.mp4'), joined = join(work, 'joined.mp4');
  writeFileSync(list, parts.map(p => `file '${p.out.replace(/'/g, `'\\''`)}'`).join('\n') + '\n');
  ctx.run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent], 'Joining the parts');

  // 3. Sound: a music bed of your own for the whole video, or the reaction's own sound and then silence.
  const music = spec.music, first = parts[0];
  const sound = music?.file
    ? {input: ['-ss', String(music.start ?? 0), '-i', ctx.resolve(music.file)], filter: `loudnorm=I=${-14 + (music.gain ?? 0)}:TP=-1.5:LRA=11,afade=t=out:st=${Math.max(0, total - .4)}:d=.4,apad`}
    : first.info.audio && reaction.sound !== false
      ? {input: ['-ss', String(first.from), '-t', String(first.length), '-i', first.file], filter: 'apad'}
      : {input: ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'], filter: 'anull'};
  ctx.run('ffmpeg', ['-v', 'error', '-y', '-i', silent, ...sound.input, '-filter_complex', `[1:a]${sound.filter}[a]`, '-map', '0:v', '-map', '[a]',
    '-t', String(total), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', joined], 'Adding the sound');
  if (!music?.file) console.warn('No "music": the video is silent after the reaction. Add a track you may use ("music": {"file", "start"}), or add the sound in the app when you post.');

  // 4. The footage project: nobody speaks, so the word list is empty and there are no captions.
  writeFileSync(join(work, 'words.json'), '{"words": []}\n');
  ctx.run('node', ['pipeline/footage.mjs', project, joined, join(work, 'words.json'), '--theme', spec.theme ?? 'modern', '--uncut'], 'Preparing the footage');
  const faces = JSON.parse(readFileSync(join(dir, 'faces.json'), 'utf8')), duration = faces.duration;

  // 5. The words. The reaction's line goes above the head (never over the face); labels sit just above their window.
  const overlays = [], note = (lines, y, start, end, size) => end - start > .1 && overlays.push({piece: 'overlays/note', theme: KIT, start, end, props: {lines: [].concat(lines), y: Math.round(y), ...(size ? {size} : {})}});
  const beat = name => parts.filter(p => p.beat === name), reactionEnd = beat('reaction').at(-1).end, outcomeStart = beat('outcome')[0].start;
  if (reaction.text) {
    const seen = (faces.track ?? []).filter(f => f[0] < reactionEnd && f[3] > 0), lines = [].concat(reaction.text);
    let y = reaction.textY;
    if (y == null && seen.length) {
      const top = Math.min(...seen.map(f => f[2])) * 1920, bottom = Math.max(...seen.map(f => f[2] + f[4])) * 1920, head = bottom - top;
      const above = top - head * .3 - 40 - (lines.length - 1) * 64;                         // .3: the hair above the tracked face
      y = above >= 260 ? above : bottom + head * .25 + 60;                                  // no room above the head: under the chin instead
      if (above < 260) console.warn(`The reaction's head starts at y ${Math.round(top)}: no room above it for the line, so it sits under the chin. Leave more space above the head when recording.`);
    }
    note(lines, y ?? 420, 0, reactionEnd);
  }
  const labelY = box => box ? box.y - 70 : 300;
  beat('demo').forEach(p => p.label && note(p.label, labelY(p.box), p.start, p.end, 44));
  const result = beat('outcome')[0], label = outcome.label === undefined ? 'the result:' : outcome.label;
  if (label) note(label, labelY(result.box), outcomeStart, duration, 44);
  const cta = spec.cta?.text ? spec.cta : null;
  if (cta) note(cta.text, cta.y ?? (result.box ? result.box.y + result.box.height + 90 : 1380), r3(Math.max(outcomeStart, duration - (cta.seconds ?? 2.5))), duration, 48);

  const existing = JSON.parse(readFileSync(join(dir, 'storyboard.json'), 'utf8'));
  const storyboard = {
    title: spec.name ?? project, theme: spec.theme ?? 'modern',
    captions: existing.captions,
    captionTrack: [{start: 0, end: duration, hide: true}],      // no voice, so no captions; no "plan": the template is the plan
    noVoice: true,                 // the quality check has no voice level to hold the sound to
    autoSounds: false,             // hard cuts in silence or on music: no event sounds
    sounds: [],
    footage: {...existing.footage, file: 'footage.mp4', duration, uncut: true},
    zooms: [], effects: [], transitions: [],
    overlays,
    template: {id: 'reaction-demo', beats: parts.map(p => ({beat: p.beat, start: p.start, end: p.end}))},
  };
  writeFileSync(join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 2) + '\n');
  console.log(`Reaction 0-${reactionEnd}s, app at work ${reactionEnd}-${outcomeStart}s (${demo.length} step${demo.length > 1 ? 's' : ''}), result ${outcomeStart}-${duration}s (${moments.length} moments)${cta ? ', closing ask over the last ' + (cta.seconds ?? 2.5) + 's' : ''}.`);
}
