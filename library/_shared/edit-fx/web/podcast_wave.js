/* podcast_wave: a teal waveform draws across behind the head and breathes under a big condensed show title, with an
   ON AIR line typing on above it; under the face a dark-glass episode player opens, its play button spins in and the
   progress bar runs while the time counts up. Original work. */
(function () {
  const P = "#34D6C6";
  const fit = (s, base, n, lo = 0) => Math.max(lo, Math.round(base * Math.min(1, n / Math.max(1, [...String(s)].length))));
  const bars = () => {
    let s = "";
    for (let i = 0; i < 56; i++) {
      const x = 26 + i * 18.6, h = 34 + 210 * Math.abs(Math.sin(i * .53) * Math.cos(i * .21)) + 26 * Math.abs(Math.sin(i * 1.7));
      s += `<rect x="${x.toFixed(1)}" y="${(660 - h / 2).toFixed(1)}" width="9" height="${h.toFixed(1)}" rx="4.5"/>`;
    }
    return s;
  };
  const secs = (s) => { const m = /^\s*(\d{1,3}):(\d{2})\s*$/.exec(String(s)); return m ? +m[1] * 60 + +m[2] : null; };

  StageWeb.define("podcast_wave", {
    duration: 3.4,
    frontTop: 1224,
    defaults: { live: "ON AIR", show: "A PODCAST", episode: "EP 37", title: "SLOW HOURS", meta: "EP 37 · 48 MIN · NEW", line: "Why rest is a", accent: "skill", now: "12:04", left: "-36:06" },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(6,22,26,.62) 0%,rgba(6,22,26,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(760px 420px at 540px 600px,rgba(52,214,198,.20),transparent 72%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<svg class="full" viewBox="0 0 1080 1920"><defs><linearGradient id="wv" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#C9FFF8"/><stop offset=".5" stop-color="${P}"/><stop offset="1" stop-color="#0E8C86" stop-opacity=".7"/></linearGradient>
  <filter id="wg" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="10"/></filter></defs>
  <g id="wglow" fill="url(#wv)" opacity=".55" filter="url(#wg)">${bars()}</g><g id="wbars" fill="url(#wv)">${bars()}</g>
  <line id="wline" x1="20" y1="660" x2="1060" y2="660" stroke="rgba(201,255,248,.7)" stroke-width="3"/></svg>
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;text-align:center;font-size:24px;color:rgba(230,255,252,.92);display:flex;justify-content:center;gap:16px;align-items:center;white-space:nowrap">
  <i id="rec" style="width:12px;height:12px;border-radius:50%;background:#FF4D5E;box-shadow:0 0 14px #FF4D5E"></i>${H.esc(V.live)} <span style="opacity:.45">·</span> ${H.esc(V.show)} <span style="opacity:.45">·</span> ${H.esc(V.episode)}</div>
<div id="title" class="abs cond" style="left:0;width:1080px;top:296px;text-align:center;font-size:${fit(V.title, 184, 10)}px;white-space:nowrap;color:#F2FFFD;
  filter:drop-shadow(0 12px 30px rgba(0,40,40,.45))">${H.letters(V.title)}</div>`,
    front: (V, H) => `
<div id="band" class="abs" style="left:0;top:1170px;width:1080px;height:420px;background:linear-gradient(180deg,rgba(4,16,18,0) 0%,rgba(4,16,18,.5) 24%,rgba(4,16,18,.56) 64%,rgba(4,16,18,0) 100%)"></div>
<div id="player" class="abs glass-dark" style="left:64px;top:1224px;width:872px;min-height:212px;border-radius:40px;padding:22px 38px;display:flex;align-items:center;gap:32px;color:#EFFFFC">
  <div id="play" style="flex:none;width:120px;height:120px;border-radius:50%;background:${P};display:grid;place-items:center;box-shadow:0 0 40px rgba(52,214,198,.5)">
    <svg width="44" height="50" viewBox="0 0 44 50"><path d="M8 4 L40 25 L8 46Z" fill="#06201E" stroke="#06201E" stroke-width="6" stroke-linejoin="round"/></svg></div>
  <div style="flex:1;min-width:0">
    <div id="epmeta" class="mono" style="font-size:20px;color:rgba(239,255,252,.6);white-space:nowrap">${H.esc(V.meta)}</div>
    <div class="sw" style="font-weight:700;font-size:${fit(V.line + " " + V.accent, 54, 19, 40)}px;line-height:1.08;letter-spacing:-.03em;margin-top:4px">${H.esc(V.line)}
      <em id="skill" data-keep class="serif" style="display:inline-block;font-weight:600;font-size:1.185em;color:${P}">${H.esc(V.accent)}</em></div>
    <div style="position:relative;height:8px;border-radius:4px;background:rgba(255,255,255,.16);margin-top:20px">
      <div id="fill" style="position:absolute;left:0;top:0;bottom:0;width:25%;border-radius:4px;background:${P};transform-origin:left"></div>
      <div id="knob" style="position:absolute;left:25%;top:50%;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:#fff;box-shadow:0 0 12px rgba(52,214,198,.8)"></div></div>
    <div class="mono" style="display:flex;justify-content:space-between;font-size:20px;color:rgba(239,255,252,.5);margin-top:10px"><span id="tnow">${secs(V.now) === null ? H.esc(V.now) : "0:00"}</span><span>${H.esc(V.left)}</span></div></div></div>`,
    anim(tl, V) {
      const end = secs(V.now), c = { s: 0 };
      const fmt = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
      tl.fromTo("#wline", { attr: { x2: 20 } }, { attr: { x2: 1060 }, duration: .4, ease: "power3.out" }, 0)
        .from("#wbars rect, #wglow rect", { scaleY: 0, transformOrigin: "50% 50%", duration: .5, ease: "back.out(3.2)", stagger: (i) => (i % 56) * .008 }, .08)
        .to("#wbars rect, #wglow rect", { scaleY: (i) => .55 + .45 * Math.abs(Math.sin((i % 56) * 1.3)), transformOrigin: "50% 50%", duration: .32, ease: "sine.inOut", yoyo: true, repeat: 7, stagger: (i) => Math.abs((i % 56) - 28) * .02 }, 1.0)
        .fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .fromTo("#rec", { opacity: 0 }, { opacity: 1, duration: .1, repeat: 5, yoyo: true, ease: "steps(1)" }, .4)
        .from("#title .ch", { yPercent: 110, scaleY: 1.6, opacity: 0, duration: .55, ease: "back.out(3)", stagger: { each: .04, from: "center" } }, .12)
        .fromTo("#band", { opacity: 0 }, { opacity: 1, duration: .4 }, .45)
        .fromTo("#player", { clipPath: "inset(45% 50% 45% 50% round 40px)" }, { clipPath: "inset(0% 0% 0% 0% round 40px)", duration: .6, ease: "power3.out" }, .55)
        .from("#player", { y: 120, scale: .8, duration: .7, ease: "back.out(2.2)" }, .55)
        .from("#play", { scale: 0, rotation: -120, duration: .7, ease: "elastic.out(1,.5)" }, .8)
        .fromTo("#epmeta", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .35, ease: "steps(16)" }, .9)
        .from("#player .wi", { yPercent: 120, duration: .45, ease: "back.out(2.4)", stagger: .06 }, .95)
        .from("#skill", { scale: 0, rotation: -16, duration: .7, ease: "elastic.out(1,.45)", transformOrigin: "20% 70%" }, 1.2)
        .from("#fill", { scaleX: 0, duration: .75, ease: "power2.out" }, 1.1)
        .from("#knob", { left: "0%", duration: .75, ease: "power2.out" }, 1.1)
        .from("#knob", { scale: 0, duration: .4, ease: "back.out(4)" }, 1.1);
      if (end !== null) tl.to(c, { s: end, duration: .75, ease: "power2.out", onUpdate: () => { document.getElementById("tnow").textContent = fmt(c.s); } }, 1.1);
    },
  });
})();
