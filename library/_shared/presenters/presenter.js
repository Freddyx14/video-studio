// A presenter character that narrates the whole video: it stands at the bottom of the frame, idles (blinks, arm
// swings, cap wobble: the body Lottie on the clock), bobs, and talks: its mouth Lottie is set every frame from the
// loudness of the narration at that moment, with a little squash on loud syllables.
// Everything is a pure function of t, so the review player and the frame renderer agree frame for frame.
//
// storyboard.presenter = {name: 'mushroom', x: 840, height: 700, bottom: -40, room: .8}
//   name    a folder here with body.json + mouth.json (generate.mjs writes them)
//   x       centre of the character, px from the left of a 1080 frame (default 820: bottom right, clear of most content)
//   height  px tall (default 560); bottom: px from the frame's bottom edge (negative = feet below it, default -40)
//   room    the player scales each shot's picture by this (default .8, from the top centre) so the graphics sit above
//           the character instead of under it; captions are not scaled
//   energy  0..2 (default 0: stands and bobs): how much it wanders left and right, leans and hops while talking
//   points  [seconds] (optional): instead of waving with the voice, the arms rest and the left arm points at each time
//   hop     px (optional, up to 200): a little jump on each point
//   spots   [{at, x, bottom?}] (optional): places it leaps to, at those seconds, and stays until the next

const RATE = 60;                                     // mouth envelope samples per second

async function lottieRuntime() {
  if (window.lottie) return window.lottie;
  await new Promise((ok, fail) => { const s = document.createElement('script'); s.src = '/library/_shared/vendor/lottie-5.12.2.min.js'; s.onload = ok; s.onerror = fail; document.head.append(s); });
  return window.lottie;
}

/**
 * The mouth track over the whole video at RATE per second: {open: 0..1, round: 0|1}.
 * - loudness from each shot's narration clip (RMS per 1/60 s, against that clip's loud syllables);
 * - gated by the transcript's word times, so it only moves on words (no flapping on breaths or room tone), and it
 *   shuts in the gaps between words;
 * - LEAD s early, as animators do: the mouth shape reads a frame before the sound arrives;
 * - quick to open, quick to close, so syllables read separately;
 * - round ("o", "oo", "w") vs wide: a low zero-crossing rate with energy means a dark, rounded vowel.
 */
const LEAD = .04;
async function mouthTrack(project, shots, words, duration) {
  const n = Math.ceil(duration * RATE) + 2, open = new Float32Array(n), zcr = new Float32Array(n), gate = new Float32Array(n);
  for (const w of words ?? []) for (let k = Math.max(0, Math.floor((w.start - .05) * RATE)); k <= Math.min(n - 1, Math.ceil((w.end + .02) * RATE)); k++) gate[k] = 1;
  const decoder = new OfflineAudioContext(1, 1, 44100), decoded = new Map();      // a recording is one file for every shot: decode it once
  for (const shot of shots) {
    if (!shot.audio?.file) continue;
    let buf;
    try { if (!decoded.has(shot.audio.file)) decoded.set(shot.audio.file, await decoder.decodeAudioData(await (await fetch(`/projects/${project}/voice/${shot.audio.file}`)).arrayBuffer())); buf = decoded.get(shot.audio.file); } catch { continue; }
    // the shot's own stretch of the file (all of a clip; `offset` and `duration` on a track)
    const from = Math.round((shot.audio.offset ?? 0) * buf.sampleRate), d = shot.audio.offset == null ? buf.getChannelData(0) : buf.getChannelData(0).subarray(from, from + Math.round(shot.audio.duration * buf.sampleRate)), hop = Math.round(buf.sampleRate / RATE), rms = [], zc = [];
    for (let i = 0; i + hop <= d.length; i += hop) {
      let e = 0, c = 0; for (let j = i; j < i + hop; j++) { e += d[j] * d[j]; if (j > i && (d[j] >= 0) !== (d[j - 1] >= 0)) c++; }
      rms.push(Math.sqrt(e / hop)); zc.push(c / hop);
    }
    const loud = [...rms].sort((a, b) => a - b)[Math.floor(rms.length * .95)] || 1;
    const start = Math.round((shot.audio.at - LEAD) * RATE);
    rms.forEach((v, k) => {
      const at = start + k; if (at < 0 || at >= n) return;
      const db = 20 * Math.log10(v / loud + 1e-9);                       // 0 at the loud syllables
      const o = Math.max(0, Math.min(1, (db + 22) / 18));
      const eased = o * o * (3 - 2 * o);                                 // smoothstep: crisp closed / open
      if (eased > open[at]) { open[at] = eased; zcr[at] = zc[k]; }
    });
  }
  // gate by words (allow LEAD of slack), then shape: open fast, close fast (about 50 ms to half)
  for (let k = 0; k < n; k++) if (!gate[Math.min(n - 1, k + Math.round(LEAD * RATE))]) open[k] = 0;
  for (let k = 1; k < n; k++) open[k] = Math.max(open[k], open[k - 1] * .62);
  // round vs wide: low zero-crossing rate while open (a dark vowel), held for at least 4 samples so it doesn't flicker
  const voiced = [...zcr].filter((z, k) => open[k] > .4 && z > 0).sort((a, b) => a - b), cut = voiced[Math.floor(voiced.length * .28)] ?? 0;
  const round = new Uint8Array(n); let hold = 0, cur = 0;
  for (let k = 0; k < n; k++) {
    const want = open[k] > .4 && zcr[k] > 0 && zcr[k] < cut ? 1 : 0;
    if (want !== cur && hold <= 0) { cur = want; hold = 4; } else hold--;
    round[k] = cur;
  }
  return {open, round};
}

