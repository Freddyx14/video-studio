/* gauge_dial: a neon-red speedometer arcs over the head under a slammed-in headline, its ticks pop on, and the needle
   swings past the mark and settles on 87 as the arc lights up; under the face a glowing 87% counts up beside what it
   means, with a typed note below. Original work. */
(function () {
  const RED = "#FF2E4D", GX = 540, GY = 850, GR = 400;
  const fit = (s, base, n, lo = 0) => Math.max(lo, Math.round(base * Math.min(1, n / Math.max(1, [...String(s)].length))));
  const gpt = (t, r) => { const a = Math.PI - t * Math.PI; return [GX + r * Math.cos(a), GY - r * Math.sin(a)]; };
  const f1 = (v) => v.toFixed(1);
  const numOr = (s, d) => { const v = parseFloat(String(s)); return Number.isFinite(v) ? v : d; };
  const gauge = (max) => {
    let ticks = "";
    for (let i = 0; i <= 50; i++) {
      const t = i / 50, major = i % 5 === 0;
      const [x1, y1] = gpt(t, 366), [x2, y2] = gpt(t, major ? 346 : 356);
      ticks += `<line class="gt" data-t="${t}" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="rgba(255,255,255,.55)" stroke-width="${major ? 4 : 2}" stroke-linecap="round"/>`;
      if (major && i % 10 === 0) {
        const [lx, ly] = gpt(t, 316);
        ticks += `<text class="gl" x="${f1(lx)}" y="${f1(ly + 8)}" text-anchor="middle" font-family="JetBrains Mono" font-size="22" fill="rgba(255,255,255,.8)" letter-spacing="1">${Math.round(max * t)}</text>`;
      }
    }
    const [sx, sy] = gpt(0, GR), [fx, fy] = gpt(1, GR);
    const arc = `M${f1(sx)} ${f1(sy)} A${GR} ${GR} 0 0 1 ${f1(fx)} ${f1(fy)}`;
    return `<svg class="full" viewBox="0 0 1080 1920"><defs>
  <linearGradient id="ga" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF8A5C"/><stop offset="1" stop-color="${RED}"/></linearGradient>
  <filter id="gg" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter></defs>
  <g id="track"><path d="${arc}" pathLength="1" stroke-dasharray="1 2" fill="none" stroke="rgba(10,10,14,.38)" stroke-width="40" stroke-linecap="round"/>
  <path d="${arc}" pathLength="1" stroke-dasharray="1 2" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="32" stroke-linecap="round"/></g>
  <g id="lit"><path d="${arc}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1" fill="none" stroke="${RED}" stroke-width="44" stroke-linecap="round" filter="url(#gg)" opacity=".85"/>
  <path d="${arc}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1" fill="none" stroke="url(#ga)" stroke-width="32" stroke-linecap="round"/>
  <path d="${arc}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1" fill="none" stroke="#FFE3E8" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>
  ${ticks}
  <g id="needle"><line x1="${GX}" y1="${GY}" x2="${GX - 430}" y2="${GY}" stroke="#FFF4F5" stroke-width="10" stroke-linecap="round" style="filter:drop-shadow(0 0 10px ${RED})"/>
  <circle cx="${GX - 430}" cy="${GY}" r="12" fill="${RED}" stroke="#fff" stroke-width="4"/></g></svg>`;
  };

  StageWeb.define("gauge_dial", {
    duration: 3.4,
    frontTop: 1222,
    defaults: { kicker: "3-SECOND HOLD RATE", scope: "LAST 10 REELS", title: "THEY STAYED", value: "87", unit: "%", max: "100", line: "of viewers got past", accent: "second three.", note: "UP FROM 41% IN MARCH" },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(14,6,10,.62) 0%,rgba(14,6,10,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(760px 520px at 540px 560px,rgba(255,46,77,.16),transparent 72%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;text-align:center;top:250px;font-size:24px;color:rgba(255,255,255,.9);white-space:nowrap">${H.esc(V.kicker)} <span style="color:${RED}">·</span> ${H.esc(V.scope)}</div>
<div id="title" class="abs cond sc" style="left:0;width:1080px;top:286px;text-align:center;font-size:${fit(V.title, 136, 11)}px;letter-spacing:-.01em;color:#FFF4F5;white-space:nowrap;filter:drop-shadow(0 10px 24px rgba(0,0,0,.45))">${H.esc(V.title)}</div>
${gauge(numOr(V.max, 100))}`,
    front: (V, H) => {
      const big = [...(V.value + V.unit)].length;
      const side = Math.max([...V.line].length, [...V.accent].length * 1.27);
      return `
<div id="band" class="abs" style="left:0;top:1170px;width:1080px;height:420px;background:linear-gradient(180deg,rgba(16,4,8,0) 0%,rgba(16,4,8,.5) 24%,rgba(16,4,8,.56) 64%,rgba(16,4,8,0) 100%)"></div>
<div class="abs" style="left:64px;top:1222px;width:872px;display:flex;align-items:center;gap:34px">
  <div id="big" class="cond" style="flex:none;font-size:${fit("x".repeat(big), 220, 3)}px;letter-spacing:-.04em;color:#FFE9EC;white-space:nowrap;
    text-shadow:0 0 6px #fff,0 0 22px ${RED},0 0 60px ${RED},0 0 100px rgba(255,46,77,.6)"><span id="pv">${H.esc(V.value)}</span>${H.esc(V.unit)}</div>
  <div id="side" style="position:relative;flex:1;padding-left:30px;min-width:0">
    <i id="sbar" style="position:absolute;left:0;top:0;bottom:0;width:3px;background:${RED};transform-origin:top;box-shadow:0 0 12px ${RED}"></i>
    <div class="sw shadowtext" style="font-weight:600;font-size:${fit("x".repeat(Math.ceil(side)), 44, 19, 36)}px;line-height:1.12;letter-spacing:-.025em">${H.esc(V.line)}<br data-keep>
      <em id="sec" data-keep class="serif" style="display:inline-block;font-weight:600;font-size:1.27em;color:${RED};text-shadow:0 0 24px rgba(255,46,77,.6)">${H.esc(V.accent)}</em></div>
    <div id="upk" class="mono" style="margin-top:14px;font-size:20px;letter-spacing:.12em;color:rgba(255,255,255,.62);white-space:nowrap">${H.esc(V.note)}</div></div></div>`;
    },
    anim(tl, V) {
      const max = numOr(V.max, 100) || 100, val = numOr(V.value, NaN);
      const target = Number.isFinite(val) ? Math.max(0, Math.min(1, val / max)) : .87;
      const g = { v: 0 }, c = { p: 0 };
      const lit = [...document.querySelectorAll("#lit path")], gts = [...document.querySelectorAll(".gt")];
      const litG = document.getElementById("lit"), needle = document.getElementById("needle");
      const setG = () => {
        lit.forEach((p) => p.setAttribute("stroke-dashoffset", 1 - g.v));
        litG.style.opacity = g.v > .005 ? 1 : 0;
        needle.setAttribute("transform", `rotate(${(g.v * 180).toFixed(3)} ${GX} ${GY})`);
        gts.forEach((l) => l.setAttribute("stroke", +l.dataset.t <= g.v + .001 ? RED : "rgba(255,255,255,.55)"));
      };
      setG();
      const intVal = /^\s*\d+\s*$/.test(V.value);
      if (intVal) document.getElementById("pv").textContent = "0";
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#title .ci", { yPercent: -140, rotation: (i) => (i % 2 ? 12 : -12), scale: 1.5, opacity: 0, duration: .45, ease: "back.out(2.8)", stagger: .035 }, 0)
        .from("#track path", { strokeDashoffset: 1, duration: .5, ease: "power2.inOut" }, .1)
        .from(".gt", { scale: 0, opacity: 0, transformOrigin: "50% 50%", duration: .25, ease: "back.out(4)", stagger: .008 }, .2)
        .from(".gl", { opacity: 0, y: 10, duration: .25, ease: "back.out(3)", stagger: .04 }, .45)
        .from("#needle", { opacity: 0, duration: .1 }, .45)
        .to(g, { v: Math.min(1, target + .1), duration: .6, ease: "power3.out", onUpdate: setG }, .5)
        .to(g, { v: target, duration: .9, ease: "elastic.out(1,.3)", onUpdate: setG }, 1.1)
        .fromTo("#band", { opacity: 0 }, { opacity: 1, duration: .4 }, .45)
        .fromTo("#big", { opacity: 0 }, { opacity: 1, duration: .3, ease: "steps(5)" }, .6)
        .from("#big", { scale: .3, rotation: -10, duration: .6, ease: "back.out(2.6)", transformOrigin: "50% 70%" }, .6)
        .from("#sbar", { scaleY: 0, duration: .4, ease: "power3.out" }, .85)
        .from("#side .wi", { yPercent: 120, duration: .45, ease: "back.out(2.4)", stagger: .06 }, .9)
        .from("#sec", { scale: 0, rotation: -14, duration: .7, ease: "elastic.out(1,.45)", transformOrigin: "10% 70%" }, 1.15)
        .fromTo("#upk", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .4, ease: "steps(18)" }, 1.3);
      if (intVal) tl.to(c, { p: parseInt(V.value, 10), duration: 1.0, ease: "power3.out", onUpdate: () => { document.getElementById("pv").textContent = Math.round(c.p); } }, .6);
    },
  });
})();
