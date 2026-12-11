/* do_dont_cards: a solid DO and an outlined DON'T slam in behind the head and DON'T gets struck through; under the face two
   taped index cards fly up, their handwritten rules write on and the don'ts get crossed out. Original work. */
(function () {
  const ICON = {
    do: '<svg width="44" height="44" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#4EE2C8"/><path d="M13 25l7 7 15-16" fill="none" stroke="#0E2A26" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    dont: '<svg width="44" height="44" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="none" stroke="#1D2430" stroke-width="4"/><path d="M16 16l16 16M32 16L16 32" stroke="#1D2430" stroke-width="5" stroke-linecap="round"/></svg>',
  };
  const card = (H, x, kind, title, lines, rot, tapeRot) => {
    const rows = lines.map((t) => `<div style="display:flex;align-items:center;height:58px;position:relative"><span class="hand" style="display:inline-block;font-weight:700;font-size:44px;color:#1D2430;white-space:nowrap;position:relative;padding-right:8px">${H.esc(t)}`
      + (kind === "dont" ? '<i class="x" style="position:absolute;left:-4px;right:-4px;top:52%;height:4px;background:rgba(29,36,48,.7);border-radius:2px;transform-origin:left"></i>' : "")
      + "</span></div>").join("");
    return `<div id="${kind}card" class="abs" style="left:${x}px;top:1212px;width:420px;height:262px;transform:rotate(${rot}deg);filter:drop-shadow(0 22px 26px rgba(10,14,12,.5))">
  <div style="position:absolute;inset:0;border-radius:6px;background:
     linear-gradient(180deg,transparent 80px,rgba(220,80,90,.6) 80px 83px,transparent 83px),
     repeating-linear-gradient(180deg,transparent 0 138px,rgba(80,120,190,.3) 138px 140px,transparent 140px 145px) 0 0/100% 58px,#FBFAF5"></div>
  <div style="position:absolute;left:28px;top:18px;display:flex;align-items:center;gap:14px">${ICON[kind]}<span class="cond ctitle" style="display:inline-block;font-size:60px;color:#1D2430;white-space:nowrap">${H.esc(title)}</span></div>
  <div class="rows" style="position:absolute;left:32px;top:92px;transform-origin:0 0">${rows}</div>
  <div class="tape" style="position:absolute;left:135px;top:-22px;width:150px;height:44px;background:rgba(78,226,200,.6);transform:rotate(${tapeRot}deg);box-shadow:0 2px 5px rgba(0,0,0,.12)"></div></div>`;
  };

  StageWeb.define("do_dont_cards", {
    duration: 3.4,
    frontTop: 1212,
    defaults: { kicker: "CAPTION RULES", tag: "SAVE FOR LATER", do: "DO", dont: "DON'T", do1: "Two lines, max", do2: "Big + high contrast", dont1: "Cover the face", dont2: "Use five fonts" },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(12,24,22,.62) 0%,rgba(12,24,22,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;font-size:24px;color:rgba(255,250,240,.9);text-align:center">${H.esc(V.kicker)} <span style="opacity:.45">/</span> ${H.esc(V.tag)}</div>
<div class="abs" style="left:0;width:1080px;top:286px;display:flex;justify-content:center">
 <div id="dorow" style="display:flex;align-items:flex-start;gap:44px;transform-origin:50% 0">
  <div id="do" class="cond" style="font-size:270px;white-space:nowrap;background:linear-gradient(180deg,#B5FFF0,#4EE2C8);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 12px 30px rgba(0,50,40,.45))">${H.esc(V.do)}</div>
  <div id="dont" style="position:relative">
    <div class="cond sc" style="font-size:270px;white-space:nowrap;color:rgba(255,255,255,.1);-webkit-text-stroke:5px #fff;filter:drop-shadow(0 8px 22px rgba(0,0,0,.4))">${H.esc(V.dont)}</div>
    <svg style="position:absolute;left:-14px;top:84px;width:calc(100% + 28px)" height="90" viewBox="0 0 560 90" preserveAspectRatio="none"><path id="dstrike" d="M6 64 C140 40 300 30 552 18" pathLength="1" fill="none" stroke="#4EE2C8" stroke-width="16" stroke-linecap="round" stroke-dasharray="1 1"/></svg></div></div></div>`,
    front: (V, H) => card(H, 60, "do", V.do, [V.do1, V.do2], -2.4, 4) + card(H, 520, "dont", V.dont, [V.dont1, V.dont2], 2.2, -3),
    anim(tl) {
      // keep the big words inside x 60-940 and each card's lines inside its card, whatever their length
      const row = document.getElementById("dorow").offsetWidth;
      if (row > 880) gsap.set("#dorow", { scale: 880 / row });
      document.querySelectorAll("#front .rows").forEach((r) => { const w = r.scrollWidth; if (w > 370) gsap.set(r, { scale: 370 / w }); });
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#do", { scale: 2.6, rotation: -10, opacity: 0, duration: .5, ease: "back.out(1.9)" }, 0)
        .from("#dont .ci", { yPercent: -130, rotation: (i) => (i % 2 ? 12 : -12), opacity: 0, duration: .5, ease: "back.out(2.6)", stagger: .06 }, .18)
        .fromTo("#behind", { y: 0 }, { y: 10, duration: .05, yoyo: true, repeat: 3, ease: "none", immediateRender: false }, .32)
        .fromTo("#dstrike", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .3, ease: "power3.in" }, .62)
        .from("#docard", { y: 900, rotation: -24, duration: .75, ease: "back.out(1.6)" }, .55)
        .from("#dontcard", { y: 900, rotation: 24, duration: .75, ease: "back.out(1.6)" }, .7)
        .from(".ctitle", { scale: 0, rotation: -12, duration: .45, ease: "back.out(3.2)", stagger: .15 }, .95)
        .from(".tape", { scale: 2.2, opacity: 0, rotation: "+=24", duration: .3, ease: "back.out(3)", stagger: .15 }, 1.0)
        .fromTo(".hand", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .35, ease: "power1.inOut", stagger: .13 }, 1.08)
        .from(".x", { scaleX: 0, duration: .22, ease: "power2.inOut", stagger: .15 }, 1.62);
    },
  });
})();
