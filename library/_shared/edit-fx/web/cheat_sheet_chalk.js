/* cheat_sheet_chalk: a chalky CHEAT SHEET slams in letter by letter behind the head and gets a pink chalk underline;
   under the face a wood-framed chalkboard flies up, its grid lines draw on, six values and their labels are chalked in
   one by one, and one value gets a pink chalk circle. Original work. */
(function () {
  const PINK = "#FF9EC7";
  const fit = (s, base, n, lo = 0) => Math.max(lo, Math.round(base * Math.min(1, n / Math.max(1, [...String(s)].length))));
  const chalk = (id, a, b) => `<svg width="0" height="0" style="position:absolute"><filter id="${id}" x="-5%" y="-5%" width="110%" height="110%">
<feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="4" result="t"/>
<feColorMatrix in="t" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${a} ${b}" result="m"/>
<feComposite in="SourceGraphic" in2="m" operator="in" result="c"/>
<feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="2" result="w"/>
<feDisplacementMap in="c" in2="w" scale="3"/></filter></svg>`;
  const cell = (H, val, label, circled) => {
    const ring = circled ? `<svg style="position:absolute;left:50%;top:2px;transform:translateX(-50%);overflow:visible" width="240" height="100" viewBox="0 0 250 104">
<path id="ring" d="M30 20 C80 0 200 2 232 30 C254 62 210 98 120 98 C40 98 4 74 10 48 C14 30 40 16 90 10" fill="none" stroke="${PINK}" stroke-width="5" stroke-linecap="round" stroke-dasharray="700" style="filter:url(#chalkf)"/></svg>` : "";
    return `<div style="position:relative;text-align:center;padding-top:16px;min-width:0">${ring}
<div class="val" style="display:inline-block;font-family:Caveat;font-weight:700;font-size:${fit(val, 68, 7)}px;line-height:1;white-space:nowrap;color:${circled ? "#FFC4DC" : "#F3F1E8"};filter:url(#chalkf)">${H.esc(val)}</div>
<div class="clbl mono" style="font-size:19px;letter-spacing:.12em;margin-top:6px;white-space:nowrap;color:rgba(243,241,232,.72);filter:url(#chalkf)">${H.esc(label)}</div></div>`;
  };

  StageWeb.define("cheat_sheet_chalk", {
    duration: 3.4,
    frontTop: 1210,
    defaults: {
      topic: "LIGHTING", save: "SAVE THIS", count: "6 NUMBERS", word1: "CHEAT", word2: "SHEET",
      value1: "45°", label1: "KEY LIGHT ANGLE", value2: "1 : 2", label2: "KEY : FILL", value3: "5600K", label3: "DAYLIGHT",
      value4: "f/2.8", label4: "APERTURE", value5: "1/50", label5: "SHUTTER @ 25FPS", value6: "ISO 400", label6: "OR LOWER", circle: "3",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(14,22,18,.62) 0%,rgba(14,22,18,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => chalk("chalkh", -1.1, 1.5) + `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;font-size:24px;color:rgba(245,250,240,.9);text-align:center;white-space:nowrap">${H.esc(V.topic)} <span style="opacity:.45">·</span> ${H.esc(V.save)} <span style="opacity:.45">·</span> ${H.esc(V.count)}</div>
<div id="title" class="abs cond" style="left:0;width:1080px;top:292px;text-align:center;font-size:${fit(V.word1 + " " + V.word2, 178, 11)}px;white-space:nowrap;filter:url(#chalkh) drop-shadow(0 10px 24px rgba(0,0,0,.4))">
  <span class="sc" style="color:#FAF8F0">${H.esc(V.word1)}</span> <span class="sc" style="color:${PINK}">${H.esc(V.word2)}</span></div>
<svg class="abs" style="left:0;top:452px;overflow:visible" width="1080" height="90" viewBox="0 0 1080 90">
  <path id="uline" d="M120 40 C300 22 560 30 960 18 M200 62 C420 48 700 52 900 44" fill="none" stroke="${PINK}" stroke-width="12" stroke-linecap="round" stroke-dasharray="1100" style="filter:url(#chalkh)"/></svg>`,
    front: (V, H) => {
      const ci = parseInt(V.circle, 10);
      let cells = "";
      for (let i = 1; i <= 6; i++) cells += cell(H, V["value" + i], V["label" + i], i === ci);
      return chalk("chalkf", -1.6, 1.25) + `
<div id="board" class="abs" style="left:60px;top:1210px;width:880px;height:282px;border-radius:18px;padding:12px;background:linear-gradient(160deg,#9A7650,#6E5034);
  box-shadow:0 30px 50px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,230,190,.35)">
  <div id="slate" style="position:relative;width:100%;height:100%;border-radius:8px;background:radial-gradient(500px 200px at 30% 30%,rgba(255,255,255,.07),transparent 70%),radial-gradient(400px 160px at 80% 80%,rgba(255,255,255,.05),transparent 70%),linear-gradient(160deg,#2C3B34,#1B2621);
    display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:1fr 1fr;padding:4px 10px;box-shadow:inset 0 0 40px rgba(0,0,0,.5)">
    <i class="gl gh" style="position:absolute;left:18px;right:18px;top:50%;height:3px;background:rgba(240,238,228,.34);filter:url(#chalkf);transform-origin:left"></i>
    <i class="gl gv" style="position:absolute;top:14px;bottom:14px;left:33.33%;width:3px;background:rgba(240,238,228,.34);filter:url(#chalkf);transform-origin:top"></i>
    <i class="gl gv" style="position:absolute;top:14px;bottom:14px;left:66.66%;width:3px;background:rgba(240,238,228,.34);filter:url(#chalkf);transform-origin:top"></i>
    ${cells}
  </div></div>`;
    },
    anim(tl) {
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#title .ci", { yPercent: -140, rotation: (i) => (i % 2 ? 12 : -12), scale: 1.5, opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .045 }, 0)
        .fromTo("#uline", { strokeDashoffset: 1100 }, { strokeDashoffset: 0, duration: .5, ease: "power2.inOut" }, .55)
        .fromTo("#behind", { y: 0 }, { y: 9, duration: .05, yoyo: true, repeat: 3, ease: "none", immediateRender: false }, .5)
        .from("#board", { y: 860, rotation: -8, duration: .7, ease: "back.out(1.6)" }, .45)
        .from(".gh", { scaleX: 0, duration: .4, ease: "power3.out" }, .95)
        .from(".gv", { scaleY: 0, duration: .35, ease: "power3.out", stagger: .08 }, 1.0)
        .fromTo(".val", { clipPath: "inset(-10% 100% -10% 0)" }, { clipPath: "inset(-10% 0% -10% 0)", duration: .22, ease: "power1.inOut", stagger: .1 }, 1.05)
        .from(".val", { scale: 1.5, rotation: -8, duration: .4, ease: "back.out(3)", stagger: .1 }, 1.05)
        .fromTo(".clbl", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .25, ease: "steps(12)", stagger: .1 }, 1.15);
      if (document.getElementById("ring")) tl.fromTo("#ring", { strokeDashoffset: 700 }, { strokeDashoffset: 0, duration: .5, ease: "power2.inOut" }, 1.75);
    },
  });
})();
