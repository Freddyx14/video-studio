/* steps_numeral: a giant tangerine 3 drops in behind the shoulder while HOOK THAT HOLDS slams in letter by letter beside
   it; under the face three glass step rows swing in from alternate sides, their number chips spin in and a spine draws
   down them. Original work. */
(function () {
  const TAN = "#FF9A3D";
  /* shrink an element's text (and every font size inside it) until its content is at most max px wide */
  const fit = (el, max) => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width; if (w <= max) return;
    const k = max / w, ns = [el, ...el.querySelectorAll("*")], fs = ns.map((n) => parseFloat(getComputedStyle(n).fontSize));
    ns.forEach((n, i) => { n.style.fontSize = fs[i] * k + "px"; });
  };
  const ROWS = [["#FFD9A8", -1.2, 0], ["#FFBA78", .8, 28], [TAN, -.6, 8]];
  StageWeb.define("steps_numeral", {
    duration: 3.4,
    frontTop: 1212,
    defaults: {
      number: "3", kicker: "STEPS TO A", title1: "HOOK THAT", title2: "HOLDS",
      step1: "Say the result first", time1: "0–1S", step2: "Show it, then explain", time2: "1–3S", step3: "Cut every breath", time3: "ALL",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(34,20,10,.62) 0%,rgba(34,20,10,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="three" class="abs cond" style="left:716px;top:240px;font-size:470px;line-height:.8;white-space:nowrap;
  background:linear-gradient(180deg,#FFE2BF 0%,${TAN} 60%,rgba(255,120,40,.75) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 16px 40px rgba(60,30,0,.4))">${H.esc(V.number)}</div>
<div class="abs" style="left:64px;top:250px;width:640px">
  <div id="kick" class="mono" style="font-size:24px;color:rgba(255,248,238,.92);white-space:nowrap">${H.esc(V.kicker)}</div>
  <div id="ttl" class="cond" style="font-size:150px;color:#FFF8EE;margin-top:18px;filter:drop-shadow(0 10px 26px rgba(0,0,0,.35))">
    <div class="sc" style="white-space:nowrap">${H.esc(V.title1)}</div><div class="sc" style="white-space:nowrap">${H.esc(V.title2)}</div></div>
  <i id="hul" style="display:block;width:330px;height:12px;margin-top:10px;border-radius:6px;background:${TAN};transform-origin:left"></i></div>`,
    front: (V, H) => `
<div class="abs" style="left:60px;top:1212px;width:880px">
  <i id="spine" style="position:absolute;left:61px;top:40px;width:6px;height:196px;border-radius:3px;background:linear-gradient(180deg,#FFD9A8,${TAN});transform-origin:top"></i>
${ROWS.map(([c, r, x], i) => `  <div class="row glass" style="position:relative;display:flex;align-items:center;gap:24px;height:78px;border-radius:28px;padding:0 28px 0 24px;margin-top:${i ? 12 : 0}px;color:#1B1622;transform:rotate(${r}deg) translateX(${x}px);width:${830 - x}px">
    <div class="chip" style="flex:none;width:58px;height:58px;border-radius:17px;background:${c};display:grid;place-items:center;font-family:Archivo;font-variation-settings:'wdth' 80;font-weight:800;font-size:32px;color:#1B1622">${i + 1}</div>
    <div class="sw st" style="flex:1 1 auto;min-width:0;font-weight:700;font-size:38px;letter-spacing:-.02em;white-space:nowrap">${H.esc(V["step" + (i + 1)])}</div><div class="mono tm" style="flex:none;margin-left:auto;font-size:17px;color:rgba(27,22,34,.5);white-space:nowrap">${H.esc(V["time" + (i + 1)])}</div></div>
`).join("")}</div>`,
    anim(tl) {
      fit(document.getElementById("three"), 250);
      fit(document.getElementById("kick"), 640);
      document.querySelectorAll("#ttl .sc").forEach((el) => fit(el, 640));
      document.querySelectorAll(".row .st").forEach((el) => fit(el, el.clientWidth));
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#three", { yPercent: -60, scale: 1.8, rotation: 18, opacity: 0, duration: .7, ease: "back.out(2.2)", transformOrigin: "50% 60%" }, .05)
        .from("#behind .sc .ci", { yPercent: -130, rotation: (i) => (i % 2 ? 12 : -12), opacity: 0, duration: .48, ease: "back.out(2.8)", stagger: .035 }, .12)
        .from("#hul", { scaleX: 0, duration: .45, ease: "back.out(2)" }, .62)
        .from(".row", { x: (i) => (i % 2 ? 1000 : -1000), rotation: (i) => (i % 2 ? 10 : -10), duration: .6, ease: "back.out(1.7)", stagger: .14 }, .5)
        .from(".chip", { scale: 0, rotation: -90, duration: .45, ease: "back.out(3.5)", stagger: .14 }, .82)
        .from(".row .wi", { yPercent: 120, duration: .4, ease: "back.out(2.4)", stagger: .03 }, .85)
        .fromTo(".tm", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .3, ease: "steps(10)", stagger: .14 }, 1.05)
        .from("#spine", { scaleY: 0, duration: .6, ease: "power2.inOut" }, 1.1);
    },
  });
})();
