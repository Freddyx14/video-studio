/* checklist_notebook: BEFORE YOU HIT slams in letter by letter behind the head and a lime serif "post." springs up under it;
   under the face a torn ruled notebook sheet flies up, marker boxes pop, three items get ticked and the last one is
   highlighted in lime. Original work. */
(function () {
  const LIME = "#C8F53C";
  const BOX = `<path class="box" d="M6 8 C18 6 34 7 47 6 C48 20 47 34 48 47 C34 48 19 47 7 48 C6 35 7 21 6 8Z" fill="none" stroke="#1E2640" stroke-width="3.2" stroke-linejoin="round"/>`;
  const TICK = `<path class="tick" d="M12 27 L24 40 L58 -4" fill="none" stroke="#1E2640" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="80"/>`;
  const item = (H, text, done, hl) => `<div style="display:flex;align-items:center;gap:14px;height:90px;min-width:0">
    <svg width="50" height="50" viewBox="0 0 54 54" style="flex:none;overflow:visible">${BOX}${done ? TICK : ""}</svg>
    <span class="hand ${done ? "ck-done" : "ck-todo"}" style="position:relative;z-index:0;display:inline-block;font-weight:700;font-size:44px;white-space:nowrap;padding:0 6px">${hl ? '<i class="hl"></i>' : ""}${H.esc(text)}</span></div>`;
  /* shrink a one-line element whose text is wider than max px (long options), keeping the design's size otherwise */
  const fit = (el, max) => {
    if (!el) return; const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w) + "px";
  };

  StageWeb.define("checklist_notebook", {
    duration: 3.4,
    frontTop: 1200,
    css: `.ck-done{color:#1E2640}.ck-todo{color:rgba(30,38,64,.55)}
.hl{position:absolute;left:-8px;right:-8px;top:14%;bottom:8%;z-index:-1;border-radius:6px;transform-origin:left;
  background:linear-gradient(100deg,rgba(200,245,60,.25),rgba(200,245,60,.9) 6%,rgba(200,245,60,.8) 94%,rgba(200,245,60,.25))}`,
    defaults: {
      kicker: "PRE-POST CHECK", count: "4 ITEMS", line: "BEFORE YOU HIT", word: "post.",
      item1: "Hook in 1 second", item2: "Captions checked", item3: "Cover picked", item4: "Post at 7 pm",
      date: "12.07", done: "3 / 4 DONE",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(18,22,10,.62) 0%,rgba(18,22,10,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;font-size:24px;color:rgba(255,252,240,.92);display:flex;justify-content:center;gap:14px;align-items:center">
  <svg width="26" height="26" viewBox="0 0 26 26"><rect x="2" y="2" width="22" height="22" rx="6" fill="none" stroke="${LIME}" stroke-width="3"/><path d="M7 13l4 4 8-9" fill="none" stroke="${LIME}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
  ${H.esc(V.kicker)} <span style="opacity:.45">/</span> ${H.esc(V.count)}</div>
<div id="l1" class="abs cond sc" style="left:0;width:1080px;top:286px;text-align:center;font-size:146px;color:#FFFDF4;white-space:nowrap;filter:drop-shadow(0 12px 30px rgba(10,20,0,.35))">${H.esc(V.line)}</div>
<div id="post" class="abs serif" style="left:0;width:1080px;top:356px;text-align:center;font-weight:700;font-size:196px;line-height:1;letter-spacing:-.035em;color:${LIME};white-space:nowrap;
  filter:drop-shadow(0 0 30px rgba(200,245,60,.35)) drop-shadow(0 10px 24px rgba(10,20,0,.45))">${H.esc(V.word)}</div>`,
    front: (V, H) => `
<div id="sheet" class="abs" style="left:60px;top:1210px;width:880px;height:262px;transform:rotate(-1.6deg);filter:drop-shadow(0 26px 34px rgba(10,12,4,.5))">
  <div style="position:absolute;inset:0;background:
      linear-gradient(90deg,transparent 84px,rgba(226,82,82,.55) 84px 87px,transparent 87px),
      repeating-linear-gradient(180deg,transparent 0 69px,rgba(70,110,190,.28) 69px 71px,transparent 71px 90px),
      linear-gradient(180deg,#FDFCF6,#F4F1E6);background-position:0 0,0 6px,0 0;
    -webkit-mask:linear-gradient(#000,#000) 0 14px/100% 100% no-repeat,radial-gradient(9px 9px at 50% 100%,#000 98%,#0000) 0 0/19px 15px repeat-x;
    mask:linear-gradient(#000,#000) 0 14px/100% 100% no-repeat,radial-gradient(9px 9px at 50% 100%,#000 98%,#0000) 0 0/19px 15px repeat-x"></div>
  <div id="ckdate" class="mono" style="position:absolute;left:24px;top:46px;font-size:15px;color:rgba(226,82,82,.8);writing-mode:vertical-rl;transform:rotate(180deg);letter-spacing:.22em;white-space:nowrap">${H.esc(V.date)}</div>
  <div style="position:absolute;left:104px;top:32px;right:18px;display:grid;grid-template-columns:1fr 1fr;column-gap:14px">
    ${item(H, V.item1, true)}${item(H, V.item2, true)}${item(H, V.item3, true)}${item(H, V.item4, false, true)}
  </div>
  <div id="done" class="mono" style="position:absolute;right:28px;bottom:14px;font-size:16px;color:rgba(30,38,64,.55);white-space:nowrap">${H.esc(V.done)}</div>
  <div id="tape" style="position:absolute;left:640px;top:-10px;width:170px;height:46px;background:rgba(200,245,60,.66);transform:rotate(3deg);
    box-shadow:0 2px 6px rgba(0,0,0,.12);-webkit-mask:linear-gradient(90deg,#0000 0,#000 4px calc(100% - 4px),#0000)"></div>
</div>`,
    anim(tl) {
      fit(document.getElementById("l1"), 940);
      fit(document.getElementById("post"), 900);
      document.querySelectorAll("#sheet .hand").forEach((el) => fit(el, 290));
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#l1 .ci", { yPercent: -130, rotation: (i) => (i % 2 ? 11 : -11), scale: 1.6, opacity: 0, duration: .5, ease: "back.out(2.7)", stagger: .035 }, 0)
        .from("#post", { scale: 0, rotation: -18, opacity: 0, duration: .8, ease: "elastic.out(1,.45)", transformOrigin: "50% 75%" }, .42)
        .from("#sheet", { y: 900, rotation: 14, duration: .75, ease: "back.out(1.5)" }, .5)
        .from("#sheet .box", { scale: 0, transformOrigin: "50% 50%", duration: .3, ease: "back.out(4)", stagger: .08 }, .88)
        .from("#tape", { scale: 2.4, opacity: 0, rotation: "+=30", duration: .32, ease: "back.out(3)" }, .98)
        .fromTo("#sheet .hand", { clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0% -20% 0)", duration: .3, ease: "power1.inOut", stagger: .1 }, .95)
        .fromTo("#sheet .tick", { strokeDashoffset: 80 }, { strokeDashoffset: 0, duration: .22, ease: "power2.in", stagger: .16 }, 1.18)
        .from("#sheet .hl", { scaleX: 0, duration: .35, ease: "power3.out" }, 1.62)
        .fromTo("#done", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .3, ease: "steps(12)" }, 1.55)
        .fromTo("#ckdate", { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: .3, ease: "steps(8)" }, 1.0)
        .fromTo("#sheet", { y: 0 }, { y: -8, duration: .06, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, 1.36);
    },
  });
})();
