/* milestone_chrome: a ray burst spins open behind the head and a chrome 100K counts up inside it, pops and catches a
   glint; under the face a brushed-steel plaque bounces down, its rivets pop, the full number counts up, a gold track
   fills past its tick marks and "of you." springs in. Original work. */
(function () {
  const GOLD = "#E2B65A";
  const CLIP = "-webkit-background-clip:text;background-clip:text;color:transparent;";
  /* shrink an element's text (and every font size inside it) until its content is at most max px wide */
  const fit = (el, max) => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width; if (w <= max) return;
    const k = max / w, ns = [el, ...el.querySelectorAll("*")], fs = ns.map((n) => parseFloat(getComputedStyle(n).fontSize));
    ns.forEach((n, i) => { n.style.fontSize = fs[i] * k + "px"; });
  };
  /* a number written as "100", "100,000" or "4.5" counts up from 0 in the same format; anything else just shows */
  const counter = (str) => {
    const s = String(str).trim();
    if (!/^\d[\d,]*(\.\d+)?$/.test(s)) return null;
    const dec = (s.split(".")[1] || "").length, commas = s.includes(","), to = parseFloat(s.replace(/,/g, ""));
    return (p) => { const v = to * p; return commas ? v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec); };
  };
  const TICKS = [0, 33.3, 66.6, 100];
  StageWeb.define("milestone_chrome", {
    duration: 3.4,
    frontTop: 1216,
    defaults: {
      kicker: "FOLLOWERS", sub: "14 MONTHS IN", number: "100", unit: "K", since: "EST. OCT 2025", full: "100,000", accent: "of you.",
      tick1: "1K", tick2: "10K", tick3: "50K", tick4: "100K",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(16,18,26,.62) 0%,rgba(16,18,26,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(760px 520px at 540px 420px,rgba(255,240,210,.16),transparent 70%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<div id="rays" class="full" style="background:repeating-conic-gradient(from 0deg at 540px 430px,rgba(255,246,225,.14) 0 2.2deg,transparent 2.2deg 9deg);
  -webkit-mask:radial-gradient(600px 600px at 540px 430px,#000 20%,transparent 75%)"></div>
<div id="kick" class="abs mono" style="left:0;width:1080px;text-align:center;top:250px;font-size:24px;color:rgba(255,255,255,.92);white-space:nowrap">${H.esc(V.kicker)} <span style="color:${GOLD}">·</span> ${H.esc(V.sub)}</div>
<div id="numwrap" class="abs" style="left:0;width:1080px;top:284px;text-align:center">
  <div id="num" class="cond" style="display:inline-block;position:relative;font-size:330px;letter-spacing:-.035em;white-space:nowrap;
    background:linear-gradient(180deg,#FFFFFF 0%,#EEF1F6 26%,#9AA3B2 47%,#5D6574 50%,#F4F6FA 53%,#C9CFD9 72%,#7C8494 100%);${CLIP}
    filter:drop-shadow(0 2px 0 rgba(255,255,255,.5)) drop-shadow(0 18px 36px rgba(0,0,0,.45))"><span id="cnt">${H.esc(V.number)}</span>${H.esc(V.unit)}</div>
  <div id="glint" class="cond" style="position:absolute;left:0;top:0;width:1080px;text-align:center;font-size:330px;letter-spacing:-.035em;white-space:nowrap;
    background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.95) 50%,transparent 60%) no-repeat;background-size:300% 100%;background-position:120% 0;${CLIP}">${H.esc(V.number)}${H.esc(V.unit)}</div></div>`,
    front: (V, H) => `
<div id="plaque" class="abs" style="left:60px;top:1216px;width:880px;height:200px;border-radius:20px;color:#262B34;
  background:repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 1px,rgba(0,0,0,.03) 1px 3px),linear-gradient(180deg,#F1F3F6 0%,#C3C9D2 48%,#DDE1E7 100%);
  box-shadow:inset 0 2px 0 rgba(255,255,255,.95),inset 0 -3px 0 rgba(0,0,0,.18),0 28px 50px rgba(0,0,0,.45)">
  ${["left:18px;top:18px", "right:18px;top:18px", "left:18px;bottom:18px", "right:18px;bottom:18px"].map((p) => `<i class="rivet" style="position:absolute;${p};width:14px;height:14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#8A92A0);box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)"></i>`).join("")}
  <div id="prow" style="position:absolute;left:50px;top:24px;right:50px;display:flex;align-items:flex-end;justify-content:space-between;gap:24px">
    <div style="min-width:0"><div id="est" class="mono" style="font-size:17px;color:rgba(38,43,52,.55);white-space:nowrap">${H.esc(V.since)}</div>
      <div id="big" class="cond" style="font-size:94px;margin-top:8px;color:#2A303A;white-space:nowrap;text-shadow:0 2px 0 rgba(255,255,255,.85),0 -1px 0 rgba(0,0,0,.35)">${H.esc(V.full)}</div></div>
    <div id="ofyou" class="serif" style="flex:none;font-weight:600;font-size:60px;color:#A87A22;white-space:nowrap;text-shadow:0 2px 0 rgba(255,255,255,.7);margin-bottom:6px">${H.esc(V.accent)}</div></div>
  <div style="position:absolute;left:50px;right:50px;bottom:30px;height:10px;border-radius:5px;background:rgba(0,0,0,.18);box-shadow:inset 0 1px 2px rgba(0,0,0,.3)">
    <div id="fill" style="position:absolute;inset:0;border-radius:5px;background:linear-gradient(90deg,#B98A2E,#F6D98E 60%,${GOLD});transform-origin:left"></div>
    ${TICKS.map((x) => `<i class="tk" style="position:absolute;left:${x}%;top:-5px;width:20px;height:20px;margin-left:-10px;border-radius:50%;background:#F6D98E;box-shadow:0 0 0 3px #DDE1E7,0 1px 3px rgba(0,0,0,.4)"></i>`).join("")}</div>
  ${TICKS.map((x, i) => `<span class="mono tkl" style="position:absolute;bottom:50px;left:calc(50px + ${x} * 7.8px);transform:translateX(-${x}%);font-size:15px;color:rgba(38,43,52,.6);white-space:nowrap">${H.esc(V["tick" + (i + 1)])}</span>`).join("")}
</div>`,
    anim(tl, V) {
      fit(document.getElementById("kick"), 880);
      const num = document.getElementById("num"), glint = document.getElementById("glint");
      const w = num.getBoundingClientRect().width;
      if (w > 880) { const k = 880 / w; [num, glint].forEach((el) => { el.style.fontSize = 330 * k + "px"; }); }
      const big = document.getElementById("big"), ofyou = document.getElementById("ofyou");
      fit(big, 780 - 24 - ofyou.getBoundingClientRect().width);
      const cntF = counter(V.number), bigF = counter(V.full), c = { n: 0, b: 0 };
      const cnt = document.getElementById("cnt");
      tl.fromTo("#rays", { rotation: -30, opacity: 0, scale: .4, transformOrigin: "540px 430px" }, { rotation: 0, opacity: 1, scale: 1, duration: .9, ease: "expo.out" }, 0)
        .to("#rays", { rotation: 5, duration: 1.5, ease: "none" }, .9)
        .fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, .05)
        .from("#num", { scale: .2, y: 80, opacity: 0, duration: .75, ease: "back.out(2.2)", transformOrigin: "50% 70%" }, 0)
        .fromTo("#num", { scale: 1 }, { scale: 1.08, duration: .12, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, .95)
        .fromTo("#glint", { backgroundPosition: "120% 0", opacity: 1 }, { backgroundPosition: "-20% 0", duration: .6, ease: "power2.inOut" }, .98)
        .from("#plaque", { y: -260, opacity: 0, rotation: -4, duration: .7, ease: "bounce.out" }, .5)
        .from(".rivet", { scale: 0, duration: .3, ease: "back.out(4)", stagger: .06 }, 1.0)
        .fromTo("#est", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, .9)
        .from("#big", { yPercent: 60, opacity: 0, duration: .35, ease: "back.out(2.5)" }, .9)
        .from("#fill", { scaleX: 0, duration: .8, ease: "power2.inOut" }, 1.0)
        .from(".tk", { scale: 0, duration: .3, ease: "back.out(5)", stagger: .2 }, 1.0)
        .from(".tkl", { y: 16, opacity: 0, duration: .3, ease: "back.out(3)", stagger: .2 }, 1.05)
        .from("#ofyou", { scale: 0, rotation: -14, opacity: 0, duration: .7, ease: "elastic.out(1,.45)", transformOrigin: "0% 70%" }, 1.3);
      if (cntF) tl.fromTo(c, { n: 0 }, { n: 1, duration: .95, ease: "power3.out", onUpdate: () => { cnt.textContent = cntF(c.n); } }, 0);
      if (bigF) tl.fromTo(c, { b: 0 }, { b: 1, duration: .8, ease: "power2.out", onUpdate: () => { big.textContent = bigF(c.b); } }, .9);
    },
  });
})();
