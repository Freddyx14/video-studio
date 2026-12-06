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
  return {
    seek(t) {
      const k = Math.max(0, Math.min(env.length - 1, t * RATE)), i = Math.floor(k), f = k - i;
      const open = env[i] * (1 - f) + (env[Math.min(i + 1, env.length - 1)] ?? 0) * f;
      body.goToAndStop((t * bodyData.fr) % bodyFrames, true);
      if (arms) arms.goToAndStop(((phase[i] * (1 - f) + phase[Math.min(i + 1, env.length - 1)] * f) % 1) * armFrames, true);
      mouth.goToAndStop((track.round[i] ? M + 1 : 0) + open * M, true);        // wide shape on frames 0..M, round on M+1..2M+1
      const pop = t < .45 ? 1 - Math.pow(1 - t / .45, 3) * (1 - .55) : 1;            // springs up at the start
      // energy: the character also wanders left and right, leans into the move and hops on loud syllables
      const walk = energy * (Math.sin(t * Math.PI * 2 * .23) * 70 + Math.sin(t * Math.PI * 2 * .61 + 1) * 22);
      const lean = energy * (Math.cos(t * Math.PI * 2 * .23) * 5 + Math.sin(t * Math.PI * 2 * 1.1) * 1.5);
      const bob = Math.sin(t * Math.PI * 2 * .8) * 6 * (1 + energy) - energy * open * 16, sway = Math.sin(t * Math.PI * 2 * .4) * 1.6 + lean;
      if (glow) box.style.filter = shine(open, t);
      box.style.transform = `translate(${walk.toFixed(2)}px, ${bob.toFixed(2)}px) rotate(${sway.toFixed(2)}deg) scale(${(pop * (1 - .025 * open)).toFixed(4)}, ${(pop * (1 + .045 * open)).toFixed(4)})`;
    },
    dispose() { arms?.destroy(); body.destroy(); mouth.destroy(); box.remove(); },
  };
}
