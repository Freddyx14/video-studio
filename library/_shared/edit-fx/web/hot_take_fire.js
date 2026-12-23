/* hot_take_fire: HOT TAKE slams in tilted behind the head in a fire gradient while the temperature counts up and a
   thermometer fills down the left side; under the face the take rises word by word, its key word flares in orange and a
   heat meter lights up to 9/10. Original work. */
(function () {
  const fit = (s, base, n, lo = 0) => Math.max(lo, Math.round(base * Math.min(1, n / Math.max(1, [...String(s)].length))));
  const num = (s, lo, hi, d) => { const v = parseInt(String(s), 10); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  const ticks = () => {
    let s = "";
    for (let i = 0; i < 19; i++) s += `<line class="tk" x1="${i % 4 ? 70 : 58}" y1="${60 + i * 30}" x2="92" y2="${60 + i * 30}" stroke="#FFF1DC" stroke-width="${i % 4 === 0 ? 4 : 2.5}" opacity=".8"/>`;
    return s;
  };
  const heat = (lit, max) => {
    let s = "";
    for (let i = 0; i < max; i++) {
      if (i < lit) { const k = lit > 1 ? i / (lit - 1) * 8 : 0; s += `<i class="seg" style="flex:1;height:24px;border-radius:5px;background:hsl(${(48 - k * 4.5).toFixed(1)},100%,${(60 - k * 1.5).toFixed(1)}%);box-shadow:0 0 12px rgba(255,100,30,.55)"></i>`; }
      else s += `<i class="seg" style="flex:1;height:24px;border-radius:5px;background:rgba(255,255,255,.22)"></i>`;
    }
    return s;
  };

  StageWeb.define("hot_take_fire", {
    duration: 3.4,
    frontTop: 1226,
    css: "#title .ch{padding-top:.25em;margin-top:-.25em;background:linear-gradient(180deg,#FFF6C9 0%,#FFC23A 36%,#FF6A1F 70%,#E2261B 100%);-webkit-background-clip:text;background-clip:text;color:transparent}",
    defaults: { kicker: "TEMPERATURE CHECK", degrees: "98", title: "HOT TAKE", line: "Trending audio is", accent: "killing", rest: "your reach.", sub: "HEAT", score: "9", max: "10" },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(40,12,4,.62) 0%,rgba(40,12,4,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(700px 480px at 540px 380px,rgba(255,110,30,.36),transparent 70%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;text-align:center;font-size:24px;color:rgba(255,244,230,.92);display:flex;justify-content:center;gap:16px;align-items:center;white-space:nowrap">
  <i style="width:12px;height:12px;border-radius:50%;background:#FF5A1F;box-shadow:0 0 18px #FF5A1F"></i>${H.esc(V.kicker)} <span style="opacity:.45">/</span> <span id="deg">${H.esc(V.degrees)}</span>°</div>
<div id="title" class="abs cond" style="left:0;width:1080px;top:300px;text-align:center;font-size:${fit(V.title, 232, 8)}px;white-space:nowrap;transform:rotate(-6deg);
  filter:drop-shadow(0 0 30px rgba(255,90,20,.55)) drop-shadow(0 14px 24px rgba(60,10,0,.4))">${H.letters(V.title)}</div>
<svg id="thermo" class="abs" style="left:62px;top:470px" width="150" height="700" viewBox="0 0 150 700">
  <defs><linearGradient id="hg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E2261B"/><stop offset=".6" stop-color="#FF6A1F"/><stop offset="1" stop-color="#FFC23A"/></linearGradient>
    <filter id="hb"><feGaussianBlur stdDeviation="14"/></filter></defs>
  <g id="glass">
  <rect x="40" y="20" width="70" height="580" rx="35" fill="rgba(255,255,255,.16)" stroke="rgba(255,241,220,.85)" stroke-width="4"/>
  <circle cx="75" cy="620" r="66" fill="rgba(255,255,255,.16)" stroke="rgba(255,241,220,.85)" stroke-width="4"/></g>
  <g id="merc"><rect x="44" y="30" width="62" height="560" rx="31" fill="url(#hg)" filter="url(#hb)" opacity=".7"/>
  <rect x="58" y="44" width="34" height="580" rx="17" fill="url(#hg)"/></g>
  <circle id="bulb" cx="75" cy="620" r="50" fill="#E2261B"/>
  <circle id="hl" cx="60" cy="604" r="12" fill="rgba(255,255,255,.45)"/>
  ${ticks()}</svg>`,
    front: (V, H) => {
      const max = num(V.max, 1, 20, 10), lit = num(V.score, 0, max, 9);
      const n = Math.max([...V.line].length, [...(V.accent + " " + V.rest)].length);
      return `
<div id="band" class="abs" style="left:0;top:1170px;width:1080px;height:420px;background:linear-gradient(180deg,rgba(24,8,2,0) 0%,rgba(24,8,2,.5) 24%,rgba(24,8,2,.56) 64%,rgba(24,8,2,0) 100%)"></div>
<div class="abs" style="left:64px;top:1226px;width:872px">
  <div class="sw shadowtext" style="font-weight:700;font-size:${fit("x".repeat(n), 72, 19, 52)}px;line-height:1.04;letter-spacing:-.035em">${H.esc(V.line)}<br data-keep>
    <em id="kill" data-keep class="serif" style="display:inline-block;font-weight:700;font-size:1.195em;color:#FF7A2E;text-shadow:0 0 30px rgba(255,90,20,.6)">${H.esc(V.accent)}</em> ${H.esc(V.rest)}</div>
  <div style="display:flex;align-items:center;gap:20px;margin-top:26px">
    <span id="heatlbl" class="mono" style="font-size:20px;color:rgba(255,244,230,.8);white-space:nowrap">${H.esc(V.sub)}</span>
    <div style="flex:1;display:flex;gap:8px">${heat(lit, max)}</div>
    <span id="scorebox" class="mono" style="font-size:20px;color:#FF7A2E;display:inline-block;white-space:nowrap"><span id="score">${H.esc(V.score)}</span>/${H.esc(V.max)}</span></div></div>`;
    },
    anim(tl, V) {
      const d = parseInt(V.degrees, 10), sc = parseInt(V.score, 10), c = { d: 0, s: 0 };
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0);
      if (/^\d+$/.test(V.degrees.trim())) tl.to(c, { d, duration: 1.1, ease: "power2.out", onUpdate: () => { document.getElementById("deg").textContent = Math.round(c.d); } }, 0);
      tl.from("#title .ch", { y: -260, scale: 2.2, rotation: (i) => (i % 2 ? 14 : -14), opacity: 0, filter: "blur(18px)", duration: .5, ease: "back.out(2.6)", stagger: .05 }, 0)
        .fromTo("#behind", { x: 0 }, { x: 14, duration: .04, yoyo: true, repeat: 5, ease: "none", immediateRender: false }, .5)
        .from("#glass", { scaleY: 0, transformOrigin: "50% 100%", duration: .5, ease: "back.out(1.8)" }, .3)
        .from("#bulb, #hl", { scale: 0, transformOrigin: "50% 50%", duration: .45, ease: "back.out(3.5)" }, .4)
        .from(".tk", { scaleX: 0, transformOrigin: "100% 50%", duration: .2, ease: "back.out(3)", stagger: -.02 }, .55)
        .from("#merc", { scaleY: 0, transformOrigin: "50% 100%", duration: 1.0, ease: "back.out(1.4)" }, .6)
        .fromTo("#band", { opacity: 0 }, { opacity: 1, duration: .4 }, .45)
        .from("#front .wi", { yPercent: 145, rotation: 6, duration: .45, ease: "back.out(2.4)", stagger: .06 }, .6)
        .from("#kill", { scale: 0, rotation: -18, duration: .75, ease: "elastic.out(1,.42)", transformOrigin: "30% 70%" }, .95)
        .from("#heatlbl", { x: -40, opacity: 0, duration: .3, ease: "back.out(2.4)" }, 1.05)
        .from(".seg", { scaleY: 0, scaleX: .3, opacity: 0, duration: .3, ease: "back.out(4)", stagger: .06 }, 1.1)
        .from("#scorebox", { scale: 0, x: 30, duration: .4, ease: "back.out(3)" }, 1.1);
      if (/^\d+$/.test(V.score.trim())) tl.to(c, { s: sc, duration: .6, ease: "none", onUpdate: () => { document.getElementById("score").textContent = Math.round(c.s); } }, 1.1);
    },
  });
})();
