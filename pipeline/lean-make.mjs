#!/usr/bin/env node
// Lean Blotato renderer (fork milestone 2, see LEAN.md): the graphics layer of a footage project, drawn in ONE
// browser session, with none of the stock make's per-frame overhead — no cache keys or file fingerprinting
// (pipeline/cache.mjs), no occupancy mapping, no chunk store, no quality-check gate.
//   node pipeline/lean-make.mjs <project> [--scale 1] [--from 0] [--to 36] [--frames-dir <dir>] [--out <file>] [--no-sound]
//                                       [--captions browser|ass|off]
// Captions: `browser` (the default) draws them in the page like the stock make. `ass` leaves them out
// of the page and burns the storyboard's own caption style onto the video with ffmpeg instead, from a
// subtitle file built by pipeline/captions-simple.mjs — the same look, no per-frame placement, no
// motion. `off` renders with no captions at all.
// The draft page is loaded once; the playhead is stepped frame by frame (window.draft.seek is a pure function
// of t, the piece contract) and each frame is captured with Page.captureScreenshot — the same two calls the
// stock combiner makes, minus everything around them. Frames where nothing is drawn (no overlay on screen,
// and no caption phrase in browser mode) are not captured at all: one blank picture is fed in their place,
// which is safe because seek is a pure function of t — a skipped visit cannot change a later frame.
// Frames are streamed straight into ffmpeg, which lays them over the footage; the sound pass afterwards
// is the stock one (pipeline/sounds.py), so the mix matches.
// Output: projects/<project>/out/lean/cut.mp4 (out/cut.mp4 is never touched). --frames-dir writes the raw
// graphics PNGs instead (frame layers included), for diffing against the stock pipeline or stock compositing.
// Not yet supported for the ffmpeg composite (use --frames-dir + the stock make there): layouts, zooms,
// storyboard effects, shader transitions, a footage look, and "behind": "person" graphics (they need the
// person mask). The draw itself supports the under/person layers exactly as the stock combiner takes them.
import {spawn, spawnSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {root, problemsOf, readProjectJson, readStoryboard, sfxDir} from './check.mjs';
import {buildFootageTimeline, DEFAULT_THEME} from './timeline.js';
import {openDraft} from './browser.mjs';
import {effectsPython} from './tools.mjs';
import {houseLufs, settings} from './settings.mjs';
import {buildAss, captionWindows, fontsDirFor, inWindows, mergeWindows, resolveLook} from './captions-simple.mjs';

const args = process.argv.slice(2), valued = ['--scale', '--from', '--to', '--frames-dir', '--out', '--captions'];
const value = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const project = args.find((a, i) => !a.startsWith('--') && !valued.includes(args[i - 1]));
const scale = Number(value('--scale')) || 1, fromSec = Number(value('--from')) || 0, framesDir = value('--frames-dir') ?? null;
const noSound = args.includes('--no-sound');
const capMode = value('--captions') ?? 'browser';
const since = t0 => `${((performance.now() - t0) / 1000).toFixed(1)} s`;
const run = (command, argv, what) => { if (spawnSync(command, argv, {stdio: 'inherit'}).status !== 0) throw Error(what + ' failed.'); };

try {
  if (!project) throw Error('Usage: node pipeline/lean-make.mjs <project> [--scale 1] [--from s] [--to s] [--frames-dir <dir>] [--out <file>] [--no-sound] [--captions browser|ass|off]');
  if (!['browser', 'ass', 'off'].includes(capMode)) throw Error(`--captions is browser, ass or off, not "${capMode}".`);
  const storyboard = readStoryboard(project);
  if (capMode === 'ass' && !storyboard.captions) throw Error('--captions ass needs a caption style in the storyboard ("captions": "<style>"), so it knows what look to draw.');
  if (!storyboard.footage) throw Error('lean-make is for footage projects for now (shot storyboards are a later milestone).');
  const problems = problemsOf(storyboard); if (problems.length) throw Error('Fix the storyboard first:\n' + problems.map(p => '  - ' + p).join('\n'));
  const words = readProjectJson(project, 'words.json')?.words ?? [], faces = readProjectJson(project, 'faces.json');
  const timeline = buildFootageTimeline(storyboard, words, faces), {width, height, fps} = timeline.format;
  const total = Math.floor(timeline.duration * fps);
  const from = Math.max(0, Math.round(fromSec * fps)), to = Math.min(total, value('--to') ? Math.round(Number(value('--to')) * fps) : total), count = to - from;
  if (count <= 0) throw Error(`Nothing to render: frames ${from}..${to}.`);
  const W = Math.round(width * scale), H = Math.round(height * scale), dir = join(root, 'projects', project);

  // Which extra pictures a frame needs, decided here from the timeline — the stock combiner learns the same
  // from its cache keys (pipeline/cache.mjs footageFrameKeys); the page is never asked to measure anything.
  const need = frame => {
    const time = Math.max(0, Math.min(timeline.duration, frame / fps));
    return {under: Boolean(timeline.layouts) && timeline.overlays.some(o => o.behind === true && time >= o.start && time < o.end),
            person: timeline.overlays.some(o => o.behind === 'person' && time >= o.start && time < o.end)};
  };
  const anyPerson = Array.from({length: count}, (_, i) => from + i).some(f => need(f).person);

  if (!framesDir) {      // the ffmpeg composite is a plain overlay: refuse what it cannot reproduce faithfully
    const blockers = [];
    if ((storyboard.layouts ?? []).length) blockers.push('layouts (clip windows)');
    if ((storyboard.zooms ?? []).length) blockers.push('zooms');
    if (timeline.events.length) blockers.push('storyboard effects');
    if (timeline.cuts.length) blockers.push('shader transitions');
    if (storyboard.footage.look) blockers.push('a footage look');
    if (anyPerson) blockers.push('"behind": "person" graphics (they need the person mask)');
    if (blockers.length) throw Error(`The lean composite cannot do ${blockers.join(', ')} yet. Draw the frames with --frames-dir and composite with the stock make, or wait for a later milestone.`);
  }
  if (capMode === 'browser' && storyboard.captions && storyboard.captionPlacement !== 'fixed' && !existsSync(join(dir, 'out', 'occupancy.json')))
    console.warn('  (note: captions are not fixed-placement and out/occupancy.json does not exist, so caption placement may differ from the stock make, which maps occupancy first)');

  const output = resolve(value('--out') ?? join(dir, 'out', 'lean', 'cut.mp4'));   // absolute: the encoder runs from the temp folder (see its spawn), so no path in its command may be relative to here
  // The stock make owns <project>/out/cut.mp4 and <project>/out/final.mp4 (the approval-gated renders).
  // Compare canonical paths — realpath follows symlinks and junctions, which a plain resolve() misses —
  // and refuse a stock render's name in ANY project's out folder, not just this one's: the rename at the
  // end must never land on a stock render, however the path was spelled or linked.
  const canonical = p => {
    const rest = [];
    let cur = resolve(p);
    for (;;) {
      try { return join(realpathSync(cur), ...rest); }
      catch { const parent = dirname(cur); if (parent === cur) return resolve(p); rest.unshift(basename(cur)); cur = parent; }
    }
  };
  const stockName = c => { const name = basename(c).toLowerCase(); return basename(dirname(c)).toLowerCase() === 'out' && (name === 'cut.mp4' || name === 'final.mp4'); };
  // Two paths are checked. The rename replaces the entry of that name in the real folder, so that is one: a stock
  // render that is itself a link leads somewhere else, yet the link in the out folder is what would be replaced.
  // Where the whole path leads is the other, so a link that points at a stock render is refused as well.
  const isStockRender = p => stockName(join(canonical(dirname(resolve(p))), basename(resolve(p)))) || stockName(canonical(p));
  const guardOut = () => { if (isStockRender(output)) throw Error(`--out cannot be a stock render (${output}): lean-make writes its own file (default out/lean/cut.mp4) and never replaces the stock make's output.`); };
  if (!framesDir) guardOut();
  if (framesDir) mkdirSync(framesDir, {recursive: true}); else mkdirSync(dirname(output), {recursive: true});
  console.log(`Lean render · ${project} · ${(count / fps).toFixed(1)}s · ${count} frames at ${W}x${H}${framesDir ? ' · frames to ' + framesDir : ''}`);

  // The look of this video's captions, read once: the subtitle builder below uses it, and so does the
  // window maths here (the caption style decides how the words group into phrases).
  const theme = storyboard.theme ?? DEFAULT_THEME;
  const look = storyboard.captions ? resolveLook({root, theme, storyboard, settingsBottom: settings().captions?.bottom, width: W, height: H}) : null;

  // The stretches with anything drawn on them: each overlay's own window, plus — when the page draws
  // the captions (browser mode) — the stretches a caption phrase is on screen. Outside them the
  // graphics layer is empty. A caption track can restyle or hide the captions stretch by stretch in
  // ways this does not model, so with one present the captions count as always on.
  const windows = mergeWindows([
    ...timeline.overlays.map(o => [o.start, o.end]),
    ...(capMode === 'browser' && look
      ? (storyboard.captionTrack?.length ? [[0, timeline.duration]] : captionWindows(words, {maxWords: look.maxWords, maxChars: look.maxChars}))
      : []),
  ]);

  // ----- the draw: one page, stepped frame by frame -----
  const t0 = performance.now();
  let seekMs = 0, shotMs = 0, pictures = 0, skipped = 0, blank = null;
  // One blank (fully transparent) picture at the frame size, made once by ffmpeg and reused for every
  // skipped frame: the encoder still gets a picture per frame, it is just not photographed.
  const blankPng = async () => blank ??= await new Promise((ok, bad) => {
    const ff = spawn('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `color=c=black@0.0:s=${W}x${H},format=rgba`, '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', 'pipe:1'], {stdio: ['ignore', 'pipe', 'inherit']});
    const chunks = []; ff.stdout.on('data', d => chunks.push(d));
    ff.on('error', bad);
    ff.on('exit', code => code === 0 && chunks.length ? ok(Buffer.concat(chunks)) : bad(Error('Could not make the blank frame (ffmpeg code ' + code + ').')));
  });
  const draft = await openDraft(project, {width, height, scale, transparent: true, captions: capMode === 'browser' ? undefined : 'off'});
  const loadMs = performance.now() - t0;
  let encoder = null, encoded = null, staging = null, tempDir = null;
  if (!framesDir) {
    // A unique temp folder per run: the staging file's name cannot be predicted (so a pre-planted file or
    // symlink in the output folder cannot redirect the write), and two renders aimed at the same output
    // never share temp paths.
    tempDir = mkdtempSync(join(dirname(output), '.lean-'));
    staging = join(tempDir, 'video.mp4');
    // Captions the ffmpeg way: build the subtitle file now (in the temp folder, so it is cleaned up
    // with everything else) and add one `subtitles` step to the filter below, after the overlay.
    let subsFilter = '';
    if (capMode === 'ass') {
      // The subtitle file and the theme's fonts are copied into the temp folder and named in the
      // filter with constants ('captions.ass', 'fonts'): inside a filter string a path is grammar
      // to ffmpeg, not just a name — a quote or colon in a folder name would break it or bend it —
      // so no path of the user's ever enters it. The encoder runs with the temp folder as its
      // working folder (see its spawn below), which is where the relative names resolve.
      writeFileSync(join(tempDir, 'captions.ass'), buildAss(words, look, {offset: from / fps, until: count / fps}));
      const fontsDir = fontsDirFor(root, theme);
      if (fontsDir) cpSync(fontsDir, join(tempDir, 'fonts'), {recursive: true});
      subsFilter = `,subtitles='captions.ass'${fontsDir ? `:fontsdir='fonts'` : ''}`;
      console.log(`Captions: subtitle burn-in of the "${storyboard.captions}" style (${look.font}, highlight ${look.highlight === false ? 'off' : look.highlight}, ${look.position})`);
    }
    const ffmpeg = spawn('ffmpeg', ['-v', 'error', '-y',
      '-ss', (from / fps).toFixed(6), '-i', join(dir, storyboard.footage.file),
      '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(fps), '-i', '-',
      // At another --scale the footage is sized to the graphics first: they are drawn at W x H, and laid over
      // full-size footage a half-size draft showed them at half size in the top left corner. (Even numbers:
      // the encoder takes no odd width or height; the overlay drops the graphics' one spare pixel.)
      '-filter_complex', (scale === 1 ? '[0:v]' : `[0:v]scale=${W - W % 2}:${H - H % 2}[footage];[footage]`) + '[1:v]overlay=0:0:format=auto' + subsFilter + ',format=yuv420p[v]',
      '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-crf', '18', '-r', String(fps), '-frames:v', String(count),
      // -t ends the footage's sound with the picture: -frames:v stops only the picture, and the copied sound
      // ran on to the end of the footage (a 2 s draft of a 27 s clip came out with 27 s of sound).
      '-t', (count / fps).toFixed(6), '-c:a', 'copy', '-movflags', '+faststart', staging], {cwd: tempDir, stdio: ['pipe', 'inherit', 'inherit']});
    encoder = ffmpeg; encoded = new Promise((ok, bad) => ffmpeg.on('exit', code => code === 0 ? ok() : bad(Error('FFmpeg failed with code ' + code))));
    encoded.catch(() => {});      // reported when awaited below; do not crash the draw loop on an early encoder death
    // But do not hang on one either: if the encoder dies mid-draw (a footage file it cannot read, a bad
    // filter), its stdin never drains again — fail the draw with the encoder's own error instead.
    encoder.stdin.on('error', error => { encoder.stdinError ??= error; });
    ffmpeg.on('exit', code => { if (code !== 0) encoder.stdinError ??= Error('FFmpeg exited with code ' + code + ' during the draw (see its output above).'); });
  }
  try {
    const feed = async data => {      // write one frame to the encoder, watching for its death while waiting
      if (encoder.stdinError) throw encoder.stdinError;
      if (!encoder.stdin.write(data)) await new Promise((ok, bad) => {
        const tick = setInterval(() => { if (encoder.stdinError) { clearInterval(tick); bad(encoder.stdinError); } }, 25);
        encoder.stdin.once('drain', () => { clearInterval(tick); ok(); });
      });
      if (encoder.stdinError) throw encoder.stdinError;
    };
    try {
      for (let frame = from; frame < to; frame++) {
        const layers = need(frame), shotBefore = shotMs, t = performance.now();
        const time = Math.max(0, Math.min(timeline.duration, frame / fps));
        if (!layers.under && !layers.person && !inWindows(windows, time)) {
          // Nothing is drawn at this moment: no seek, no screenshot — the blank picture instead.
          const data = await blankPng();
          if (framesDir) writeFileSync(join(framesDir, String(frame).padStart(5, '0') + '.png'), data);
          else await feed(data);
          skipped++;
          if ((frame - from + 1) % 60 === 0) process.stdout.write(`\r  drawing ${frame - from + 1}/${count}`);
          continue;
        }
        const shoot = async () => { const s = performance.now(); const data = await draft.screenshot(); shotMs += performance.now() - s; pictures++; return data; };
        await draft.evaluate(`window.draft.seek(${frame / fps})`);
        if (!layers.under && !layers.person) {
          const data = await shoot();
          if (framesDir) writeFileSync(join(framesDir, String(frame).padStart(5, '0') + '.png'), data);
          else await feed(data);
        } else {
          const pics = {};
          if (layers.under) { await draft.evaluate(`window.draft.layer('under')`); pics['.u'] = await shoot(); }
          if (layers.person) { await draft.evaluate(`window.draft.layer('person')`); pics['.p'] = await shoot(); }
          await draft.evaluate(`window.draft.layer(${layers.under ? "'over'" : "'top'"})`); pics[''] = await shoot();
          await draft.evaluate(`window.draft.layer('both')`);
          if (framesDir) for (const [layer, data] of Object.entries(pics)) writeFileSync(join(framesDir, String(frame).padStart(5, '0') + layer + '.png'), data);
          else await feed(pics['']);
        }
        seekMs += (performance.now() - t) - (shotMs - shotBefore);
        if ((frame - from + 1) % 60 === 0) process.stdout.write(`\r  drawing ${frame - from + 1}/${count}`);
      }
    } finally { await draft.close(); }
    const drawMs = performance.now() - t0 - loadMs;
    process.stdout.write('\r' + ' '.repeat(40) + '\r');
    console.log(`Graphics: drew ${count} frames (${pictures} pictures) in ${since(t0)} — page load ${(loadMs / 1000).toFixed(1)}s, draw ${(drawMs / 1000).toFixed(1)}s (${(count / (drawMs / 1000)).toFixed(1)} fps), of which screenshots ${(shotMs / 1000).toFixed(1)}s and seeks ${(seekMs / 1000).toFixed(1)}s${skipped ? `; skipped ${skipped} empty frame(s)` : ''}`);
    if (framesDir) {
      if (capMode === 'ass') {      // frames only, no composite: the subtitle file goes beside them, for the stock composite or a manual burn-in
        writeFileSync(join(framesDir, 'captions.ass'), buildAss(words, look, {offset: from / fps, until: count / fps}));
        console.log(`Captions: wrote ${join(framesDir, 'captions.ass')}`);
      }
      console.log(`Wrote ${pictures + skipped} PNG(s) to ${framesDir} in ${since(t0)} total.`); process.exit(0);
    }

    encoder.stdin.end(); await encoded;
    console.log(`Composite (ffmpeg overlay): ${since(t0)} elapsed`);

    // ----- the sound: the stock mix over the composited picture, exactly as the stock make ends a footage video -----
    let final = staging;
    const voiceLufs = timeline.voiceLufs ?? houseLufs();
    const sounds = (timeline.sounds ?? []).map(s => ({...s, at: +(s.at - from / fps).toFixed(3)})).filter(s => s.at > -3 && s.at < count / fps);
    const music = from === 0 && timeline.music ? {...timeline.music, dir: join(root, 'library/_shared/music')} : null;
    if (!noSound && (sounds.length || music || voiceLufs !== null)) {
      const mixed = join(tempDir, 'mixed.mp4'), soundPlan = join(tempDir, 'sounds.json'), t = performance.now();
      const voiceGains = (timeline.voiceGains ?? []).map(g => ({...g, start: g.start - from / fps, end: g.end - from / fps})).filter(g => g.end > 0);
      writeFileSync(soundPlan, JSON.stringify({sfxDir: sfxDir(), sounds, ...(music ? {music} : {}), voiceLufs, voiceEq: timeline.voiceEq ?? null, voiceGains, report: join(dir, 'out', 'lean', 'sound-report.json')}));
      run(effectsPython(), [join(root, 'pipeline/sounds.py'), staging, mixed, soundPlan], 'The sound-effects mix');
      final = mixed; console.log(`Sound effects: ${since(t)} (${sounds.length} cue(s), voice to ${voiceLufs} LUFS)`);
    }
    guardOut();      // re-check at the rename: the first check ran before the render, and a path can be re-linked while it runs
    renameSync(final, output);
    console.log(`Wrote ${output} · ${(count / fps).toFixed(1)}s · total ${since(t0)}`);
  } finally {
    // The temp folder goes away on EVERY exit past its creation — success, a failed composite, a failed
    // mix, a refused rename — never just on success, or failed renders leave footage and sound plans behind.
    if (tempDir) rmSync(tempDir, {recursive: true, force: true});
  }
} catch (error) { console.error(error.message); process.exitCode = 1; }
