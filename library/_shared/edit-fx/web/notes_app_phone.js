/* notes_app_phone: a phone note blown up into a white wall behind the head, its title typed on with a blinking cursor and
   the second word popping in yellow serif; under the face a checklist card drops in and three rows get ticked. Original work. */
(function () {
  const Y = "#E5A800";
  const CHECK = `<svg class="tick" width="54" height="54" viewBox="0 0 58 58" style="flex:none"><circle cx="29" cy="29" r="27" fill="${Y}"/>`
    + `<path class="tp" d="M17 30 l8 8 l16 -17" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="40"/></svg>`;
  // one span per letter, so the title types on; the second word in yellow serif
  const letter = (c, y) => `<span class="tc${y ? " y" : ""}" style="display:inline-block;${y ? `font-family:Fraunces;font-style:italic;font-weight:600;color:${Y};letter-spacing:-.03em` : ""}">${StageWeb.H.esc(c)}</span>`;
  // one span per letter, so the title types on (each word kept whole on its line); the accent words in yellow serif
  const typed = (s, y) => String(s ?? "").split(/\s+/).filter(Boolean).map((w) => `<span style="white-space:nowrap">${[...w].map((c) => letter(c, y)).join("")}</span>`).join(" ");
  const row = (H, i, t, s) => `<div class="row" style="display:flex;align-items:center;gap:26px;height:68px${i ? ";border-top:2px solid rgba(0,0,0,.07)" : ""}">${CHECK}
    <span class="rt" style="display:inline-block;font-weight:600;font-size:44px;letter-spacing:-.025em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0">${H.esc(t)}</span><span class="mono rs" style="margin-left:auto;flex:none;font-size:18px;color:#B0ABA0">${H.esc(s)}</span></div>`;

  StageWeb.define("notes_app_phone", {
    duration: 3.4,
    frontTop: 1218,
    defaults: {
      app: "Notes", stamp: "7 DECEMBER 2026 AT 23:14", title: "Stop", accent: "worrying",
      item1: "Perfect lighting", item2: "Posting every day", item3: "The algorithm",
      date1: "JAN", date2: "MAY", date3: "NOV",
    },
    grade: () => `<div class="full" style="background:rgba(10,8,6,.16)"></div><div class="full low" style="opacity:.6"></div>`,
    behind: (V, H) => `
<div id="sheet" class="abs" style="left:60px;top:246px;width:880px;height:940px;border-radius:56px;background:linear-gradient(180deg,#FFFEFA,#F7F3EA);
  box-shadow:0 50px 100px rgba(10,8,4,.42),0 0 0 2px rgba(255,255,255,.7) inset;transform-origin:50% 30%">
  <div id="nhead" style="position:absolute;left:36px;right:36px;top:30px;display:flex;justify-content:space-between;align-items:center">
    <div style="display:flex;align-items:center;gap:10px;color:${Y};font-weight:500;font-size:38px;white-space:nowrap">
      <svg width="26" height="42" viewBox="0 0 30 48"><path d="M24 4 L6 24 L24 44" fill="none" stroke="${Y}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>${H.esc(V.app)}</div>
    <div style="display:flex;gap:30px">
      <svg width="42" height="48" viewBox="0 0 48 54"><path d="M14 20 H8 V50 H40 V20 H34 M24 34 V4 M14 13 L24 3 L34 13" fill="none" stroke="${Y}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <svg width="48" height="48" viewBox="0 0 54 54"><circle cx="27" cy="27" r="24" fill="none" stroke="${Y}" stroke-width="5"/><circle cx="16" cy="27" r="4" fill="${Y}"/><circle cx="27" cy="27" r="4" fill="${Y}"/><circle cx="38" cy="27" r="4" fill="${Y}"/></svg></div></div>
  <div id="stamp" class="mono" style="position:absolute;left:0;width:100%;top:100px;text-align:center;font-size:20px;letter-spacing:.08em;color:#9A968E">${H.esc(V.stamp)}</div>
  <div id="ntitle" style="position:absolute;left:52px;top:136px;width:800px;font-weight:800;font-size:116px;line-height:1;letter-spacing:-.05em;color:#141414">${typed(V.title)} ${typed(V.accent, true)}<i id="cursor" style="display:inline-block;width:8px;height:96px;background:${Y};margin-left:10px;vertical-align:-12px;border-radius:4px"></i></div>
</div>`,
    front: (V, H) => `<div id="list" class="abs" style="left:60px;top:1218px;width:880px;padding:20px 36px;border-radius:40px;background:linear-gradient(180deg,rgba(255,254,250,.97),rgba(247,243,234,.95));
  box-shadow:0 30px 60px rgba(20,14,6,.38);color:#141414">
${row(H, 0, V.item1, V.date1)}${row(H, 1, V.item2, V.date2)}${row(H, 2, V.item3, V.date3)}</div>`,
    anim(tl, V) {
      const tcs = document.querySelectorAll("#ntitle .tc");
      // the title shrinks if it would run past three lines of the note
      const nt = document.getElementById("ntitle"); if (nt.scrollHeight > 360) gsap.set(nt, { fontSize: Math.max(56, Math.floor(116 * Math.sqrt(360 / nt.scrollHeight))) });
      const first = [...tcs].findIndex((e) => e.classList.contains("y")), at = .45 + Math.max(0, first) * .032;
      tl.fromTo("#sheet", { scale: .55, y: 220, rotation: -6, opacity: 0 }, { scale: 1, y: 0, rotation: 0, opacity: 1, duration: .7, ease: "back.out(1.7)" }, 0)
        .from("#nhead", { y: -40, opacity: 0, duration: .4, ease: "back.out(2.4)" }, .3)
        .fromTo("#stamp", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .4, ease: "steps(16)" }, .38)
        .from(tcs, { display: "none", duration: .01, stagger: .032 }, .45)
        .from("#ntitle .y", { yPercent: 60, scale: 1.5, duration: .4, ease: "back.out(3)", stagger: .032 }, at)
        .fromTo("#cursor", { opacity: 1 }, { opacity: 0, duration: .01, repeat: 9, yoyo: true, repeatDelay: .22, immediateRender: false }, 1.15)
        .from("#list", { scaleY: 0, y: 80, transformOrigin: "50% 0%", duration: .55, ease: "back.out(1.8)" }, .7)
        .from(".row .tick", { scale: 0, rotation: -90, transformOrigin: "50% 50%", duration: .45, ease: "back.out(3.5)", stagger: .17 }, 1.0)
        .fromTo(".tp", { strokeDashoffset: 40 }, { strokeDashoffset: 0, duration: .25, ease: "power2.out", stagger: .17 }, 1.2)
        .from(".rt", { x: -60, opacity: 0, duration: .4, ease: "back.out(2.4)", stagger: .17 }, 1.02)
        .fromTo(".rs", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .2, ease: "steps(4)", stagger: .17 }, 1.2);
    },
  });
})();
