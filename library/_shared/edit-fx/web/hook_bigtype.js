/* hook_bigtype: a two-line headline (NOBODY / TELLS YOU) slams in letter by letter behind the head; under the face the
   payoff rises word by word, its last words land in pink with a hand-drawn underline and a timing bar types on.
   Original work. */
(function () {
  const PINK = "#FF8FB8";
  /* shrink an element's text (and every font size inside it) until its content is at most max px wide */
  const fit = (el, max) => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width; if (w <= max) return;
    const k = max / w, ns = [el, ...el.querySelectorAll("*")], fs = ns.map((n) => parseFloat(getComputedStyle(n).fontSize));
    ns.forEach((n, i) => { n.style.fontSize = fs[i] * k + "px"; });
  };
  StageWeb.define("hook_bigtype", {
    duration: 3.4,
    frontTop: 1222,
    defaults: { kicker: "EP. 04", sub: "CREATOR NOTES", line1: "NOBODY", line2: "TELLS YOU", setup: "It's not the algorithm.", payoff: "It's your", accent: "first second.", note: "0.0 – 1.0 S DECIDES IT" },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(30,16,24,.62) 0%,rgba(30,16,24,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:64px;top:250px;font-size:24px;color:rgba(255,248,238,.92);display:flex;gap:16px;align-items:center;white-space:nowrap">
  <i id="kdot" style="width:14px;height:14px;border-radius:50%;background:${PINK};box-shadow:0 0 16px ${PINK}"></i>${H.esc(V.kicker)} <span style="opacity:.45">/</span> ${H.esc(V.sub)}</div>
<div id="title" class="abs cond" style="left:0;width:1080px;top:292px;text-align:center;font-size:172px;line-height:.86;filter:drop-shadow(0 12px 30px rgba(40,10,24,.4))">
  <div id="l1" style="color:#FFFFFF;white-space:nowrap">${H.letters(V.line1)}</div>
  <div id="l2" style="color:#FFE3EE;white-space:nowrap">${H.letters(V.line2)}</div></div>`,
    front: (V, H) => `
<div id="band" class="abs" style="left:0;top:1160px;width:1080px;height:430px;background:linear-gradient(180deg,rgba(20,10,16,0) 0%,rgba(20,10,16,.5) 24%,rgba(20,10,16,.58) 64%,rgba(20,10,16,0) 100%)"></div>
<div class="abs" style="left:64px;top:1222px;width:872px">
  <div id="p1" class="shadowtext sw" style="font-weight:600;font-size:60px;line-height:1.08;letter-spacing:-.028em;color:rgba(255,248,238,.9);white-space:nowrap">${H.esc(V.setup)}</div>
  <div id="p2" class="shadowtext sw" style="font-weight:700;font-size:70px;line-height:1.1;letter-spacing:-.03em;margin-top:6px;white-space:nowrap">${H.esc(V.payoff)}
    <em id="first" data-keep class="serif" style="display:inline-block;position:relative;font-weight:600;font-size:88px;color:${PINK};text-shadow:0 0 34px rgba(255,120,170,.5)">${H.esc(V.accent)}
      <svg style="position:absolute;left:-6px;bottom:-16px;width:calc(100% + 6px);height:30px;overflow:visible" viewBox="0 0 420 30" preserveAspectRatio="none">
        <path id="uline" d="M4 18 C120 6 280 4 414 14" pathLength="440" stroke="${PINK}" stroke-width="7" stroke-linecap="round" fill="none" stroke-dasharray="440"/></svg></em></div>
  <div id="tick" class="mono" style="margin-top:28px;font-size:19px;color:rgba(255,248,238,.6);display:flex;gap:14px;align-items:center;white-space:nowrap">
    <i id="bar" style="display:block;flex:none;width:220px;height:4px;border-radius:2px;background:linear-gradient(90deg,${PINK},rgba(255,143,184,.15));transform-origin:left"></i>${H.esc(V.note)}</div></div>`,
    anim(tl) {
      fit(document.getElementById("kick"), 872);
      fit(document.getElementById("l1"), 960); fit(document.getElementById("l2"), 960);
      fit(document.getElementById("p1"), 872); fit(document.getElementById("p2"), 860);
      fit(document.getElementById("tick"), 872);
      const TYPE = () => [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }];
      tl.fromTo("#kick", ...TYPE(), 0)
        .from("#kdot", { scale: 0, duration: .4, ease: "back.out(4)" }, .05)
        .from("#l1 .ch", { yPercent: -140, rotation: (i) => [-14, 10, -8, 12, -10, 8][i % 6], scale: 1.7, opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .05 }, 0)
        .from("#l2 .ch", { yPercent: -140, rotation: (i) => (i % 2 ? 11 : -11), scale: 1.7, opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .045 }, .26)
        .fromTo("#behind", { y: 0 }, { y: 12, duration: .05, yoyo: true, repeat: 3, ease: "none", immediateRender: false }, .72)
        .fromTo("#band", { opacity: 0 }, { opacity: 1, duration: .4 }, .4)
        .from("#p1 .wi", { yPercent: 120, duration: .45, ease: "back.out(2.2)", stagger: .05 }, .5)
        .from("#p2 .wi", { yPercent: 125, rotation: 6, duration: .5, ease: "back.out(2.4)", stagger: .07 }, .72)
        .from("#first", { scale: 0, rotation: -14, opacity: 0, duration: .75, ease: "elastic.out(1,.45)", transformOrigin: "20% 70%" }, .92)
        .fromTo("#uline", { strokeDashoffset: 440 }, { strokeDashoffset: 0, duration: .4, ease: "power3.inOut" }, 1.2)
        .from("#bar", { scaleX: 0, duration: .5, ease: "power3.out" }, 1.15)
        .fromTo("#tick", ...TYPE(), 1.15);
    },
  });
})();
