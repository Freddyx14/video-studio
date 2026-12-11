/* myth_marker: a huge outlined MYTH behind the head gets a red marker slash; under the face the myth is struck out and
   the fact lands, its last word in red. Original work. */
(function () {
/* a size that fits: `base` px for up to `n` letters, smaller for more (never under `lo`) */
const fit = (s, base, n, lo = 0) => Math.max(lo, Math.round(base * Math.min(1, n / Math.max(1, [...String(s)].length))));
StageWeb.define("myth_marker", {
  duration: 3.4,
  defaults: { kicker: "FACT CHECK", number: "Nº 01", word: "MYTH", myth: "You have to post every day.", fact: "Rhythm beats", accent: "volume." },
  grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(18,14,16,.62) 0%,rgba(18,14,16,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
  behind: (V, H) => `
<div id="kick" class="abs mono" style="left:64px;top:250px;font-size:24px;color:rgba(255,248,238,.92);display:flex;gap:16px;align-items:center">
  <i style="width:14px;height:14px;background:#FF3B30"></i>${H.esc(V.kicker)} <span style="opacity:.45">/</span> ${H.esc(V.number)}</div>
<div id="word" class="abs cond" style="left:0;width:1080px;top:292px;text-align:center;font-size:${fit(V.word, 430, 4)}px;white-space:nowrap;color:rgba(255,255,255,.08);
  -webkit-text-stroke:5px #FFF8EE;filter:drop-shadow(0 10px 26px rgba(0,0,0,.35))">${H.letters(V.word)}</div>
<svg id="slash" class="abs" style="left:0;top:372px" width="1080" height="260" viewBox="0 0 1080 260">
  <defs><filter id="mk" x="-5%" y="-30%" width="110%" height="160%">
    <feTurbulence type="fractalNoise" baseFrequency=".035 .5" numOctaves="2" seed="4"/>
    <feDisplacementMap in="SourceGraphic" scale="22"/></filter></defs>
  <g style="filter:url(#mk) drop-shadow(0 10px 18px rgba(90,0,0,.4))">
    <path class="draw" d="M54 176 C260 150 520 120 1030 70" stroke="#FF3B30" stroke-width="64" stroke-linecap="round" fill="none" opacity=".96"/>
    <path class="draw" d="M90 196 C380 160 700 128 1000 100" stroke="#FF3B30" stroke-width="22" stroke-linecap="round" fill="none" opacity=".6"/></g></svg>`,
  front: (V, H) => `
<div id="band" class="abs" style="left:0;top:1170px;width:1080px;height:420px;background:linear-gradient(180deg,rgba(14,9,11,0) 0%,rgba(14,9,11,.5) 24%,rgba(14,9,11,.55) 64%,rgba(14,9,11,0) 100%)"></div>
<div class="abs" style="left:64px;top:1222px;width:872px">
  <div id="mythline" style="display:flex;align-items:baseline;gap:22px">
    <span class="mono" style="flex:none;width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:${fit(V.word, 20, 7, 14)}px;color:#FF6A60">${H.esc(V.word)}</span>
    <span class="shadowtext sw" style="position:relative;min-width:0;font-weight:600;font-size:44px;letter-spacing:-.02em;color:rgba(255,248,238,.82)">${H.esc(V.myth)}
      <i id="strike" data-keep style="position:absolute;left:-4px;right:-4px;top:54%;height:5px;background:#FF3B30;border-radius:3px;transform-origin:left"></i></span></div>
  <div id="rule" style="height:2px;margin:22px 0 14px;background:linear-gradient(90deg,rgba(255,255,255,.5),rgba(255,255,255,0));transform-origin:left"></div>
  <div id="factline" style="display:flex;align-items:baseline;gap:22px">
    <span class="mono" style="flex:none;width:100px;font-size:20px;color:#FFF8EE">FACT</span>
    <span class="shadowtext sw" style="min-width:0;font-weight:700;font-size:${fit(V.fact + " " + V.accent, 74, 20, 46)}px;line-height:1.04;letter-spacing:-.035em">${H.esc(V.fact)}
      <em id="vol" data-keep class="serif" style="display:inline-block;font-weight:600;font-size:${fit(V.fact + " " + V.accent, 86, 20, 54)}px;color:#FF4B40">${H.esc(V.accent)}</em></span></div></div>`,
  anim(tl) {
    tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
      .from("#word .ch", { yPercent: -120, rotation: (i) => [-16, 12, -10, 14][i % 4], scale: 1.6, opacity: 0, duration: .55, ease: "back.out(2.8)", stagger: .07 }, 0)
      .fromTo("#slash .draw", { strokeDashoffset: 1100 }, { strokeDashoffset: 0, duration: .32, ease: "power4.in", stagger: .05 }, .5)
      .fromTo("#behind", { x: 0 }, { x: 16, duration: .04, yoyo: true, repeat: 5, ease: "none", immediateRender: false }, .82)
      .fromTo("#band", { opacity: 0 }, { opacity: 1, duration: .4 }, .45)
      .from("#mythline .mono", { x: -50, opacity: 0, duration: .35, ease: "back.out(2.4)" }, .55)
      .from("#mythline .wi", { yPercent: 115, duration: .45, ease: "back.out(2)", stagger: .045 }, .6)
      .from("#strike", { scaleX: 0, duration: .3, ease: "power3.inOut" }, 1.02)
      .from("#rule", { scaleX: 0, duration: .5, ease: "power3.out" }, .95)
      .from("#factline .mono", { x: -50, opacity: 0, duration: .35, ease: "back.out(2.4)" }, 1.05)
      .from("#factline .wi", { yPercent: 125, rotation: 8, duration: .55, ease: "back.out(2.4)", stagger: .08 }, 1.1)
      .from("#vol", { scale: 0, rotation: -14, opacity: 0, duration: .7, ease: "elastic.out(1,.45)", transformOrigin: "30% 70%" }, 1.3);
  },
});
})();
