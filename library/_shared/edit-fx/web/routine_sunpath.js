/* routine_sunpath: SLOW slams in and a warm serif "mornings" springs up behind the head, a dotted sun path draws on and arcs
   over the head with four times on it while a glowing sun climbs to the top; under the face a warm glass lane of four timed
   steps opens and the current step pops out in orange. Original work. */
(function () {
  const APR = "#FFB45E", ACX = 530, ACY = 880, AR = 400;
  const apt = (deg) => [ACX - AR * Math.cos(deg * Math.PI / 180), ACY - AR * Math.sin(deg * Math.PI / 180)];
  const fit = (el, max) => {
    if (!el) return; const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w) + "px";
  };

  function arc(V, H) {
    const d = `M${ACX - AR} ${ACY} A${AR} ${AR} 0 0 1 ${ACX + AR} ${ACY}`;
    const s = [`<svg class="full" viewBox="0 0 1080 1920"><defs><linearGradient id="sung" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE2B8"/><stop offset="1" stop-color="#FF9E4A"/></linearGradient>
<filter id="sg" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="26"/></filter>
<mask id="dm" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1920"><path id="dmp" d="${d}" fill="none" stroke="#fff" stroke-width="30" stroke-dasharray="1300"/></mask></defs>
<path d="${d}" mask="url(#dm)" fill="none" stroke="rgba(255,240,220,.7)" stroke-width="5" stroke-dasharray="2 16" stroke-linecap="round"/>
<path id="trail" d="M${ACX - AR} ${ACY} A${AR} ${AR} 0 0 1 ${ACX} ${ACY - AR}" fill="none" stroke="${APR}" stroke-width="8" stroke-linecap="round" stroke-dasharray="640"/>`];
    for (const deg of [0, 45, 135, 180]) {
      const [x, y] = apt(deg);
      s.push(`<circle class="stop" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="12" fill="${deg < 90 ? APR : "#2A1A10"}" stroke="#FFE2B8" stroke-width="4"/>`);
    }
    s.push(`<g id="sun"><g id="sunc"><circle id="glow" r="84" fill="${APR}" filter="url(#sg)" opacity=".9"/><circle r="46" fill="url(#sung)"/></g></g></svg>`);
    // left labels grow from their left edge, right labels end at their right edge (so longer times stay on screen)
    [[V.arc1, "left:72px", 884], [V.arc2, "left:104px", 606], [V.arc3, "right:137px", 606], [V.arc4, "right:95px", 768]].forEach(([t, x, y]) =>
      s.push(`<div class="abs cond hr" style="${x};top:${y}px;font-size:62px;color:#FFF3E4;white-space:nowrap;filter:drop-shadow(0 4px 14px rgba(0,0,0,.45))">${H.esc(t)}</div>`));
    return s.join("");
  }

  const lane = (H, t, what, now, label) => now
    ? `<div id="now" class="ln" style="flex:1.25;min-width:0;border-radius:28px;background:linear-gradient(160deg,#FFC37A,#FF9E4A);padding:20px 22px;color:#2A1608;box-shadow:0 14px 30px rgba(80,30,0,.4)">
<div class="mono" style="font-size:16px;color:rgba(42,22,8,.65);white-space:nowrap">${H.esc(label)}</div><div class="cond lt" style="font-size:76px;margin-top:6px;white-space:nowrap">${H.esc(t)}</div>
<div class="lw" style="font-weight:700;font-size:27px;letter-spacing:-.02em;margin-top:8px;line-height:1.1">${H.esc(what)}</div></div>`
    : `<div class="ln" style="flex:1;min-width:0;padding:20px 16px;color:#FFF3E4">
<div class="mono" style="font-size:16px;color:rgba(255,243,228,.45)">&nbsp;</div><div class="cond lt" style="font-size:62px;margin-top:10px;color:rgba(255,243,228,.92);white-space:nowrap">${H.esc(t)}</div>
<div class="lw" style="font-weight:600;font-size:25px;letter-spacing:-.015em;margin-top:10px;line-height:1.12;color:rgba(255,243,228,.8)">${H.esc(what)}</div></div>`;

  StageWeb.define("routine_sunpath", {
    duration: 3.4,
    frontTop: 1210,
    css: `.lw{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;overflow-wrap:anywhere}`,
    defaults: {
      kicker1: "MY MORNING", kicker2: "WEEKDAYS", kicker3: "NO SNOOZE", word: "SLOW", accent: "mornings",
      arc1: "6:00", arc2: "6:30", arc3: "7:30", arc4: "8:00",
      time1: "6:00", step1: "Light + a glass of water", time2: "6:30", step2: "Walk, phone stays home",
      time3: "7:00", step3: "One page in the journal", time4: "7:30", step4: "First deep-work block", now: "NOW",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(40,20,12,.62) 0%,rgba(40,20,12,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(600px 480px at ${ACX}px ${ACY - AR}px,rgba(255,170,90,.30),transparent 70%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;text-align:center;font-size:24px;color:rgba(255,250,240,.92);white-space:nowrap">${H.esc(V.kicker1)} <span style="opacity:.45">·</span> ${H.esc(V.kicker2)} <span style="opacity:.45">·</span> ${H.esc(V.kicker3)}</div>
<div id="title" class="abs" style="left:0;width:1080px;top:284px;display:flex;justify-content:center;align-items:baseline;gap:30px;white-space:nowrap;filter:drop-shadow(0 12px 30px rgba(60,20,0,.4))">
  <span id="slow" class="cond sc" style="font-size:168px;color:#FFF3E4">${H.esc(V.word)}</span>
  <span id="morn" class="serif" style="display:inline-block;font-weight:600;font-size:148px;letter-spacing:-.04em;color:${APR}">${H.esc(V.accent)}</span></div>
${arc(V, H)}`,
    front: (V, H) => `
<div id="lane" class="abs glass-dark" style="left:60px;top:1218px;width:880px;height:240px;border-radius:38px;padding:12px;display:flex;gap:6px;
  background:linear-gradient(160deg,rgba(40,22,14,.74),rgba(40,22,14,.52))">
  ${lane(H, V.time1, V.step1)}${lane(H, V.time2, V.step2)}${lane(H, V.time3, V.step3, true, V.now)}${lane(H, V.time4, V.step4)}
</div>`,
    anim(tl) {
      const q = (id) => document.getElementById(id);
      fit(q("kick"), 900);
      // the title is one line: shrink both words together if it is wider than the safe area
      const t = q("title"), r = document.createRange(); r.selectNodeContents(t); const w = r.getBoundingClientRect().width;
      if (w > 900) for (const el of [q("slow"), q("morn")]) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * 900 / w) + "px";
      document.querySelectorAll("#lane .lt").forEach((el) => fit(el, el.parentNode.clientWidth - 36));
      document.querySelectorAll(".hr").forEach((el) => fit(el, 200));
      const sun = q("sun"), sp = { a: 0 };
      const placeSun = () => { const a = sp.a * Math.PI / 180; sun.setAttribute("transform", `translate(${ACX - AR * Math.cos(a)},${ACY - AR * Math.sin(a)})`); };
      placeSun();
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#slow .ci", { yPercent: -130, rotation: (i) => (i % 2 ? 11 : -11), scale: 1.5, opacity: 0, duration: .5, ease: "back.out(2.7)", stagger: .06 }, 0)
        .from("#morn", { scale: 0, rotation: -14, opacity: 0, duration: .8, ease: "elastic.out(1,.45)", transformOrigin: "0% 70%" }, .22)
        .fromTo("#dmp", { strokeDashoffset: 1300 }, { strokeDashoffset: 0, duration: .7, ease: "power2.inOut" }, .28)
        .from(".stop", { scale: 0, transformOrigin: "50% 50%", duration: .32, ease: "back.out(4)", stagger: .13 }, .38)
        .from(".hr", { yPercent: 80, scale: .4, opacity: 0, duration: .42, ease: "back.out(2.6)", stagger: .13 }, .42)
        .from("#sunc", { scale: 0, transformOrigin: "50% 50%", duration: .5, ease: "back.out(3)" }, .5)
        .fromTo("#trail", { strokeDashoffset: 640 }, { strokeDashoffset: 0, duration: .85, ease: "power2.inOut" }, .5)
        .to(sp, { a: 90, duration: .85, ease: "power2.inOut", onUpdate: placeSun }, .5)
        .fromTo("#glow", { scale: 1, transformOrigin: "50% 50%" }, { scale: 1.35, duration: .3, yoyo: true, repeat: 1, ease: "power2.out", transformOrigin: "50% 50%", immediateRender: false }, 1.35)
        .from("#lane", { scaleX: .2, scaleY: .3, opacity: 0, transformOrigin: "50% 50%", duration: .6, ease: "back.out(1.8)" }, .6)
        .from(".ln", { y: 70, opacity: 0, duration: .42, ease: "back.out(2.4)", stagger: .08 }, .88)
        .from("#now", { scale: .4, rotation: -8, duration: .75, ease: "elastic.out(1,.5)" }, 1.18);
    },
  });
})();
