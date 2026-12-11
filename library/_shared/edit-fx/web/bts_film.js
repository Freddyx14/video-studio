/* bts_film: two film strips swing in down both sides behind the person and roll, a huge UNCUT flickers on above the head
   like a projector catching; under the face a clapperboard slate drops in, its stick claps and the take counts up. Original work. */
(function () {
  const B = "#8FD4FF";
  // a film strip: sprocket holes down both edges, frames labelled with a running number and the roll letter
  function strip(H, sid, x, rot, start, tag) {
    let frames = "";
    for (let k = 0; k < 16; k++) frames += `<div style="height:140px;margin:0 30px 14px;border-radius:6px;background:linear-gradient(160deg,rgba(143,212,255,.24),rgba(255,255,255,.05));`
      + `border:1px solid rgba(255,255,255,.2);position:relative"><span class="mono" style="position:absolute;left:8px;bottom:6px;font-size:13px;color:${B};letter-spacing:.1em">${start + k}${H.esc(tag)}</span></div>`;
    const holes = "repeating-linear-gradient(180deg,transparent 0 10px,rgba(240,240,240,.85) 10px 26px,transparent 26px 36px)";
    return `<div id="${sid}" class="abs" style="left:${x}px;top:246px;width:160px;height:940px;overflow:hidden;transform:rotate(${rot}deg);background:rgba(10,10,12,.84);box-shadow:0 20px 40px rgba(0,0,0,.4)">`
      + `<div class="reel" style="position:absolute;left:0;right:0;top:-1250px;padding-top:14px">`
      + `<i style="position:absolute;left:8px;top:0;height:2500px;width:14px;background:${holes};border-radius:3px"></i>`
      + `<i style="position:absolute;right:8px;top:0;height:2500px;width:14px;background:${holes};border-radius:3px"></i>${frames}${frames}</div></div>`;
  }
  const lbl = (H, s) => `<div class="mono slb" style="font-size:14px;color:rgba(241,241,238,.5);white-space:nowrap">${H.esc(s)}</div>`;
  const fit = (sel, w, origin) => document.querySelectorAll(sel).forEach((el) => { const s = Math.min(1, w / el.scrollWidth); if (s < 1) gsap.set(el, { scale: s, transformOrigin: origin }); });

  StageWeb.define("bts_film", {
    duration: 3.4,
    frontTop: 1214,
    defaults: {
      kicker: "BEHIND THE SCENES", day: "DAY 03", word: "UNCUT", roll: "A",
      prodLabel: "PROD.", prod: "Studio", prodAccent: "Talks", note: "ROLL A · 12.07",
      sceneLabel: "SCENE", scene: "03", takeLabel: "TAKE", take: "14",
    },
    grade: () => `<div class="full" style="background:rgba(16,20,26,.2)"></div>
<div class="full" style="background:linear-gradient(180deg,rgba(10,14,20,.62) 0%,rgba(10,14,20,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => strip(H, "sl", 60, -1.5, 11, V.roll) + strip(H, "sr", 780, 1.5, 21, V.roll) + `
<div id="kick" class="abs mono" style="left:100px;width:880px;top:250px;display:flex;justify-content:center;font-size:24px;white-space:nowrap;color:rgba(236,246,255,.92)"><span id="kickin">${H.esc(V.kicker)} <span style="opacity:.45">·</span> ${H.esc(V.day)}</span></div>
<div class="abs" style="left:0;width:1080px;top:290px;display:flex;justify-content:center">
<div id="uncutw" style="display:inline-block"><div id="uncut" class="cond" style="font-size:300px;letter-spacing:.01em;white-space:nowrap;padding:0 .04em;
  background:linear-gradient(180deg,#FFFFFF,#EAF6FF 50%,#A9DCFF);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 16px 36px rgba(0,10,30,.55))">${H.esc(V.word)}</div></div></div>`,
    front: (V, H) => `<div id="slate" class="abs" style="left:66px;top:1214px;width:868px;filter:drop-shadow(0 26px 40px rgba(0,0,0,.55))">
  <div id="stick" style="height:48px;border-radius:8px 8px 2px 2px;transform-origin:0 100%;
    background:repeating-linear-gradient(-58deg,#F4F4F2 0 42px,#141416 42px 84px);border:3px solid #141416"></div>
  <div style="height:6px"></div>
  <div style="height:52px;border-radius:2px;background:repeating-linear-gradient(-58deg,#F4F4F2 0 42px,#141416 42px 84px);border:3px solid #141416"></div>
  <div style="height:150px;background:linear-gradient(180deg,#1B1C1E,#101113);border-radius:0 0 14px 14px;display:grid;
    grid-template-columns:1.7fr 1fr 1fr;color:#F1F1EE;border:3px solid #141416;border-top:0">
    <div style="padding:18px 28px;border-right:2px solid rgba(255,255,255,.22);min-width:0">${lbl(H, V.prodLabel)}
      <div style="margin-top:6px"><div id="prod" class="sw" style="display:inline-block;font-weight:700;font-size:48px;letter-spacing:-.03em;white-space:nowrap;transform-origin:0 50%">${H.esc(V.prod)} <span class="serif" style="font-weight:600;color:${B}">${H.esc(V.prodAccent)}</span></div></div>
      <div class="mono slb" style="font-size:14px;color:rgba(241,241,238,.5);margin-top:10px;white-space:nowrap">${H.esc(V.note)}</div></div>
    <div style="padding:18px 24px;border-right:2px solid rgba(255,255,255,.22);min-width:0">${lbl(H, V.sceneLabel)}
      <div id="scene" class="cond" style="display:inline-block;font-size:92px;margin-top:6px;white-space:nowrap">${H.esc(V.scene)}</div></div>
    <div style="padding:18px 24px;min-width:0">${lbl(H, V.takeLabel)}
      <div id="take" class="cond" style="display:inline-block;font-size:92px;margin-top:6px;white-space:nowrap;color:${B}">${H.esc(V.take)}</div></div></div></div>`,
    anim(tl, V) {
      fit("#uncutw", 880, "50% 50%"); fit("#kickin", 880, "50% 50%");
      fit("#prod", 340, "0 50%"); fit("#scene", 180, "0 50%"); fit("#take", 180, "0 50%");
      // the take counts up from 1 when it is a whole number, keeping its leading zeros
      const s = String(V.take).trim(), n = /^\d+$/.test(s) ? parseInt(s, 10) : NaN, take = document.getElementById("take"), tk = { v: 1 };
      tl.fromTo("#sl .reel", { y: -900 }, { y: 0, duration: 1.1, ease: "power3.out" }, 0)
        .fromTo("#sr .reel", { y: 900 }, { y: 0, duration: 1.1, ease: "power3.out" }, 0)
        .from("#sl", { x: -420, rotation: -10, duration: .6, ease: "back.out(1.8)" }, 0)
        .from("#sr", { x: 420, rotation: 10, duration: .6, ease: "back.out(1.8)" }, 0)
        .fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, .05)
        .fromTo("#uncut", { opacity: 0 }, { opacity: 1, duration: .02, ease: "none" }, .3).to("#uncut", { opacity: 0, duration: .01 }, .36).to("#uncut", { opacity: 1, duration: .01 }, .42)
        .to("#uncut", { opacity: .25, duration: .01 }, .47).to("#uncut", { opacity: 1, duration: .01 }, .52)
        .from("#uncut", { scale: 1.7, duration: .5, ease: "back.out(2.2)" }, .3)
        .from("#slate", { y: 820, rotation: 8, duration: .65, ease: "back.out(1.8)" }, .5)
        .fromTo("#stick", { rotation: 0 }, { rotation: -26, duration: .2, ease: "back.out(2)", immediateRender: false }, .62)
        .to("#stick", { rotation: 0, duration: .16, ease: "power4.in" }, 1.05)
        .fromTo("#front", { x: 0 }, { x: 14, duration: .035, yoyo: true, repeat: 5, ease: "none", immediateRender: false }, 1.21)
        .fromTo(".slb", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .3, ease: "steps(10)", stagger: .06 }, .85)
        .from("#prod .wi", { yPercent: 120, duration: .45, ease: "back.out(2.4)", stagger: .08 }, .9)
        .from("#scene", { scale: 0, rotation: -16, duration: .5, ease: "back.out(3.5)" }, 1.0)
        .from("#take", { scale: 0, rotation: 16, duration: .5, ease: "back.out(3.5)" }, 1.12);
      if (n > 1) tl.fromTo(tk, { v: 1 }, { v: n, duration: .7, ease: "power2.out", onUpdate: () => { take.textContent = String(Math.round(tk.v)).padStart(s.length, "0"); } }, 1.12);
    },
  });
})();
