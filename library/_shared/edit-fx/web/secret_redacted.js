/* secret_redacted: a declassified file behind the head - THE, a black redaction bar that slams down and stamps REDACTED,
   then NOBODY USES letter by letter; under the face a black cover peels off the answer, its last words in gold serif. Original work. */
(function () {
  const GOLD = "#E7C66A";
  const fit = (sel, w, origin) => document.querySelectorAll(sel).forEach((el) => { const s = Math.min(1, w / el.scrollWidth); if (s < 1) gsap.set(el, { scale: s, transformOrigin: origin }); });

  StageWeb.define("secret_redacted", {
    duration: 3.4,
    frontTop: 1230,
    defaults: {
      file: "FILE 0419 · DECLASSIFIED", tag: "EYES ONLY", word: "THE", hidden: "REDACTED", rest: "NOBODY USES",
      sub: "UNREDACTED", answer: "It's your", accent: "first frame.",
    },
    grade: () => `<div class="full" style="background:rgba(10,9,8,.36)"></div>
<div class="full" style="background:radial-gradient(900px 1300px at 50% 52%,transparent 45%,rgba(6,5,4,.66) 100%)"></div>
<div class="full" style="background:linear-gradient(180deg,rgba(6,5,4,.62) 0%,rgba(6,5,4,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:64px;right:140px;top:250px;font-size:22px;color:rgba(240,226,190,.9);display:flex;justify-content:space-between;gap:24px;white-space:nowrap">
  <span id="k1">${H.esc(V.file)}</span><span id="k2" style="color:${GOLD}">${H.esc(V.tag)}</span></div>
<div id="krule" class="abs" style="left:64px;right:140px;top:288px;height:2px;background:linear-gradient(90deg,${GOLD},rgba(231,198,106,0));transform-origin:left"></div>
<div class="abs" style="left:64px;top:296px;width:952px;filter:drop-shadow(0 12px 28px rgba(0,0,0,.45))">
  <div style="display:flex;align-items:center;gap:28px;width:880px">
    <span id="thew" style="display:inline-block;flex:none;transform-origin:0 50%"><span id="the" class="cond" style="display:inline-block;font-size:136px;color:#F5EFE2;white-space:nowrap">${H.esc(V.word)}</span></span>
    <span id="bar" style="flex:1;min-width:160px;height:100px;margin-top:4px;background:#0B0A09;transform:rotate(-1.2deg);
      box-shadow:inset 0 0 0 3px rgba(231,198,106,.75),0 14px 30px rgba(0,0,0,.5);display:grid;place-items:center">
      <span id="red" class="mono" style="font-size:22px;color:${GOLD};letter-spacing:.4em;white-space:nowrap">${H.esc(V.hidden)}</span></span></div>
  <div id="noboww" style="display:inline-block;transform-origin:0 50%"><div id="nobody" class="cond sc" style="font-size:150px;margin-top:6px;color:#F5EFE2;white-space:nowrap">${H.esc(V.rest)}</div></div></div>`,
    front: (V, H) => `
<div id="band" class="abs" style="left:0;top:1170px;width:1080px;height:400px;background:linear-gradient(180deg,rgba(8,7,6,0) 0%,rgba(8,7,6,.55) 26%,rgba(8,7,6,.6) 66%,rgba(8,7,6,0) 100%)"></div>
<div class="abs" style="left:64px;top:1230px;width:872px">
  <div id="unr" class="mono" style="font-size:20px;color:rgba(240,226,190,.85);white-space:nowrap">${H.esc(V.sub)} <span style="color:${GOLD}">→</span></div>
  <div id="answ" style="margin-top:14px;transform-origin:0 50%;display:inline-block"><div id="ans" style="position:relative;display:inline-block">
    <div class="shadowtext sw" style="font-weight:700;font-size:74px;line-height:1.05;letter-spacing:-.035em;white-space:nowrap">${H.esc(V.answer)}
      <em id="ff" data-keep class="serif" style="display:inline-block;font-weight:700;font-size:88px;
      background:linear-gradient(180deg,#FFF1C2,${GOLD} 55%,#B8922F);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 10px rgba(0,0,0,.5))">${H.esc(V.accent)}</em></div>
    <i id="cover" style="position:absolute;left:-12px;right:-16px;top:4px;bottom:-4px;background:#0B0A09;box-shadow:inset 0 0 0 3px rgba(231,198,106,.7);transform-origin:right"></i></div></div>
  <div id="grule" style="margin-top:18px;height:2px;background:linear-gradient(90deg,${GOLD},rgba(231,198,106,0));transform-origin:left"></div></div>`,
    anim(tl) {
      fit("#kick", 876, "0 50%"); fit("#thew", 560, "0 50%"); fit("#noboww", 880, "0 50%"); fit("#answ", 860, "0 50%");
      tl.fromTo("#k1", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#k2", { scale: 2.2, opacity: 0, rotation: -8, duration: .35, ease: "back.out(3)" }, .3)
        .from("#krule", { scaleX: 0, duration: .5, ease: "power3.out" }, .1)
        .from("#the", { scale: 2.6, opacity: 0, rotation: -8, duration: .4, ease: "back.out(2.2)" }, .05)
        .from("#nobody .ci", { yPercent: -130, rotation: (i) => i % 2 ? 11 : -11, opacity: 0, duration: .45, ease: "back.out(2.8)", stagger: .035 }, .2)
        .from("#bar", { y: -30, scale: 1.4, rotation: -9, opacity: 0, duration: .26, ease: "power4.in" }, .5)
        .fromTo("#behind", { y: 0 }, { y: 14, duration: .05, yoyo: true, repeat: 3, ease: "none", immediateRender: false }, .78)
        .fromTo("#red", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .4, ease: "steps(8)" }, .95)
        .fromTo("#band", { opacity: 0 }, { opacity: 1, duration: .4 }, .5)
        .fromTo("#unr", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .4, ease: "steps(14)" }, .6)
        .from("#ans", { y: 90, rotation: 3, opacity: 0, duration: .5, ease: "back.out(2.2)" }, .7)
        .from("#ans .wi", { yPercent: 120, duration: .45, ease: "back.out(2.4)", stagger: .07 }, .75)
        .from("#ff", { scale: .4, rotation: -12, duration: .7, ease: "elastic.out(1,.45)", transformOrigin: "20% 70%" }, 1.05)
        .to("#cover", { scaleX: 0, duration: .45, ease: "power3.inOut" }, 1.05)
        .from("#grule", { scaleX: 0, duration: .5, ease: "power3.out" }, 1.25);
    },
  });
})();
