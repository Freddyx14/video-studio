/* unpopular_acid: the room drains to grey so the person pops; UNPOPULAR (solid) and OPINION (outlined) slam in acid lime
   behind the head with a jolt; under the face the statement rises, its last word springs in lime over a hand-drawn
   scribble, and a mono sign-off types on. Original work. */
(function () {
  const LIME = "#C8FF2E";
  const fitFont = (el, max) => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w).toFixed(1) + "px";
  };
  const fitBox = (el, max, origin) => { if (el && el.offsetWidth > max) gsap.set(el, { scale: max / el.offsetWidth, transformOrigin: origin || "50% 0%" }); };
  const BIG = "font-family:Archivo;font-stretch:100%;font-variation-settings:'wdth' 100;font-weight:800;font-size:86px;line-height:1.02;letter-spacing:-.04em;white-space:nowrap";

  StageWeb.define("unpopular_acid", {
    duration: 3.4,
    frontTop: 1220,
    defaults: {
      kicker: "OPINION", number: "Nº 07", tag: "HEAR ME OUT", word1: "UNPOPULAR", word2: "OPINION",
      line: "Consistency is", accent: "overrated.", signoff: "AND I'LL DIE ON THIS HILL",
    },
    grade: () => `<div id="desat" class="full" style="backdrop-filter:grayscale(.88) contrast(1.08) brightness(.8);-webkit-backdrop-filter:grayscale(.88) contrast(1.08) brightness(.8)"></div>
<div class="full" style="background:linear-gradient(180deg,rgba(10,12,8,.55) 0%,rgba(10,12,8,.18) 28%,rgba(0,0,0,0) 40%)"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;font-size:24px;color:rgba(255,255,255,.9);display:flex;justify-content:center;gap:16px;align-items:center;white-space:nowrap">
  <i style="flex:none;width:14px;height:14px;background:${LIME}"></i><span id="kt">${H.esc(V.kicker)} ${H.esc(V.number)} <span style="opacity:.45">/</span> ${H.esc(V.tag)}</span></div>
<div id="w1" class="abs cond" style="left:0;width:1080px;top:290px;display:flex;justify-content:center;font-size:196px;color:${LIME};filter:drop-shadow(0 10px 30px rgba(40,60,0,.45))">
  <span id="w1f" style="display:inline-block;white-space:nowrap">${H.letters(V.word1)}</span></div>
<div id="w2" class="abs cond" style="left:0;width:1080px;top:452px;display:flex;justify-content:center;font-size:196px;color:rgba(200,255,46,.07);-webkit-text-stroke:4px ${LIME};
  filter:drop-shadow(0 10px 24px rgba(0,0,0,.4))"><span id="w2f" style="display:inline-block;white-space:nowrap">${H.letters(V.word2)}</span></div>`,
    front: (V, H) => `
<div id="band" class="abs" style="left:0;top:1170px;width:1080px;height:420px;background:linear-gradient(180deg,rgba(8,9,6,0) 0%,rgba(8,9,6,.5) 24%,rgba(8,9,6,.55) 64%,rgba(8,9,6,0) 100%)"></div>
<div class="abs" style="left:64px;top:1220px;width:872px">
  <div id="st1" class="shadowtext sw" style="${BIG}">${H.esc(V.line)}</div>
  <div style="position:relative;display:inline-block;margin-top:4px">
    <span id="over" class="shadowtext" style="display:inline-block;${BIG};color:${LIME}">${H.esc(V.accent)}</span>
    <svg id="scrib" style="position:absolute;left:-12px;top:86px;overflow:visible" width="470" height="46" viewBox="0 0 460 46" preserveAspectRatio="none">
      <path class="draw" d="M6 30 C90 12 180 10 270 18 S410 30 452 12" fill="none" stroke="${LIME}" stroke-width="7" stroke-linecap="round" style="stroke-dasharray:520 600"/>
      <path class="draw" d="M40 40 C150 26 300 24 420 34" fill="none" stroke="${LIME}" stroke-width="6" stroke-linecap="round" style="stroke-dasharray:520 600"/></svg></div>
  <div id="hill" class="mono shadowtext" style="margin-top:44px;font-size:22px;color:rgba(255,255,255,.9);white-space:nowrap">— ${H.esc(V.signoff)}</div></div>`,
    anim(tl) {
      fitBox(document.getElementById("w1f"), 1000);
      fitBox(document.getElementById("w2f"), 1000);
      fitFont(document.getElementById("kt"), 800);
      fitFont(document.getElementById("st1"), 872);
      const over = document.getElementById("over");
      fitFont(over, 872);
      fitFont(document.getElementById("hill"), 872);
      // the scribble follows the accent word's width
      document.getElementById("scrib").setAttribute("width", String(Math.round(over.offsetWidth + 24)));
      tl.fromTo("#desat", { opacity: 0 }, { opacity: 1, duration: .3, ease: "power2.in" }, 0)
        .fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, .05)
        .from("#w1 .ch", { yPercent: (i) => i % 2 ? -140 : 140, rotation: (i) => i % 2 ? 12 : -12, scale: 1.4, opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .04 }, .08)
        .from("#w2 .ch", { yPercent: -150, rotation: (i) => [-14, 10, -8, 12, -10, 8, -12][i % 7], opacity: 0, duration: .55, ease: "back.out(2.6)", stagger: .05 }, .36)
        .fromTo("#behind", { x: 0 }, { x: 14, duration: .04, yoyo: true, repeat: 5, ease: "none", immediateRender: false }, .78)
        .fromTo("#band", { opacity: 0 }, { opacity: 1, duration: .4 }, .45)
        .from("#st1 .wi", { yPercent: 150, rotation: 6, duration: .5, ease: "back.out(2.4)", stagger: .08 }, .55)
        .from("#over", { scale: 0, rotation: -12, opacity: 0, duration: .75, ease: "elastic.out(1,.45)", transformOrigin: "20% 70%" }, .8)
        .fromTo("#scrib .draw", { strokeDashoffset: 540, opacity: 0 }, { opacity: 1, duration: .01 }, 1.15)
        .fromTo("#scrib .draw", { strokeDashoffset: 540 }, { strokeDashoffset: 0, duration: .35, ease: "power3.inOut", stagger: .12 }, 1.15)
        .fromTo("#hill", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(20)" }, 1.3);
    },
  });
})();
