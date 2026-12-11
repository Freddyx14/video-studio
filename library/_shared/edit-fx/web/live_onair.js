/* live_onair: a wall-mounted ON AIR lightbox swings in behind the head and flickers on, spilling red light on the room;
   under the face a broadcast chyron slides up (red LIVE tab with a blinking dot, title, schedule) with a crawling ticker.
   Original work. */
(function () {
  const RED = "#FF3340";
  const fitFont = (el, max) => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w).toFixed(1) + "px";
  };
  const SIGN = "position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font-size:214px;letter-spacing:.02em;white-space:nowrap";
  const screw = (pos) => `<i class="screw" style="position:absolute;${pos};width:14px;height:14px;border-radius:50%;background:#7a7576"></i>`;

  StageWeb.define("live_onair", {
    duration: 3.4,
    frontTop: 1250,
    defaults: {
      studio: "STUDIO B", cam: "CAM 1", rec: "REC", sign: "ON AIR", tab: "LIVE",
      when: "SUNDAY · 8 PM ET · 45 MIN", title: "Ask me anything,", accent: "unedited.",
      tick1: "ASK ANYTHING", tick2: "NO CUTS", tick3: "NO SCRIPT", tick4: "QUESTIONS IN THE COMMENTS", tick5: "REPLAY AFTER",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(20,8,10,.62) 0%,rgba(20,8,10,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div id="spill" class="full" style="background:radial-gradient(720px 420px at 540px 430px,rgba(255,40,50,.36),transparent 75%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;text-align:center;font-size:22px;color:rgba(255,236,236,.82);white-space:nowrap">${H.esc(V.studio)} <span style="opacity:.45">·</span> ${H.esc(V.cam)} <span style="opacity:.45">·</span> ${H.esc(V.rec)}</div>
<div id="box" class="abs" style="left:110px;top:292px;width:860px;height:286px;border-radius:30px;padding:14px;
  background:linear-gradient(180deg,#3A3436,#1C1819);box-shadow:0 30px 60px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.18)">
  <div id="halo" style="position:absolute;inset:0;border-radius:30px;box-shadow:0 0 170px rgba(255,40,50,.65);opacity:0"></div>
  <div style="position:relative;width:100%;height:100%;border-radius:20px;overflow:hidden;background:radial-gradient(500px 220px at 50% 50%,#4A0A10,#1E0406 80%);box-shadow:inset 0 0 60px rgba(0,0,0,.7)">
    <div id="lit" style="position:absolute;inset:0;background:radial-gradient(500px 220px at 50% 50%,#7A0A12,#2A0508 80%);opacity:0"></div>
    <div id="dim" class="cond" style="${SIGN};color:#3E1216">${H.esc(V.sign)}</div>
    <div id="glow" class="cond" style="${SIGN};color:#FFE2E2;opacity:0;
      text-shadow:0 0 12px #FF6670,0 0 34px ${RED},0 0 80px ${RED},0 0 140px rgba(255,40,50,.8)">${H.esc(V.sign)}</div>
    <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.12),transparent 40%)"></div></div>
  ${screw("left:26px;top:26px")}${screw("right:26px;top:26px")}${screw("left:26px;bottom:26px")}${screw("right:26px;bottom:26px")}</div>`,
    front: (V, H) => {
      const items = [V.tick1, V.tick2, V.tick3, V.tick4, V.tick5].filter((t) => String(t).trim());
      const tick = items.concat(items).map((t) => `<span>${H.esc(t)}</span>`).join(`<span style="color:${RED}">●</span>`);
      return `<div id="chy" class="abs" style="left:60px;top:1250px;width:880px;filter:drop-shadow(0 22px 36px rgba(0,0,0,.45))">
  <div style="display:flex;height:128px">
    <div id="tab" style="flex:none;min-width:200px;padding:0 24px;background:${RED};display:flex;align-items:center;justify-content:center;gap:14px;color:#fff;border-radius:18px 0 0 0;position:relative;z-index:2">
      <i id="dot" style="flex:none;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 0 18px #fff"></i><span id="tabw" class="cond" style="font-size:86px;white-space:nowrap">${H.esc(V.tab)}</span></div>
    <div id="bar" style="flex:1;min-width:0;background:linear-gradient(180deg,#FFFFFF,#F1ECEC);display:flex;flex-direction:column;justify-content:center;padding:0 30px;color:#1A1012;border-radius:0 18px 0 0">
      <div id="when" class="mono" style="font-size:16px;color:rgba(26,16,18,.55);white-space:nowrap">${H.esc(V.when)}</div>
      <div id="ttl" class="sw" style="font-weight:700;font-size:46px;letter-spacing:-.03em;margin-top:4px;white-space:nowrap">${H.esc(V.title)} <span class="serif" style="font-weight:600;color:${RED}">${H.esc(V.accent)}</span></div></div></div>
  <div id="tickrow" class="mono" style="height:52px;background:#141012;color:rgba(255,240,240,.85);font-size:18px;display:flex;align-items:center;padding:0 24px;white-space:nowrap;overflow:hidden;border-radius:0 0 18px 18px;transform-origin:50% 0%">
    <div id="tick" style="display:flex;gap:24px;align-items:center">${tick}</div></div></div>`;
    },
    anim(tl) {
      fitFont(document.getElementById("kick"), 860);
      fitFont(document.getElementById("dim"), 780);
      fitFont(document.getElementById("glow"), 780);
      fitFont(document.getElementById("tabw"), 330);
      const bar = document.getElementById("bar");
      fitFont(document.getElementById("ttl"), bar.clientWidth - 60);
      fitFont(document.getElementById("when"), bar.clientWidth - 60);
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#box", { scale: .35, rotation: -9, opacity: 0, y: 60, duration: .6, ease: "back.out(2.2)", transformOrigin: "50% 50%" }, 0)
        .from(".screw", { scale: 0, duration: .25, ease: "back.out(4)", stagger: .05 }, .35)
        .to("#glow,#lit,#halo", { keyframes: [{ opacity: 1, duration: .05 }, { opacity: .08, duration: .07 }, { opacity: .9, duration: .05 }, { opacity: .15, duration: .1 }, { opacity: 1, duration: .08 }], ease: "none" }, .45)
        .fromTo("#spill", { opacity: 0 }, { opacity: 1, duration: .45 }, .6)
        .fromTo("#glow", { scale: 1 }, { scale: 1.05, duration: .12, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, .8)
        .from("#chy", { y: 260, rotation: 4, duration: .6, ease: "back.out(1.8)" }, .55)
        .from("#tab", { scale: 0, rotation: -14, duration: .5, ease: "back.out(3.2)" }, .6)
        .fromTo("#bar", { clipPath: "inset(0 100% 0 0 round 0 18px 0 0)" }, { clipPath: "inset(0 0% 0 0 round 0 18px 0 0)", duration: .5, ease: "power3.out" }, .85)
        .fromTo("#when", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .4, ease: "steps(16)" }, 1.05)
        .from("#ttl .wi", { yPercent: 120, duration: .45, ease: "back.out(2.4)", stagger: .07 }, 1.05)
        .from("#tickrow", { scaleY: 0, duration: .35, ease: "back.out(2.5)" }, 1.1)
        .fromTo("#tick", { x: 120 }, { x: -560, duration: 2.4, ease: "none" }, 1.1)
        .fromTo("#dot", { opacity: 1 }, { opacity: .2, duration: .25, yoyo: true, repeat: 5, ease: "power1.inOut" }, 1.0);
    },
  });
})();
