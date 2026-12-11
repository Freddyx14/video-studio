/* streak_grid: DAY slams in behind the head while the day number counts up in a magenta gradient and a serif "/100" swings in;
   under the face a dark glass panel opens and a 100-cell streak grid lights up cell by cell to today, which pops in with a
   pulsing ring while the days to go count down. Original work. */
(function () {
  const MAG = "#FF3DCB";
  const fit = (el, max) => {
    if (!el) return; const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w) + "px";
  };
  /* the numbers behind the counters: day and total as integers when they are numbers, else null (then the text is shown as is) */
  const num = (s) => (/^\s*\d{1,6}\s*$/.test(s) ? parseInt(s, 10) : null);
  /* which of the 100 cells is today: the day's share of the total, so any streak length fills the same grid */
  const todayCell = (V) => {
    const d = num(V.day), t = num(V.total);
    if (d === null) return 47;
    return Math.max(1, Math.min(100, t ? Math.round(d / t * 100) : d));
  };

  function grid(V) {
    const k = todayCell(V); let cells = "";
    for (let i = 1; i <= 100; i++) {
      if (i < k) cells += `<i class="c lit" style="display:block;width:28px;height:28px;border-radius:7px;background:linear-gradient(160deg,#FF8BE2,${MAG});box-shadow:0 0 10px rgba(255,61,203,.35)"></i>`;
      else if (i === k) cells += `<i class="c today" style="display:block;position:relative;width:28px;height:28px;border-radius:7px;background:#fff;box-shadow:0 0 0 4px rgba(255,61,203,.55),0 0 22px ${MAG}"><b class="ring" style="position:absolute;inset:-6px;border-radius:10px;border:3px solid ${MAG}"></b></i>`;
      else cells += `<i class="c dim" style="display:block;width:28px;height:28px;border-radius:7px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.22)"></i>`;
    }
    return `<div style="display:grid;grid-template-columns:repeat(25,28px);gap:5px;margin-top:18px">${cells}</div>`;
  }
  const togo = (V) => { const d = num(V.day), t = num(V.total); return d !== null && t !== null ? String(Math.max(0, t - d)) : ""; };

  StageWeb.define("streak_grid", {
    duration: 3.4,
    frontTop: 1220,
    defaults: {
      kicker: "POSTING EVERY DAY", note: "NO SKIPS", word: "DAY", day: "47", total: "100",
      started: "STARTED 21 OCT", today: "TODAY", left: "TO GO",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(30,8,26,.62) 0%,rgba(30,8,26,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(700px 400px at 540px 360px,rgba(255,61,203,.16),transparent 70%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;text-align:center;font-size:24px;color:rgba(255,255,255,.92);white-space:nowrap">${H.esc(V.kicker)} <span style="color:${MAG}">·</span> ${H.esc(V.note)}</div>
<div id="dayrow" class="abs" style="left:0;width:1080px;top:282px;display:flex;justify-content:center;align-items:flex-start;gap:18px;white-space:nowrap;filter:drop-shadow(0 12px 30px rgba(40,0,30,.45))">
  <div id="daybig" class="cond" style="font-size:262px;letter-spacing:-.025em;color:#FFF4FC;white-space:nowrap"><span id="dayw" class="sc">${H.esc(V.word)}</span>
    <span id="n47" style="display:inline-block;margin-left:.1em;min-width:1.02em;text-align:left;font-variant-numeric:tabular-nums;background:linear-gradient(180deg,#FFD0F2,${MAG});-webkit-background-clip:text;background-clip:text;color:transparent">${H.esc(V.day)}</span></div>
  <div id="of" class="serif" style="font-weight:600;font-size:86px;color:${MAG};margin-top:22px;text-shadow:0 0 30px rgba(255,61,203,.45)">/${H.esc(V.total)}</div></div>`,
    front: (V, H) => `
<div id="panel" class="abs glass-dark" style="left:60px;top:1228px;width:880px;height:226px;border-radius:34px;padding:24px 30px 0">
  <div id="srow" style="display:flex;justify-content:space-between;gap:16px;white-space:nowrap" class="mono">
    <span style="font-size:17px;color:rgba(255,255,255,.62)">${H.esc(V.started)}</span>
    <span style="font-size:17px;color:#fff">${H.esc(V.today)} · <b style="color:${MAG}">${H.esc(V.day)}</b></span>
    <span style="font-size:17px;color:rgba(255,255,255,.62)"><b id="togo" style="font-weight:500">${H.esc(togo(V))}</b> ${H.esc(V.left)}</span></div>
  ${grid(V)}</div>`,
    anim(tl, V) {
      const q = (id) => document.getElementById(id);
      fit(q("kick"), 900);
      // the big row is one line: shrink DAY + number and the "/total" together if wider than the safe area
      const row = q("dayrow"), r = document.createRange(); r.selectNodeContents(row); const w = r.getBoundingClientRect().width;
      if (w > 900) for (const el of [q("daybig"), q("of")]) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * 900 / w) + "px";
      const srow = q("srow"); if (srow.scrollWidth > 820) srow.querySelectorAll("span").forEach((s) => { s.style.fontSize = (17 * 820 / srow.scrollWidth) + "px"; });
      const day = num(V.day), total = num(V.total), n = q("n47"), g = q("togo"), c = { n: 0, g: total ?? 0 };
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#dayw .ci", { yPercent: -130, rotation: (i) => [-12, 10, -8][i % 3], scale: 1.6, opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .06 }, 0)
        .from("#n47", { scale: 0, rotation: -12, duration: .6, ease: "back.out(2.2)", transformOrigin: "50% 80%" }, .2);
      if (day !== null) tl.to(c, { n: day, duration: .95, ease: "power3.out", onUpdate: () => { n.textContent = Math.round(c.n); } }, .2);
      tl.fromTo("#n47", { scale: 1 }, { scale: 1.12, duration: .12, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, 1.12)
        .from("#of", { x: 160, rotation: 14, opacity: 0, duration: .75, ease: "elastic.out(1,.5)" }, .42)
        .fromTo("#panel", { clipPath: "inset(0 50% 0 50% round 34px)" }, { clipPath: "inset(0 0% 0 0% round 34px)", duration: .5, ease: "power3.out" }, .5)
        .from("#panel", { y: 120, rotation: -4, duration: .65, ease: "back.out(2)" }, .5)
        .fromTo("#srow > span", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .35, ease: "steps(14)", stagger: .1 }, .8)
        .from(".c.dim", { opacity: 0, duration: .25, stagger: .004 }, .78)
        .from(".c.lit", { scale: 0, duration: .3, ease: "back.out(3)", stagger: .012 }, .85);
      if (day !== null && total !== null) tl.to(c, { g: Math.max(0, total - day), duration: .6, ease: "power2.out", onUpdate: () => { g.textContent = Math.round(c.g); } }, .85);
      tl.from(".c.today", { scale: 0, rotation: 45, duration: .6, ease: "elastic.out(1,.4)" }, 1.42)
        .fromTo(".ring", { scale: .6, opacity: 1 }, { scale: 1.9, opacity: 0, duration: .7, repeat: 1, ease: "power1.out" }, 1.5);
    },
  });
})();