export async function mountPresenter(host, spec, {project, shots, words, duration, width = 1080, height: frameH = 1920}) {
  const lottie = await lottieRuntime();
  const name = spec.name ?? 'mushroom', base = `/library/_shared/presenters/${name}`;
  const [bodyData, mouthData] = await Promise.all(['body', 'mouth'].map(part => fetch(`${base}/${part}.json`).then(r => { if (!r.ok) throw Error(`No presenter "${name}"`); return r.json(); })));
  const tall = spec.height ?? 560, wide = tall * bodyData.w / bodyData.h, x = spec.x ?? 840, bottom = spec.bottom ?? -40, energy = Math.max(0, Math.min(2, spec.energy ?? 0));
  // glow: a neon halo that pulses with the voice (true = magenta and cyan, or one hex colour); hue: turns the
  // character's own colours round the colour wheel, in degrees, and saturates them (-60 makes the red cap magenta)
  const HEX = /^#[0-9a-f]{3,8}$/i, glow = spec.glow === true ? ['#ff3df0', '#3de8ff'] : HEX.test(spec.glow ?? '') ? [spec.glow, spec.glow] : null;
  // with a glow the colours also drift slowly (±25° round the wheel), for a gently psychedelic shimmer
  const hue = Math.max(-180, Math.min(180, Number(spec.hue) || 0));
  const tint = t => { const h = hue + (glow ? Math.sin(t * .7) * 25 : 0); return h ? `hue-rotate(${h.toFixed(1)}deg) saturate(1.7) brightness(1.1) ` : ''; };
  const soft = c => c.length === 7 ? `${c}38` : c;                                 // a very faint halo (about a fifth strength)
  const shine = (open, t) => glow ? `${tint(t)}drop-shadow(0 0 ${(8 + 3 * open).toFixed(1)}px ${soft(glow[0])})`
    : `${tint(t)}drop-shadow(0 18px 30px rgba(0,0,0,.45))`;
  // a character whose arms are a file of their own (body meta "arms") waves them with the voice; they sit behind the body
  const armsData = bodyData.meta?.arms ? await fetch(`${base}/arms.json`).then(r => r.ok ? r.json() : null) : null;
  const box = host.ownerDocument.createElement('div');
  Object.assign(box.style, {position: 'absolute', left: `${x - wide / 2}px`, top: `${frameH - bottom - tall}px`, width: `${wide}px`, height: `${tall}px`, transformOrigin: '50% 100%', pointerEvents: 'none', filter: shine(0, 0)});
  const layers = ['arms', 'body', 'mouth'].map(() => { const d = document.createElement('div'); Object.assign(d.style, {position: 'absolute', inset: '0'}); box.append(d); return d; });
  host.append(box);
  // the arms canvas may be wider than the body's, centred on it
  if (armsData) Object.assign(layers[0].style, {left: `${(bodyData.w - armsData.w) / 2 / bodyData.w * 100}%`, right: 'auto', width: `${armsData.w / bodyData.w * 100}%`});
  const arms = armsData && lottie.loadAnimation({container: layers[0], renderer: 'svg', loop: false, autoplay: false, animationData: armsData});
  const body = lottie.loadAnimation({container: layers[1], renderer: 'svg', loop: false, autoplay: false, animationData: bodyData});
  const mouth = lottie.loadAnimation({container: layers[2], renderer: 'svg', loop: false, autoplay: false, animationData: mouthData});
  const track = await mouthTrack(project, shots, words, duration), env = track.open, bodyFrames = bodyData.op - bodyData.ip, M = mouthData.meta?.mouthFrames ?? 20;
  // arm phase, in wave cycles: a slow sway (.4 a second) in pauses, a frantic flap (up to 3.6 a second) while talking.
  // Summed over the voice envelope, smoothed so the flapping does not stutter between syllables: a pure function of t.
  const phase = new Float32Array(env.length); let talk = 0;
  for (let k = 1; k < env.length; k++) { talk = Math.max(env[k], talk * .96); phase[k] = phase[k - 1] + (.4 + 3.2 * talk) / RATE; }
  const armFrames = armsData ? armsData.op - armsData.ip : 1;
  // points: seconds in the video where the character points at the picture. Given, the arms stop flapping with the voice:
  // they rest half way (phase .25) with a slow sway, and at each point the left arm (raised at phase .5) lifts over a
  // quarter second, holds half a second and lowers again, so the gesture lands on the thing that appears.
  const points = Array.isArray(spec.points) ? spec.points.map(Number).filter(Number.isFinite).sort((a, b) => a - b) : null;
  const pointPhase = t => {
    let lift = 0;
    for (const p of points) {
      const d = t - p; if (d < -.3) break;
      lift = Math.max(lift, d < 0 ? 1 + d / .3 : d < .5 ? 1 : d < .9 ? 1 - (d - .5) / .4 : 0);
    }
    lift = lift * lift * (3 - 2 * lift);
    return .25 + .25 * lift + .025 * Math.sin(t * Math.PI * 2 * .3) * (1 - lift);
  };
  // spots: places the character jumps to, [{at, x, bottom?}] (seconds in the video, the same units as x and bottom).
  // At each one it crouches, leaps in an arc (higher for a longer jump), leans into the move and squashes as it lands.
  // hop: the height, in pixels, of a little jump on each point, so the gesture lands with a bounce.
  const spots = Array.isArray(spec.spots) ? spec.spots.filter(s => Number.isFinite(+s?.at) && Number.isFinite(+s?.x))
    .map(s => ({at: +s.at, x: +s.x, bottom: Number.isFinite(+s.bottom) ? +s.bottom : bottom})).sort((a, b) => a.at - b.at) : [];
  const hop = Math.max(0, Math.min(200, Number(spec.hop) || 0)), LEAP = .55;
  const ease = u => u * u * (3 - 2 * u);
  const leap = t => {
    let from = {x, bottom}, i = -1;
    while (i + 1 < spots.length && spots[i + 1].at <= t + .12) i++;
    if (i < 0) return {dx: 0, dy: 0, lean: 0, squash: 0};
    const s = spots[i]; if (i > 0) from = spots[i - 1];
    const d = t - s.at, dist = Math.hypot(s.x - from.x, s.bottom - from.bottom);
    if (dist < 1) return {dx: s.x - x, dy: bottom - s.bottom, lean: 0, squash: 0};
    const u = Math.max(0, Math.min(1, d / LEAP)), k = ease(u), arc = (90 + dist * .25) * 4 * u * (1 - u);
    const px = from.x + (s.x - from.x) * k, pb = from.bottom + (s.bottom - from.bottom) * k;
    const squash = d < 0 ? .1 * (1 + d / .12) : d > LEAP ? Math.max(0, .12 * (1 - (d - LEAP) / .18)) : 0;  // crouch, then land
    const lean = d >= 0 && d <= LEAP ? Math.sign(s.x - from.x) * 9 * Math.sin(Math.PI * u) : 0;
    return {dx: px - x, dy: bottom - pb - arc, lean, squash};
  };
  const bounce = t => {
    if (!hop || !points) return 0;
    let y = 0;
    for (const p of points) { const d = t - p; if (d < -.05) break; if (d < .35) y = Math.max(y, Math.sin(Math.PI * Math.max(0, d) / .35)); }
    return y * hop;
  };
  return {
    seek(t) {
      const k = Math.max(0, Math.min(env.length - 1, t * RATE)), i = Math.floor(k), f = k - i;
      const open = env[i] * (1 - f) + (env[Math.min(i + 1, env.length - 1)] ?? 0) * f;
      body.goToAndStop((t * bodyData.fr) % bodyFrames, true);
      if (arms && points) arms.goToAndStop(pointPhase(t) * armFrames, true);
      else if (arms) arms.goToAndStop(((phase[i] * (1 - f) + phase[Math.min(i + 1, env.length - 1)] * f) % 1) * armFrames, true);
      mouth.goToAndStop((track.round[i] ? M + 1 : 0) + open * M, true);        // wide shape on frames 0..M, round on M+1..2M+1
      const pop = t < .45 ? 1 - Math.pow(1 - t / .45, 3) * (1 - .55) : 1;            // springs up at the start
      // energy: the character also wanders left and right, leans into the move and hops on loud syllables
      const walk = energy * (Math.sin(t * Math.PI * 2 * .23) * 70 + Math.sin(t * Math.PI * 2 * .61 + 1) * 22);
      const lean = energy * (Math.cos(t * Math.PI * 2 * .23) * 5 + Math.sin(t * Math.PI * 2 * 1.1) * 1.5);
      const bob = Math.sin(t * Math.PI * 2 * .8) * 6 * (1 + energy) - energy * open * 16, sway = Math.sin(t * Math.PI * 2 * .4) * 1.6 + lean;
      if (glow) box.style.filter = shine(open, t);
      const j = leap(t), sx = pop * (1 - .025 * open) * (1 + j.squash * .6), sy = pop * (1 + .045 * open) * (1 - j.squash);
      box.style.transform = `translate(${(walk + j.dx).toFixed(2)}px, ${(bob + j.dy - bounce(t)).toFixed(2)}px) rotate(${(sway + j.lean).toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    },
    dispose() { arms?.destroy(); body.destroy(); mouth.destroy(); box.remove(); },
  };
}
