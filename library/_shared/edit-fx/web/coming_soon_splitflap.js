/* coming_soon_splitflap: ALMOST slams in behind the head in cyan-lit type, flickers like a sign and a handwritten
   "here." springs onto its corner; under the face a split-flap countdown board opens, its flaps fall into place, the
   digits spin down to the time left and the last second keeps ticking. Original work. */
(function () {
  const CY = "#4DE8FF";
  /* shrink an element's text (and every font size inside it) until its content is at most max px wide */
  const fit = (el, max) => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width; if (w <= max) return;
    const k = max / w, ns = [el, ...el.querySelectorAll("*")], fs = ns.map((n) => parseFloat(getComputedStyle(n).fontSize));
    ns.forEach((n, i) => { n.style.fontSize = fs[i] * k + "px"; });
  };
  const flap = (H, d) =>
    `<div class="flap" style="position:relative;flex:none;width:78px;height:122px;border-radius:9px;background:linear-gradient(180deg,#2A2C2E 0 49.5%,#111213 50.5% 100%);` +
    `box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 6px 12px rgba(0,0,0,.5);overflow:hidden">` +
    `<div class="dg cond" style="position:absolute;inset:0;display:grid;place-items:center;font-size:112px;line-height:1;color:#F2FBFF;font-variation-settings:'wdth' 75">${H.esc(d)}</div>` +
    `<i style="position:absolute;left:0;right:0;top:60px;height:2px;background:#000"></i>` +
    `<i style="position:absolute;left:-2px;top:52px;width:6px;height:18px;background:#555;border-radius:2px"></i><i style="position:absolute;right:-2px;top:52px;width:6px;height:18px;background:#555;border-radius:2px"></i></div>`;
  const group = (H, ds, label) =>
    `<div style="flex:none;display:flex;flex-direction:column;align-items:center;gap:10px"><div style="display:flex;gap:7px">${[...String(ds)].map((d) => flap(H, d)).join("")}</div>` +
    `<div class="mono flbl" style="font-size:15px;color:${CY};white-space:nowrap">${H.esc(label)}</div></div>`;
  const COLON = `<div class="cond colon" style="flex:none;font-size:80px;color:${CY};margin-top:-30px;opacity:.9">:</div>`;
  StageWeb.define("coming_soon_splitflap", {
    duration: 3.4,
    frontTop: 1222,
    defaults: {
      kicker: "PROJECT 07", sub: "UNLOCKS 12.19", word: "ALMOST", accent: "here.",
      days: "03", hours: "14", mins: "22", secs: "09", daysLabel: "DAYS", hoursLabel: "HRS", minsLabel: "MIN", secsLabel: "SEC",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(6,16,22,.62) 0%,rgba(6,16,22,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(620px 300px at 540px 380px,rgba(60,220,255,.16),transparent 75%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;text-align:center;font-size:24px;color:rgba(230,250,255,.92);white-space:nowrap">${H.esc(V.kicker)} <span style="opacity:.45">·</span> ${H.esc(V.sub)}</div>
<div class="abs" style="left:0;width:1080px;top:292px;text-align:center">
  <div id="wordbox" style="display:inline-block;position:relative">
    <div id="almost" class="cond" style="font-size:262px;white-space:nowrap;color:#F2FDFF;text-shadow:0 0 30px rgba(77,232,255,.55),0 14px 30px rgba(0,20,30,.45)">${H.letters(V.word)}</div>
    <div id="here" class="serif" style="position:absolute;right:-74px;top:170px;font-size:108px;font-weight:600;white-space:nowrap;color:${CY};text-shadow:0 0 28px rgba(77,232,255,.55),0 8px 26px rgba(0,20,30,.5)">${H.esc(V.accent)}</div></div></div>`,
    front: (V, H) => `
<div id="board" class="abs" style="left:60px;top:1222px;width:880px;height:212px;border-radius:30px;background:linear-gradient(180deg,#1C1F21,#0C0E0F);
  border:1.5px solid rgba(255,255,255,.1);box-shadow:0 30px 60px rgba(0,0,0,.55),0 0 40px rgba(77,232,255,.12),inset 0 1px 0 rgba(255,255,255,.12);
  display:flex;align-items:center;justify-content:center;padding-top:4px">
  <div id="flaps" style="flex:none;display:flex;align-items:center;gap:12px;transform-origin:50% 50%">
  ${group(H, V.days, V.daysLabel)}${COLON}${group(H, V.hours, V.hoursLabel)}${COLON}${group(H, V.mins, V.minsLabel)}${COLON}${group(H, V.secs, V.secsLabel)}</div></div>`,
    anim(tl, V) {
      fit(document.getElementById("kick"), 880);
      /* the word plus its handwritten accent stays inside x 60-940 */
      const box = document.getElementById("wordbox"), here = document.getElementById("here");
      const span = () => box.getBoundingClientRect().width + 74;
      if (span() > 880) { const k = 880 / span(); [box.querySelector("#almost"), here].forEach((el) => { el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * k + "px"; }); here.style.top = 170 * k + "px"; here.style.right = -74 * k + "px"; }
      const fl = document.getElementById("flaps"), fw = fl.scrollWidth;
      if (fw > 840) fl.style.transform = `scale(${840 / fw})`;
      const dg = [...document.querySelectorAll(".dg")], fin = dg.map((el) => el.textContent);
      const f = { p: 0 }, s = { v: 0 }, last = dg[dg.length - 1], lastFin = fin[fin.length - 1];
      const spin = () => dg.forEach((el, i) => {
        if (!/^\d$/.test(fin[i])) { el.textContent = fin[i]; return; }
        const k = Math.max(0, Math.floor((1 - f.p) * (14 + i * 2) - i * .6));
        el.textContent = k <= 0 ? fin[i] : String((+fin[i] + k) % 10);
      });
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#almost .ch", { yPercent: -130, scale: 1.6, rotation: (i) => (i % 2 ? 10 : -10), opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .05 }, 0)
        .fromTo("#almost", { opacity: 1 }, { opacity: .35, duration: .04, yoyo: true, repeat: 3, ease: "none", immediateRender: false }, .42)
        .from("#here", { scale: 0, rotation: -18, opacity: 0, duration: .75, ease: "elastic.out(1,.45)", transformOrigin: "10% 70%" }, .5)
        .fromTo("#board", { clipPath: "inset(0 50% 0 50% round 30px)" }, { clipPath: "inset(0 0% 0 0% round 30px)", duration: .5, ease: "power3.out" }, .42)
        .from("#board", { y: 120, scaleY: .4, transformOrigin: "50% 100%", duration: .6, ease: "back.out(2)" }, .42)
        .from(".flap", { rotationX: -95, transformPerspective: 500, transformOrigin: "50% 0%", duration: .55, ease: "back.out(2.6)", stagger: .05 }, .7)
        .from(".colon", { scale: 0, duration: .35, ease: "back.out(4)", stagger: .08 }, .85)
        .to(f, { p: 1, duration: .95, ease: "power2.out", onUpdate: spin }, .72)
        .fromTo(".flbl", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .3, ease: "steps(8)", stagger: .08 }, 1.1);
      if (last && /^\d$/.test(lastFin)) {
        /* the last second keeps ticking down */
        tl.to(s, { v: 1, duration: 1.2, ease: "none", onUpdate: () => { last.textContent = String((+lastFin - Math.floor(s.v * 1.99) + 10) % 10); } }, 1.7)
          .fromTo(last, { rotationX: 0 }, { rotationX: -80, transformPerspective: 400, duration: .12, yoyo: true, repeat: 1, ease: "power2.in", immediateRender: false }, 2.18);
      }
    },
  });
})();
