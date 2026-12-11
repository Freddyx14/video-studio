/* newsletter_airmail: SUNDAY rises letter by letter behind the head and a sage serif "letters" writes on across it; under the
   face an airmail envelope flies up, the subject line rises, a perforated stamp slams on and a postmark draws over it.
   Original work. */
(function () {
  const SAGE = "#B4E6BE", S = "#8FBF9A";
  const fit = (el, max) => {
    if (!el) return; const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w) + "px";
  };

  StageWeb.define("newsletter_airmail", {
    duration: 3.4,
    frontTop: 1210,
    defaults: {
      kicker: "THE NEWSLETTER", issue: "ISSUE 52", word: "SUNDAY", accent: "letters",
      to: "TO · EVERY INBOX ON THE LIST", title: "Things I noticed", when: "SUNDAYS · 7 AM · 4 MIN READ",
      stamp: "52", stampLabel: "SUNDAY POST",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(24,26,22,.62) 0%,rgba(24,26,22,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;text-align:center;font-size:24px;color:rgba(246,250,244,.92);white-space:nowrap">${H.esc(V.kicker)} <span style="opacity:.45">·</span> ${H.esc(V.issue)}</div>
<div id="sunw" class="abs cond sc" style="left:0;width:1080px;top:284px;text-align:center;font-size:282px;white-space:nowrap;color:#F3F7F1;filter:drop-shadow(0 14px 32px rgba(10,24,14,.45))">${H.esc(V.word)}</div>
<div id="letters" class="abs serif" style="left:560px;top:378px;font-size:148px;font-weight:600;line-height:1;letter-spacing:-.02em;white-space:nowrap;color:${SAGE};
  text-shadow:0 0 2px #10261A,0 0 3px #10261A,0 0 6px rgba(16,38,26,.9),0 8px 26px rgba(6,24,12,.75)">${H.esc(V.accent)}</div>`,
    front: (V, H) => `
<div id="env" class="abs" style="left:60px;top:1218px;width:880px;height:230px;transform:rotate(1.4deg);filter:drop-shadow(0 26px 36px rgba(0,0,0,.45))">
  <div style="position:absolute;inset:0;border-radius:10px;background:repeating-linear-gradient(135deg,${S} 0 26px,#F6F1E6 26px 44px,#2F4A38 44px 70px,#F6F1E6 70px 88px)"></div>
  <div style="position:absolute;inset:14px;border-radius:4px;background:linear-gradient(180deg,#FBF7EE,#F1EADC)"></div>
  <div style="position:absolute;left:48px;top:42px;color:#22302A">
    <div id="to" class="mono" style="font-size:16px;color:rgba(34,48,42,.55);white-space:nowrap">${H.esc(V.to)}</div>
    <div id="nltitle" class="serif sw" style="font-size:60px;font-weight:500;margin-top:10px;letter-spacing:-.02em;white-space:nowrap">${H.esc(V.title)}</div>
    <div id="when" class="mono" style="font-size:16px;color:rgba(34,48,42,.55);margin-top:14px;white-space:nowrap">${H.esc(V.when)}</div></div>
  <div id="stamp" style="position:absolute;right:40px;top:36px;width:128px;height:158px;background:#F6F1E6;transform:rotate(-4deg);
    -webkit-mask:linear-gradient(#000,#000) 8px 8px/calc(100% - 16px) calc(100% - 16px) no-repeat,radial-gradient(circle 5px at 8px 8px,#0000 98%,#000) 0 0/16px 16px;mask:linear-gradient(#000,#000) 8px 8px/calc(100% - 16px) calc(100% - 16px) no-repeat,radial-gradient(circle 5px at 8px 8px,#0000 98%,#000) 0 0/16px 16px">
    <div style="position:absolute;inset:10px;background:${S};display:flex;flex-direction:column;align-items:center;justify-content:center;color:#1C2E22;overflow:hidden">
      <div id="stampn" class="cond" style="font-size:80px;white-space:nowrap">${H.esc(V.stamp)}</div><div id="stampl" class="mono" style="font-size:12px;margin-top:4px;white-space:nowrap;letter-spacing:.12em">${H.esc(V.stampLabel)}</div></div></div>
  <svg id="pm" style="position:absolute;left:510px;top:58px;overflow:visible" width="200" height="110" viewBox="0 0 200 110">
    <circle class="pmc" cx="160" cy="55" r="46" fill="none" stroke="rgba(34,48,42,.45)" stroke-width="3" stroke-dasharray="300" transform="rotate(-90 160 55)"/>
    <circle class="pmc" cx="160" cy="55" r="36" fill="none" stroke="rgba(34,48,42,.3)" stroke-width="2" stroke-dasharray="300" transform="rotate(-90 160 55)"/>
    <path class="pmw" d="M0 36 q 15 -10 30 0 t 30 0 t 30 0 t 30 0" fill="none" stroke="rgba(34,48,42,.4)" stroke-width="3" stroke-dasharray="150"/>
    <path class="pmw" d="M0 55 q 15 -10 30 0 t 30 0 t 30 0 t 30 0" fill="none" stroke="rgba(34,48,42,.4)" stroke-width="3" stroke-dasharray="150"/>
    <path class="pmw" d="M0 74 q 15 -10 30 0 t 30 0 t 30 0 t 30 0" fill="none" stroke="rgba(34,48,42,.4)" stroke-width="3" stroke-dasharray="150"/></svg>
</div>`,
    anim(tl) {
      const q = (id) => document.getElementById(id);
      fit(q("sunw"), 940); fit(q("letters"), 400); fit(q("kick"), 860);
      fit(q("to"), 560); fit(q("nltitle"), 450); fit(q("when"), 560);
      fit(q("stampn"), 96); fit(q("stampl"), 100);
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#sunw .ci", { yPercent: 120, scaleY: 1.7, opacity: 0, duration: .55, ease: "back.out(2.6)", stagger: .055, transformOrigin: "50% 100%" }, 0)
        .fromTo("#letters", { clipPath: "inset(-30% 100% -30% 0)" }, { clipPath: "inset(-30% -5% -30% 0)", duration: .6, ease: "power2.inOut" }, .42)
        .from("#letters", { rotation: -10, scale: .6, duration: .85, ease: "elastic.out(1,.5)", transformOrigin: "0% 80%" }, .42)
        .from("#env", { y: 900, rotation: -12, duration: .75, ease: "back.out(1.6)" }, .5)
        .fromTo("#to", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, .92)
        .from("#env .wi", { yPercent: 120, rotation: 6, duration: .45, ease: "back.out(2.4)", stagger: .08 }, 1.0)
        .fromTo("#when", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 1.18)
        .from("#stamp", { scale: 2.6, rotation: -40, opacity: 0, duration: .45, ease: "back.out(2.2)" }, 1.08)
        .fromTo("#pm .pmc", { strokeDashoffset: 300 }, { strokeDashoffset: 0, duration: .3, ease: "power2.out", stagger: .05 }, 1.44)
        .fromTo("#pm .pmw", { strokeDashoffset: 150 }, { strokeDashoffset: 0, duration: .28, ease: "power2.out", stagger: .05 }, 1.5)
        .fromTo("#env", { x: 0 }, { x: 9, duration: .04, yoyo: true, repeat: 3, ease: "none", immediateRender: false }, 1.44);
    },
  });
})();
