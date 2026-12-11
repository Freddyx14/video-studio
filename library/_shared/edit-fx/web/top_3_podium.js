/* top_3_podium: THE TOP 3 slams in behind the head under a violet stage light; under the face a 2-1-3 podium rises, each
   step with its rank, its name and a stat counting up, and a light flare sweeps the winner. Original work. */
(function () {
  const VIO = "#9F7BFF";
  // a podium step: rank, label, height, winner or not, the stat (counted up in anim)
  function podium(H, V, rank, label, h, win, stat) {
    const face = win ? `background:linear-gradient(180deg,#B89CFF 0%,${VIO} 40%,#5A3BC4 100%);color:#fff`
      : "background:linear-gradient(180deg,rgba(46,40,64,.92),rgba(20,16,30,.95));color:#F2EEFF";
    const top = win ? "#D9CBFF" : "rgba(120,110,150,.9)";
    const num = { 1: 96, 2: 78, 3: 66 }[rank];
    const flare = win ? `<i class="flare" style="position:absolute;left:0;top:0;width:120px;height:14px;border-radius:7px;background:linear-gradient(90deg,transparent,#fff,transparent);filter:blur(1px)"></i>` : "";
    return `<div class="pod" data-r="${rank}" style="position:relative;flex:none;width:280px;height:${h}px;border-radius:14px 14px 0 0;${face};
    box-shadow:0 26px 50px rgba(10,0,30,.45),inset 0 1px 0 rgba(255,255,255,.35);border:1.5px solid rgba(255,255,255,.18);border-bottom:0;overflow:hidden">
    <div style="position:absolute;left:0;right:0;top:0;height:14px;background:${top}"></div>${flare}
    <div style="position:absolute;left:22px;right:18px;top:30px;display:flex;align-items:flex-start;gap:14px">
      <div class="cond rk" style="display:inline-block;font-size:${num}px;line-height:.8;${win ? "text-shadow:0 6px 18px rgba(40,0,90,.4)" : "color:" + VIO}">${rank}</div>
      <div class="plbl" style="font-weight:700;font-size:25px;line-height:1.08;letter-spacing:-.02em;padding-top:2px;overflow-wrap:anywhere">${H.esc(label)}</div></div>
    <div class="mono" style="position:absolute;right:18px;bottom:16px;font-size:14px;letter-spacing:.1em;white-space:nowrap;color:${win ? "rgba(255,255,255,.85)" : "rgba(242,238,255,.55)"}">${H.esc(V.statLabel)} <b class="hold" style="font-size:19px;color:${win ? "#fff" : VIO}">${H.esc(stat)}</b>${H.esc(V.unit)}</div></div>`;
  }
  // shrink a nowrap line to fit `w` px (a scale on a wrapper that is never animated)
  const fit = (sel, w, origin) => { const el = document.querySelector(sel); if (!el) return; const s = Math.min(1, w / el.scrollWidth); if (s < 1) gsap.set(el, { scale: s, transformOrigin: origin }); };

  StageWeb.define("top_3_podium", {
    duration: 3.4,
    frontTop: 1236,
    defaults: {
      kicker: "HOOKS", sub: "RANKED BY WATCH TIME", title: "THE TOP", num: "3",
      first: "The result in line one", second: "A question on screen", third: "A cold open",
      stat1: "14.2", stat2: "11.8", stat3: "9.6", statLabel: "AVG HOLD", unit: "s",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(20,12,36,.62) 0%,rgba(20,12,36,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div id="spot" class="full" style="background:radial-gradient(460px 820px at 500px 1380px,rgba(159,123,255,.30),transparent 70%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<div id="cone" class="full" style="background:conic-gradient(from 166deg at 540px 160px,transparent 0deg,rgba(200,180,255,.20) 10deg,rgba(200,180,255,.06) 24deg,transparent 28deg);mix-blend-mode:screen;transform-origin:540px 160px"></div>
<div id="kick" class="abs mono" style="left:100px;width:880px;display:flex;justify-content:center;top:250px;font-size:24px;white-space:nowrap;color:rgba(255,255,255,.92)"><span id="kickin">${H.esc(V.kicker)} <span style="opacity:.45">·</span> ${H.esc(V.sub)}</span></div>
<div id="head" class="abs" style="left:0;width:1080px;top:290px;display:flex;justify-content:center;white-space:nowrap;filter:drop-shadow(0 12px 30px rgba(20,0,50,.45))">
  <div id="headin" style="display:inline-block;white-space:nowrap">
  <span id="thetop" class="cond sc" style="font-size:250px;letter-spacing:-.02em;color:#F6F2FF;display:inline-block;margin-right:26px">${H.esc(V.title)}</span><span id="three" class="cond" style="font-size:250px;display:inline-block;padding:0 .04em;background:linear-gradient(180deg,#E6DCFF,${VIO});-webkit-background-clip:text;background-clip:text;color:transparent">${H.esc(V.num)}</span></div></div>`,
    front: (V, H) => `
<div id="stage" class="abs" style="left:60px;top:1236px;width:880px;height:226px;overflow:hidden;display:flex;align-items:flex-end;gap:20px">
  ${podium(H, V, 2, V.second, 166, false, V.stat2)}${podium(H, V, 1, V.first, 222, true, V.stat1)}${podium(H, V, 3, V.third, 124, false, V.stat3)}</div>
<div id="base" class="abs" style="left:60px;top:1460px;width:880px;height:22px;border-radius:6px;background:linear-gradient(180deg,#5C4A8C,#211A33);
  box-shadow:0 18px 34px rgba(10,0,30,.5),inset 0 1px 0 rgba(255,255,255,.35)"></div>`,
    anim(tl) {
      fit("#headin", 880, "50% 50%"); fit("#kickin", 880, "50% 50%");
      // each stat counts up from 0 with as many decimals as it was written with (a stat that is not a number just shows)
      const holds = [...document.querySelectorAll(".hold")].map((e) => {
        const s = e.textContent.trim(), v = parseFloat(s), d = (s.split(".")[1] || "").length;
        return { e, s, v, d, ok: /^\d+(\.\d+)?$/.test(s), c: { x: 0 } };
      });
      holds.forEach((h) => { if (h.ok) h.e.textContent = (0).toFixed(h.d); });
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .fromTo("#cone", { opacity: 0, rotation: -14 }, { opacity: 1, rotation: 0, duration: .8, ease: "power3.out" }, 0)
        .from("#spot", { opacity: 0, duration: .6 }, .5)
        .from("#thetop .ci", { yPercent: -140, rotation: (i) => i % 2 ? 12 : -12, scale: 1.5, opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .045 }, 0)
        .from("#three", { scale: 0, rotation: -30, duration: .8, ease: "elastic.out(1,.4)", transformOrigin: "50% 70%" }, .34)
        .fromTo("#behind", { y: 0 }, { y: 12, duration: .05, yoyo: true, repeat: 3, ease: "none", immediateRender: false }, .5)
        .from("#base", { scaleX: 0, duration: .45, ease: "back.out(1.8)" }, .45)
        .from('.pod[data-r="3"]', { yPercent: 105, duration: .55, ease: "back.out(1.7)" }, .6)
        .from('.pod[data-r="2"]', { yPercent: 105, duration: .55, ease: "back.out(1.7)" }, .74)
        .from('.pod[data-r="1"]', { yPercent: 105, duration: .65, ease: "back.out(2)" }, .9)
        .from(".rk", { scale: 0, rotation: -20, duration: .45, ease: "back.out(3.5)", stagger: { each: .14, from: "end" } }, 1.0)
        .from(".plbl", { y: 30, opacity: 0, duration: .35, ease: "back.out(2.4)", stagger: { each: .1, from: "end" } }, 1.08)
        .fromTo(".flare", { x: -130 }, { x: 300, duration: .5, ease: "power2.inOut" }, 1.35);
      holds.forEach((h, i) => {
        if (h.ok) tl.fromTo(h.c, { x: 0 }, { x: h.v, duration: .7, ease: "power2.out", onUpdate: () => { h.e.textContent = h.c.x.toFixed(h.d); } }, 1.05 + i * .08);
        else tl.from(h.e, { opacity: 0, duration: .3 }, 1.05 + i * .08);
      });
    },
  });
})();
