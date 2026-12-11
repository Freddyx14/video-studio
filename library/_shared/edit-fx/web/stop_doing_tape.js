/* stop_doing_tape: a yellow STOP DOING THIS caution tape and a black-and-yellow hazard band snap across behind the head from
   opposite sides and shake the frame; under the face the habit lands in big quotes, its first words in yellow serif, over
   a crawling hazard bar. Original work. */
(function () {
  const YEL = "#FFD60A";
  const fit = (el, max) => {
    if (!el) return; const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w) + "px";
  };
  const SQ = `<span style="margin:0 34px;font-size:.45em;vertical-align:.55em">&#9632;</span>`;

  StageWeb.define("stop_doing_tape", {
    duration: 3.4,
    frontTop: 1220,
    defaults: {
      tape: "STOP DOING THIS", kicker: "HABIT Nº 03", note: "IT'S COSTING YOU",
      sub: "STOP OPENING WITH", quote: "Hey guys,", rest: "so…",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(14,14,12,.62) 0%,rgba(14,14,12,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => {
      const p = `<span style="word-spacing:.14em">${H.esc(V.tape)}</span>`;
      return `
<div id="haz" class="abs" style="left:-120px;top:478px;width:1320px;height:104px;transform:rotate(7deg);
  background:repeating-linear-gradient(-45deg,#14130F 0 44px,${YEL} 44px 88px);box-shadow:0 18px 30px rgba(0,0,0,.4)"></div>
<div id="tape" class="abs" style="left:-120px;top:302px;width:1320px;height:190px;transform:rotate(-6deg);background:linear-gradient(180deg,#FFE03A,${YEL} 60%,#F2C400);
  box-shadow:0 20px 36px rgba(0,0,0,.45),inset 0 3px 0 rgba(255,255,255,.45),inset 0 -3px 0 rgba(0,0,0,.12);overflow:hidden">
  <div style="position:absolute;left:0;right:0;top:12px;height:5px;background:#14130F"></div><div style="position:absolute;left:0;right:0;bottom:12px;height:5px;background:#14130F"></div>
  <div id="ttxt" class="cond" style="position:absolute;left:50%;top:38px;transform:translateX(-50%);white-space:nowrap;font-size:126px;color:#14130F">${p}${SQ}${p}${SQ}${p}${SQ}${p}</div></div>
<div id="kick" class="abs mono" style="left:64px;top:250px;font-size:24px;color:rgba(255,250,230,.94);display:flex;gap:16px;align-items:center;white-space:nowrap">
  <i style="width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:16px solid ${YEL}"></i>${H.esc(V.kicker)} <span style="opacity:.45">/</span> ${H.esc(V.note)}</div>`;
    },
    front: (V, H) => `
<div id="scrim" class="abs" style="left:0;top:1170px;width:1080px;height:420px;background:linear-gradient(180deg,rgba(12,12,10,0) 0%,rgba(12,12,10,.5) 26%,rgba(12,12,10,.55) 66%,rgba(12,12,10,0) 100%)"></div>
<div class="abs" style="left:64px;top:1226px;width:876px">
  <div id="stopw" class="mono" style="font-size:21px;color:${YEL};white-space:nowrap">${H.esc(V.sub)}</div>
  <div id="quote" class="shadowtext sw" style="margin-top:10px;font-weight:700;font-size:100px;line-height:1;letter-spacing:-.04em;white-space:nowrap">
    <em id="hey" data-keep class="serif" style="display:inline-block;font-weight:700;color:${YEL}">“${H.esc(V.quote)}</em> ${H.esc(V.rest)}”</div>
  <div id="bar" style="margin-top:28px;height:22px;border-radius:4px;background:repeating-linear-gradient(-45deg,#14130F 0 16px,${YEL} 16px 32px);box-shadow:0 8px 18px rgba(0,0,0,.35)"></div></div>`,
    anim(tl) {
      fit(document.getElementById("kick"), 870);
      fit(document.getElementById("stopw"), 870);
      fit(document.getElementById("quote"), 870);
      tl.from("#tape", { x: -1500, duration: .5, ease: "back.out(1.25)" }, 0)
        .from("#haz", { x: 1500, duration: .5, ease: "back.out(1.25)" }, .12)
        .fromTo("#ttxt", { x: 520 }, { x: -40, duration: 2.2, ease: "power2.out" }, 0)
        .fromTo("#tape", { scaleY: 1 }, { scaleY: 1.16, duration: .08, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, .42)
        .fromTo("#behind", { y: 0 }, { y: 12, duration: .05, yoyo: true, repeat: 3, ease: "none", immediateRender: false }, .55)
        .fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, .3)
        .fromTo("#scrim", { opacity: 0 }, { opacity: 1, duration: .4 }, .45)
        .fromTo("#stopw", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, .6)
        .from("#hey", { scale: 0, rotation: -16, opacity: 0, duration: .75, ease: "elastic.out(1,.45)", transformOrigin: "20% 70%" }, .75)
        .from("#quote .wi", { yPercent: 125, rotation: 8, duration: .5, ease: "back.out(2.4)", stagger: .08 }, 1.0)
        .from("#bar", { scaleX: 0, transformOrigin: "0% 50%", duration: .55, ease: "back.out(1.6)" }, 1.12)
        .fromTo("#bar", { backgroundPosition: "0px 0px" }, { backgroundPosition: "92px 0px", duration: 2, ease: "none" }, 1.12);
    },
  });
})();
