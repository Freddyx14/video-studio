/* pros_cons_split: WORKING FROM + a springing cyan serif "home" behind the head, flanked by a giant + and − that spin in
   from the sides; under the face a frosted two-column ledger opens from the middle, rows slide in from both sides and
   the pro / con counts tick up. Original work. */
(function () {
  const CY = "#2EC5F0";
  const fitFont = (el, max) => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w).toFixed(1) + "px";
  };
  const fitBox = (el, max, origin) => { if (el && el.offsetWidth > max) gsap.set(el, { scale: max / el.offsetWidth, transformOrigin: origin || "50% 0%" }); };
  const has = (t) => String(t ?? "").trim() !== "";
  const pros = (V) => [V.pro1, V.pro2, V.pro3].filter(has);
  const cons = (V) => [V.con1, V.con2, V.con3].filter(has);

  function row(t, plus, id, H) {
    const ic = plus
      ? `<svg class="ic" width="34" height="34" viewBox="0 0 34 34" style="flex:none"><circle cx="17" cy="17" r="16" fill="${CY}"/><path d="M17 9v16M9 17h16" stroke="#06202A" stroke-width="4" stroke-linecap="round"/></svg>`
      : `<svg class="ic" width="34" height="34" viewBox="0 0 34 34" style="flex:none"><circle cx="17" cy="17" r="15" fill="none" stroke="#1A1E24" stroke-width="3"/><path d="M10 17h14" stroke="#1A1E24" stroke-width="4" stroke-linecap="round"/></svg>`;
    return `<div class="row" id="${id}" style="display:flex;align-items:center;gap:14px;height:52px">${ic}<span class="rtx" style="font-weight:600;font-size:31px;letter-spacing:-.02em;color:#141820;white-space:nowrap">${H.esc(t)}</span></div>`;
  }

  StageWeb.define("pros_cons_split", {
    duration: 3.4,
    frontTop: 1214,
    defaults: {
      kicker: "HONEST TAKE", tag: "6 MONTHS IN", title: "WORKING FROM", accent: "home", pros: "PROS", cons: "CONS",
      pro1: "No commute", pro2: "Deep-focus mornings", pro3: "Lunch at home", con1: "Blurry boundaries", con2: "Fewer hallway ideas", con3: "",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(6,20,28,.62) 0%,rgba(6,20,28,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;text-align:center;font-size:24px;color:rgba(242,251,255,.9);white-space:nowrap">${H.esc(V.kicker)} <span style="opacity:.45">·</span> ${H.esc(V.tag)}</div>
<div id="h1" class="abs" style="left:0;width:1080px;top:292px;display:flex;justify-content:center;filter:drop-shadow(0 12px 30px rgba(0,20,30,.4))">
  <span id="h1f" style="display:inline-block;white-space:nowrap"><span class="cond" style="font-size:124px;color:#F2FBFF">${H.letters(V.title)}</span><em id="home" class="serif" style="display:inline-block;margin-left:14px;font-weight:700;font-size:132px;letter-spacing:-.04em;color:${CY};line-height:.86;
  filter:drop-shadow(0 0 30px rgba(46,197,240,.45))">${H.esc(V.accent)}</em></span></div>
<svg id="plus" class="abs" style="left:70px;top:448px;overflow:visible" width="150" height="150" viewBox="0 0 150 150">
  <rect class="pv" x="56" y="0" width="38" height="150" rx="19" fill="${CY}"/><rect class="ph" x="0" y="56" width="150" height="38" rx="19" fill="${CY}"/></svg>
<svg id="minus" class="abs" style="left:860px;top:448px;overflow:visible" width="150" height="150" viewBox="0 0 150 150">
  <rect class="mh" x="0" y="56" width="150" height="38" rx="19" fill="#F2FBFF"/></svg>`,
    front: (V, H) => {
      const P = pros(V), C = cons(V);
      return `<div id="ledger" class="abs glass" style="left:60px;top:1214px;width:880px;min-height:272px;border-radius:40px;padding:22px 32px;display:flex">
  <div id="colp" style="flex:1.1;min-width:0;padding-right:24px">
    <div style="display:flex;align-items:baseline;justify-content:space-between"><span class="mono lh" style="font-size:18px;color:#0C7FA3;font-weight:600">${H.esc(V.pros)}</span><span class="cond" style="display:inline-block;font-size:54px;color:#0C7FA3" id="sp">0</span></div>
    ${P.map((t, i) => row(t, true, "rp" + i, H)).join("")}</div>
  <div id="mid" style="width:3px;background:linear-gradient(180deg,transparent,rgba(20,24,32,.3),transparent)"></div>
  <div id="colc" style="flex:1;min-width:0;padding-left:28px">
    <div style="display:flex;align-items:baseline;justify-content:space-between"><span class="mono lh" style="font-size:18px;color:rgba(20,24,32,.6);font-weight:600">${H.esc(V.cons)}</span><span class="cond" style="display:inline-block;font-size:54px;color:rgba(20,24,32,.7)" id="sc">0</span></div>
    ${C.map((t, i) => row(t, false, "rc" + i, H)).join("")}</div>
</div>`;
    },
    anim(tl, V) {
      fitBox(document.getElementById("h1f"), 940);
      fitFont(document.getElementById("kick"), 860);
      document.querySelectorAll(".rtx").forEach((el) => fitFont(el, el.parentElement.parentElement.clientWidth - (el.closest("#colp") ? 24 : 28) - 48));
      const np = pros(V).length, nc = cons(V).length, c = { p: 0, n: 0 };
      // rows alternate pro, con, pro, con... so they slide in from both sides in turn
      const order = [];
      for (let i = 0; i < 3; i++) { const a = document.getElementById("rp" + i), b = document.getElementById("rc" + i); if (a) order.push(a); if (b) order.push(b); }
      const sp = document.getElementById("sp"), sc = document.getElementById("sc");
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#h1 .ch", { yPercent: -130, rotation: (i) => i % 2 ? 10 : -10, scale: 1.5, opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .03 }, 0)
        .from("#home", { scale: 0, rotation: -16, opacity: 0, duration: .8, ease: "elastic.out(1,.45)", transformOrigin: "50% 70%" }, .35)
        .from("#plus", { x: -320, rotation: -200, transformOrigin: "50% 50%", duration: .7, ease: "back.out(1.7)" }, .3)
        .from("#minus", { x: 320, rotation: 200, transformOrigin: "50% 50%", duration: .7, ease: "back.out(1.7)" }, .38)
        .from(".pv", { scaleY: 0, transformOrigin: "50% 50%", duration: .4, ease: "back.out(3)" }, .55)
        .fromTo("#plus,#minus", { scale: 1 }, { scale: 1.15, transformOrigin: "50% 50%", duration: .12, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, 1.0)
        .fromTo("#ledger", { clipPath: "inset(0 50% 0 50% round 40px)" }, { clipPath: "inset(0 0% 0 0% round 40px)", duration: .6, ease: "power3.out" }, .55)
        .from("#ledger", { y: 110, rotation: -3, duration: .65, ease: "back.out(2)" }, .55)
        .from("#mid", { scaleY: 0, duration: .4, ease: "back.out(2)" }, .6)
        .fromTo(".lh", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .3, ease: "steps(8)", stagger: .1 }, .85)
        .from(order, { x: (i) => order[i].id.startsWith("rc") ? 60 : -60, opacity: 0, duration: .4, ease: "back.out(2.6)", stagger: .1 }, .95)
        .from(order.map((r) => r.querySelector(".ic")), { scale: 0, rotation: -120, transformOrigin: "50% 50%", duration: .4, ease: "back.out(4)", stagger: .1 }, .98)
        .fromTo(c, { p: 0, n: 0 }, { p: np, n: nc, duration: .6, ease: "power2.out", onUpdate: () => { sp.textContent = Math.round(c.p); sc.textContent = Math.round(c.n); } }, 1.0)
        .fromTo("#sp,#sc", { scale: 1 }, { scale: 1.35, duration: .14, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, 1.6);
    },
  });
})();
