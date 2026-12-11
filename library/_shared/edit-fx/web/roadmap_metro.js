/* roadmap_metro: ROAD TO 10K slams in above the head, a transit line drops down her side from START and runs into a metro
   panel under the face, where four stops pop on along the track and the current one pulses. Original work. */
(function () {
  // stop positions on the panel's track (x, y in the panel), the third one is "you are here"
  const STOPS = [[140, 70, false], [330, 70, false], [555, 130, true], [790, 70, false]];
  const dot = (x, y, cur, last) => cur
    ? `<circle class="pulse" cx="${x}" cy="${y}" r="38" fill="rgba(156,123,255,.28)"/><circle cx="${x}" cy="${y}" r="24" fill="#9C7BFF" stroke="#fff" stroke-width="7"/>`
    : `<circle cx="${x}" cy="${y}" r="22" fill="#fff" stroke="#14121C" stroke-width="7"/>` + (last ? `<circle cx="${x}" cy="${y}" r="11" fill="#14121C"/>` : "");
  const label = (x, y, cur, v, l, H) => {
    const col = cur ? "#6B47F0" : "#14121C", sub = cur ? "#6B47F0" : "rgba(20,18,28,.6)", w = cur ? 700 : 600;
    return `<div class="lbl" style="position:absolute;left:${x - 115}px;width:230px;top:${y + 44}px;text-align:center">
      <div class="cond" style="font-size:62px;color:${col};font-variation-settings:'wdth' 70">${H.esc(v)}</div>
      <div class="mono" style="font-size:20px;letter-spacing:.04em;line-height:1.05;margin-top:6px;color:${sub};font-weight:${w}">${H.esc(l)}</div></div>`;
  };

  StageWeb.define("roadmap_metro", {
    duration: 3.4,
    frontTop: 1208,
    css: `#road .ci,#k10{will-change:transform}`,
    defaults: {
      kicker: "THE PLAN", year: "2027", count: "4 STOPS", road: "ROAD TO", goal: "10K", start: "START",
      stop1: "0", label1: "DAY ONE", stop2: "1K", label2: "FOUND THE FORMAT", stop3: "5K", label3: "YOU ARE HERE", stop4: "10K", label4: "THE GOAL",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(18,12,34,.62) 0%,rgba(18,12,34,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;font-size:24px;color:rgba(255,250,240,.9);text-align:center">${H.esc(V.kicker)} <span style="opacity:.45">·</span> ${H.esc(V.year)} <span style="opacity:.45">·</span> ${H.esc(V.count)}</div>
<div id="head" class="abs" style="left:0;width:1080px;top:286px;display:flex;justify-content:center;white-space:nowrap;filter:drop-shadow(0 12px 30px rgba(20,0,50,.45))"><span id="headin" style="display:inline-block">
  <span id="road" class="cond sc" style="font-size:224px;color:#F6F2FF;display:inline-block;margin-right:34px">${H.esc(V.road)}</span><span id="k10" class="cond" style="font-size:224px;display:inline-block;background:linear-gradient(180deg,#E4DAFF,#9C7BFF);-webkit-background-clip:text;background-clip:text;color:transparent">${H.esc(V.goal)}</span></span></div>
<svg class="full" viewBox="0 0 1080 1920"><path id="drop" d="M110 520 V1480" fill="none" stroke="#9C7BFF" stroke-width="24" stroke-linecap="round" stroke-dasharray="980" stroke-dashoffset="0"/>
  <circle id="start" cx="110" cy="520" r="22" fill="#fff" stroke="#14121C" stroke-width="7"/></svg>
<div id="startlbl" class="abs mono" style="left:58px;top:460px;font-size:20px;color:rgba(246,242,255,.92)">${H.esc(V.start)}</div>`,
    front: (V, H) => {
      const vals = [[V.stop1, V.label1], [V.stop2, V.label2], [V.stop3, V.label3], [V.stop4, V.label4]];
      const dots = STOPS.map(([x, y, cur], i) => `<g class="st">${dot(x, y, cur, i === STOPS.length - 1)}</g>`).join("");
      const lbls = STOPS.map(([x, y, cur], i) => label(x, y, cur, vals[i][0], vals[i][1], H)).join("");
      return `
<div id="panel" class="abs" style="left:60px;top:1208px;width:880px;height:280px;border-radius:34px;background:linear-gradient(180deg,rgba(252,251,255,.96),rgba(240,236,250,.93));
  box-shadow:0 30px 60px rgba(10,0,30,.45),inset 0 1px 0 #fff">
  <svg style="position:absolute;left:0;top:0;overflow:visible" width="880" height="280" viewBox="0 0 880 280">
    <path id="track" d="M50 -10 V30 Q50 70 90 70 H400 L455 130 H620 L675 70 H790" fill="none" stroke="#9C7BFF" stroke-width="24" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="1000"/>
    ${dots}</svg>
  ${lbls}
</div>`;
    },
    anim(tl) {
      // the headline keeps inside x 60-940 whatever its words: shrink it to fit
      const w = document.getElementById("headin").offsetWidth;
      if (w > 880) gsap.set("#headin", { scale: 880 / w, transformOrigin: "50% 0%" });
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#road .ci", { yPercent: -130, rotation: (i) => (i % 2 ? 10 : -10), opacity: 0, duration: .5, ease: "back.out(2.6)", stagger: .04 }, 0)
        .from("#k10", { scale: 0, rotation: -16, duration: .7, ease: "elastic.out(1,.45)" }, .32)
        .from("#start", { scale: 0, transformOrigin: "50% 50%", duration: .4, ease: "back.out(4)" }, .42)
        .fromTo("#startlbl", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, .48)
        .fromTo("#drop", { strokeDashoffset: 980 }, { strokeDashoffset: 0, duration: .45, ease: "power2.inOut" }, .55)
        .from("#panel", { scaleY: 0, scaleX: .6, transformOrigin: "50% 0%", duration: .6, ease: "back.out(1.8)" }, .82)
        .fromTo("#track", { strokeDashoffset: 1000 }, { strokeDashoffset: 0, duration: .8, ease: "power1.inOut" }, 1.0)
        .from(".st", { scale: 0, transformOrigin: "50% 50%", duration: .35, ease: "back.out(4)", stagger: .18 }, 1.05)
        .from(".lbl .cond", { yPercent: 80, scale: .4, opacity: 0, duration: .4, ease: "back.out(2.6)", stagger: .18 }, 1.1)
        .fromTo(".lbl .mono", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .3, ease: "steps(18)", stagger: .18 }, 1.25)
        .fromTo(".pulse", { scale: .7, opacity: 1, transformOrigin: "50% 50%" }, { scale: 1.6, opacity: 0, transformOrigin: "50% 50%", duration: .7, repeat: 2, ease: "power1.out" }, 1.75);
    },
  });
})();
