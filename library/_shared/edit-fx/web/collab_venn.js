/* collab_venn: two cobalt circles slide in from both sides and lock into a Venn behind the person while YOU × BRAND
   whips in above the head, the × spinning into place; under the face a co-signed glass card rises out of a blur, its
   mark draws on, the brand rises, and the creator's name writes itself in. Original work. */
(function () {
  const CO = "#4D6BFF";
  /* shrink an element's text (and every font size inside it) until its content is at most max px wide */
  const fit = (el, max) => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width; if (w <= max) return;
    const k = max / w, ns = [el, ...el.querySelectorAll("*")], fs = ns.map((n) => parseFloat(getComputedStyle(n).fontSize));
    ns.forEach((n, i) => { n.style.fontSize = fs[i] * k + "px"; });
  };
  StageWeb.define("collab_venn", {
    duration: 3.4,
    frontTop: 1226,
    defaults: {
      kicker: "A COLLABORATION", sub: "CAPSULE 01", creator: "YOU", brand: "BRAND",
      detail: "6 PIECES · DEC 14", signature: "You", signed: "MADE TOGETHER",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(14,18,40,.62) 0%,rgba(14,18,40,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(700px 600px at 540px 700px,rgba(60,90,255,.18),transparent 70%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<svg class="full" viewBox="0 0 1080 1920"><defs>
  <linearGradient id="cvl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9DB0FF" stop-opacity=".55"/><stop offset="1" stop-color="${CO}" stop-opacity=".15"/></linearGradient>
  <linearGradient id="cvr" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".40"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".06"/></linearGradient></defs>
  <g id="cL"><circle cx="390" cy="700" r="290" fill="url(#cvl)"/><circle cx="390" cy="700" r="290" fill="none" stroke="#B9C6FF" stroke-width="4"/></g>
  <g id="cR"><circle cx="690" cy="700" r="290" fill="url(#cvr)"/><circle id="dash" cx="690" cy="700" r="290" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round"/></g></svg>
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;text-align:center;font-size:24px;color:rgba(240,244,255,.92);white-space:nowrap">${H.esc(V.kicker)} <span style="opacity:.45">·</span> ${H.esc(V.sub)}</div>
<div id="names" class="abs cond" style="left:0;width:1080px;top:298px;text-align:center;font-size:160px;color:#F4F6FF;white-space:nowrap;filter:drop-shadow(0 12px 30px rgba(10,16,60,.45))">
  <span id="maya" style="display:inline-block">${H.esc(V.creator)}</span><svg id="x" width="130" height="130" viewBox="0 0 150 150" style="width:.81em;height:.81em;margin:0 .1em;vertical-align:.04em;overflow:visible;filter:drop-shadow(0 0 22px ${CO})">
    <path d="M24 24 L126 126 M126 24 L24 126" stroke="${CO}" stroke-width="30" stroke-linecap="round"/><path d="M24 24 L126 126 M126 24 L24 126" stroke="#DCE3FF" stroke-width="8" stroke-linecap="round"/></svg><span id="norda" style="display:inline-block">${H.esc(V.brand)}</span></div>`,
    front: (V, H) => `
<div id="card" class="abs glass" style="left:60px;top:1226px;width:880px;height:190px;border-radius:36px;padding:0 40px;color:#141A33;display:flex;align-items:center;justify-content:center;gap:32px">
  <svg id="mark" width="96" height="96" viewBox="0 0 104 104" style="flex:none"><rect id="mbg" x="4" y="4" width="96" height="96" rx="24" fill="${CO}"/>
    <circle id="mc" cx="52" cy="52" r="26" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="164" transform="rotate(-90 52 52)"/><path id="ml" d="M52 26 V78" stroke="#fff" stroke-width="7" stroke-dasharray="52"/></svg>
  <div id="bcol" style="min-width:0"><div id="nb" class="cond sw" style="font-size:78px;font-variation-settings:'wdth' 80;white-space:nowrap">${H.esc(V.brand)}</div>
    <div id="nm" class="mono" style="font-size:15px;color:rgba(20,26,51,.55);margin-top:8px;white-space:nowrap">${H.esc(V.detail)}</div></div>
  <div id="cx" class="serif" style="flex:none;font-size:60px;font-weight:500;color:rgba(20,26,51,.35);margin:0 2px">×</div>
  <div id="scol" style="min-width:0"><div id="sig" class="serif" style="font-size:74px;font-weight:600;color:${CO};letter-spacing:-.02em;line-height:1;white-space:nowrap">${H.esc(V.signature)}</div>
    <div id="sm" class="mono" style="font-size:15px;color:rgba(20,26,51,.55);margin-top:12px;white-space:nowrap">${H.esc(V.signed)}</div></div></div>`,
    anim(tl) {
      const $ = (id) => document.getElementById(id);
      fit($("kick"), 880); fit($("names"), 880);
      /* the card's two columns share what the mark and the × leave: 880 - 80 padding - 96 mark - ~40 × - 3 gaps of 32 */
      const room = 880 - 80 - 96 - $("cx").getBoundingClientRect().width - 4 - 96;
      const wb = Math.max($("nb").scrollWidth, $("nm").scrollWidth), ws = Math.max($("sig").scrollWidth, $("sm").scrollWidth);
      if (wb + ws > room) { const k = room / (wb + ws); fit($("nb"), $("nb").scrollWidth * k); fit($("nm"), $("nm").scrollWidth * k); fit($("sig"), $("sig").scrollWidth * k); fit($("sm"), $("sm").scrollWidth * k); }
      const TYPE = () => [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }];
      tl.from("#cL", { x: -700, duration: .75, ease: "back.out(1.6)" }, 0)
        .from("#cR", { x: 700, duration: .75, ease: "back.out(1.6)" }, .06)
        .to("#dash", { rotation: 40, transformOrigin: "50% 50%", duration: 2.4, ease: "none" }, 0)
        .fromTo("#kick", ...TYPE(), .05)
        .from("#maya", { x: -620, skewX: -20, opacity: 0, duration: .55, ease: "back.out(2.2)" }, .15)
        .from("#norda", { x: 620, skewX: 20, opacity: 0, duration: .55, ease: "back.out(2.2)" }, .22)
        .from("#x", { scale: 0, rotation: -270, duration: .8, ease: "elastic.out(1,.45)", transformOrigin: "50% 50%" }, .5)
        .fromTo("#card", { filter: "blur(18px)", opacity: 0 }, { filter: "blur(0px)", opacity: 1, duration: .5, ease: "power2.out" }, .55)
        .from("#card", { y: 160, scale: .7, rotation: -4, duration: .7, ease: "back.out(2)" }, .55)
        .from("#mbg", { scale: 0, rotation: -45, transformOrigin: "50% 50%", duration: .5, ease: "back.out(3)" }, .85)
        .fromTo("#mc", { strokeDashoffset: 164 }, { strokeDashoffset: 0, duration: .45, ease: "power2.inOut" }, 1.0)
        .fromTo("#ml", { strokeDashoffset: 52 }, { strokeDashoffset: 0, duration: .25, ease: "power2.out" }, 1.3)
        .from("#nb .wi", { yPercent: 120, duration: .45, ease: "back.out(2.4)" }, .9)
        .fromTo("#nm", ...TYPE(), 1.05)
        .from("#cx", { scale: 0, rotation: 180, duration: .5, ease: "back.out(3)" }, 1.05)
        .fromTo("#sig", { clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0% -20% 0)", duration: .55, ease: "power1.inOut" }, 1.12)
        .fromTo("#sm", ...TYPE(), 1.3);
    },
  });
})();
