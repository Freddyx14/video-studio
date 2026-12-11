/* proof_glass: a big +212% counts up behind the head; under the face a dark glass panel unfolds with the reach figure
   counting up, a sparkline drawing on and a "vs last month" chip popping in. Original work. */
(function () {
  // a number option counts up from 0 to its value with the same decimals; anything that is not a number just shows
  const counter = (s) => {
    const m = /^\s*(\d+(?:[.,]\d+)?)\s*$/.exec(String(s));
    if (!m) return null;
    const sep = m[1].includes(",") ? "," : ".", dec = (m[1].split(/[.,]/)[1] || "").length;
    return { to: parseFloat(m[1].replace(",", ".")), fmt: (v) => v.toFixed(dec).replace(".", sep) };
  };

  StageWeb.define("proof_glass", {
    duration: 3.4,
    frontTop: 1212,
    defaults: { kicker: "30 DAYS · ONE FORMAT", prefix: "+", number: "212", suffix: "%", metric: "ACCOUNTS REACHED", chip: "▲ vs last month", reach: "1.2", unit: "M" },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(8,26,22,.6) 0%,rgba(8,26,22,.22) 26%,rgba(0,0,0,0) 38%)"></div>
<div class="full" style="background:radial-gradient(900px 700px at 50% 30%,rgba(20,40,36,0),rgba(10,22,20,.35))"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;text-align:center;top:250px;font-size:24px;color:rgba(255,255,255,.9)">${H.esc(V.kicker)}</div>
<div id="num" class="abs cond" style="left:0;width:1080px;top:280px;text-align:center;font-size:330px;letter-spacing:-.03em;white-space:nowrap;
  background:linear-gradient(180deg,#E9FFF6 0%,#7BF0C3 55%,#2FCB8E 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 14px 34px rgba(0,60,40,.4))"><span id="numin" style="display:inline-block">${H.esc(V.prefix)}<span id="pct">${H.esc(V.number)}</span>${H.esc(V.suffix)}</span></div>`,
    front: (V, H) => `
<div id="panel" class="abs glass-dark" style="left:64px;top:1212px;width:872px;height:226px;border-radius:38px;padding:30px 36px;color:#F2FFF9;transform:rotate(-1.2deg)">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:20px">
    <div id="plabel" class="mono" style="font-size:20px;color:rgba(242,255,249,.66);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${H.esc(V.metric)}</div>
    <div id="chip" style="flex:none;font-weight:700;font-size:22px;color:#7BF0C3;background:rgba(47,203,142,.2);padding:6px 16px;border-radius:99px;white-space:nowrap">${H.esc(V.chip)}</div></div>
  <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-top:10px">
    <div id="reachline" style="font-family:Archivo;font-variation-settings:'wdth' 80;font-weight:800;font-size:96px;letter-spacing:-.02em;line-height:1;white-space:nowrap"><span id="reach" style="display:inline-block">${H.esc(V.reach)}</span>${H.esc(V.unit)}</div>
    <svg style="flex:none" width="420" height="104" viewBox="0 0 470 104"><defs><linearGradient id="pgfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2FCB8E" stop-opacity=".45"/><stop offset="1" stop-color="#2FCB8E" stop-opacity="0"/></linearGradient></defs>
      <path id="area" d="M0 92 C60 90 90 84 130 80 S200 74 240 62 S320 40 360 30 S430 10 470 6 L470 104 L0 104Z" fill="url(#pgfill)"/>
      <path id="spark" d="M0 92 C60 90 90 84 130 80 S200 74 240 62 S320 40 360 30 S430 10 470 6" fill="none" stroke="#7BF0C3" stroke-width="5" stroke-linecap="round" stroke-dasharray="520"/>
      <circle id="dot" cx="466" cy="7" r="9" fill="#fff" stroke="#7BF0C3" stroke-width="5"/></svg></div></div>`,
    anim(tl, V) {
      // the big figure keeps inside x 60-940: measured at its final value
      // (a smaller font, not a scale: the gradient is clipped to the text, which a scaled child escapes)
      const num = document.getElementById("num"), w = document.getElementById("numin").offsetWidth;
      if (w > 880) num.style.fontSize = Math.floor(330 * 880 / w) + "px";
      const P = counter(V.number), R = counter(V.reach), c = { p: 0, r: 0 };
      const pct = document.getElementById("pct"), reach = document.getElementById("reach");
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#num", { scale: .25, opacity: 0, duration: .7, ease: "back.out(2.4)", transformOrigin: "50% 70%" }, 0);
      if (P) tl.fromTo(c, { p: 0 }, { p: P.to, duration: 1.0, ease: "power3.out", onUpdate: () => { pct.textContent = P.fmt(c.p); } }, 0);
      tl.fromTo("#num", { scale: 1 }, { scale: 1.07, duration: .12, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, 1.0)
        .fromTo("#panel", { clipPath: "inset(0 50% 0 50% round 38px)" }, { clipPath: "inset(0 0% 0 0% round 38px)", duration: .55, ease: "power3.out" }, .5)
        .from("#panel", { y: 90, rotation: 5, duration: .65, ease: "back.out(2)" }, .5)
        .fromTo("#plabel", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .35, ease: "steps(18)" }, .85)
        .from("#reachline", { yPercent: 60, opacity: 0, duration: .35, ease: "back.out(2.5)" }, .9);
      if (R) tl.fromTo(c, { r: 0 }, { r: R.to, duration: .8, ease: "power2.out", onUpdate: () => { reach.textContent = R.fmt(c.r); } }, .9);
      tl.fromTo("#spark", { strokeDashoffset: 520 }, { strokeDashoffset: 0, duration: .8, ease: "power2.inOut" }, .95)
        .from("#area", { opacity: 0, scaleY: 0, transformOrigin: "50% 100%", duration: .5, ease: "back.out(1.6)" }, 1.2)
        .from("#chip", { scale: 0, rotation: -10, transformOrigin: "100% 50%", duration: .4, ease: "back.out(3)" }, 1.35)
        .from("#dot", { scale: 0, transformOrigin: "50% 50%", duration: .35, ease: "back.out(4)" }, 1.7);
    },
  });
})();
