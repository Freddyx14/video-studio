/* series_part_rail: a big PART slams in letter by letter behind the head and a violet serif "two" swings up beside it
   over a drawn swoosh; under the face a row of episode chips pops up (the watched ones ticked, the current one lit and
   pulsing), the episode title rises and a segmented series bar fills to the current part. Original work. */
(function () {
  const VI = "#8B6CFF";
  const fit = (s, base, n, lo = 0) => Math.max(lo, Math.round(base * Math.min(1, n / Math.max(1, [...String(s)].length))));
  const num = (s, lo, hi, d) => { const v = parseInt(String(s), 10); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  const pad = (n) => String(n).padStart(2, "0");
  const chip = (n, cur) => {
    let s, inner;
    if (n < cur) { s = "background:rgba(255,255,255,.12);color:rgba(255,255,255,.55)"; inner = `${pad(n)}<svg width="26" height="22" viewBox="0 0 26 22" style="margin-left:8px"><path d="M3 12 L10 19 L23 3" fill="none" stroke="${VI}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
    else if (n === cur) { s = `background:${VI};color:#fff;box-shadow:0 0 30px rgba(139,108,255,.75)`; inner = pad(n); }
    else { s = "background:rgba(255,255,255,.03);color:rgba(255,255,255,.7);box-shadow:inset 0 0 0 2.5px rgba(255,255,255,.45)"; inner = pad(n); }
    return `<div class="chip cond${n === cur ? " cur" : ""}" style="flex:1;height:76px;border-radius:20px;display:grid;place-items:center;font-size:54px;${s}"><span style="display:flex;align-items:center">${inner}</span></div>`;
  };

  StageWeb.define("series_part_rail", {
    duration: 3.4,
    frontTop: 1214,
    defaults: { series: "BUILDING IN PUBLIC", kind: "A SERIES", of: "OF", part: "PART", number: "two", current: "2", total: "5", ep: "EP", playing: "NOW PLAYING", title: "The week everything", accent: "broke." },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(18,12,40,.62) 0%,rgba(18,12,40,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(620px 380px at 540px 380px,rgba(139,108,255,.22),transparent 72%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => {
      const total = num(V.total, 1, 8, 5), cur = num(V.current, 1, total, 2);
      return `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;font-size:24px;color:rgba(240,236,255,.92);text-align:center;white-space:nowrap">${H.esc(V.series)} <span style="opacity:.45">·</span> ${H.esc(V.kind)} <span style="opacity:.45">·</span> ${cur} ${H.esc(V.of)} ${total}</div>
<div class="abs" style="left:0;width:1080px;top:292px;text-align:center;white-space:nowrap;filter:drop-shadow(0 12px 28px rgba(10,0,40,.45))">
  <span id="part" class="cond sc" style="font-size:${Math.round(250 * Math.min(1, 7 / Math.max(1, [...(V.part + V.number)].length)))}px;color:#FFFFFF;display:inline-block">${H.esc(V.part)}</span>
  <span id="two" class="serif" style="display:inline-block;font-weight:700;font-size:${Math.round(240 * Math.min(1, 7 / Math.max(1, [...(V.part + V.number)].length)))}px;line-height:.8;color:#A58BFF;letter-spacing:-.03em;margin-left:18px">${H.esc(V.number)}</span></div>
<svg class="abs" style="left:0;top:470px;overflow:visible" width="1080" height="80"><path id="swoosh" d="M600 40 C700 64 860 60 960 26" fill="none" stroke="${VI}" stroke-width="12" stroke-linecap="round" stroke-dasharray="420"/></svg>`;
    },
    front: (V, H) => {
      const total = num(V.total, 1, 8, 5), cur = num(V.current, 1, total, 2);
      let chips = "", segs = "";
      for (let n = 1; n <= total; n++) {
        chips += chip(n, cur);
        segs += `<i class="pseg" style="flex:1;height:12px;border-radius:6px;background:rgba(255,255,255,.2);position:relative;overflow:hidden">` +
          (n <= cur ? `<b class="pfill" style="position:absolute;inset:0;background:${VI};box-shadow:0 0 16px rgba(139,108,255,.7);transform-origin:left"></b>` : "") + `</i>`;
      }
      return `
<div id="band" class="abs" style="left:0;top:1170px;width:1080px;height:420px;background:linear-gradient(180deg,rgba(12,8,28,0) 0%,rgba(12,8,28,.5) 24%,rgba(12,8,28,.56) 64%,rgba(12,8,28,0) 100%)"></div>
<div class="abs" style="left:64px;top:1214px;width:872px">
  <div id="chips" style="display:flex;gap:14px">${chips}</div>
  <div id="epk" class="mono shadowtext" style="font-size:20px;color:rgba(255,255,255,.85);margin-top:22px;white-space:nowrap">${H.esc(V.ep)} ${pad(cur)} <span style="opacity:.5">/</span> <span style="color:#B9A6FF">${H.esc(V.playing)}</span></div>
  <div class="sw shadowtext" style="margin-top:8px;font-weight:700;font-size:${fit(V.title + " " + V.accent, 66, 26, 50)}px;line-height:1.02;letter-spacing:-.035em">${H.esc(V.title)}
    <em id="broke" data-keep class="serif" style="display:inline-block;font-weight:700;color:#B9A6FF">${H.esc(V.accent)}</em></div>
  <div style="display:flex;gap:10px;margin-top:22px">${segs}</div></div>`;
    },
    anim(tl) {
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#part .ci", { yPercent: -130, rotation: (i) => (i % 2 ? 12 : -12), scale: 1.5, opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .06 }, 0)
        .from("#two", { rotation: -70, scale: .2, opacity: 0, transformOrigin: "0% 100%", duration: .85, ease: "elastic.out(1,.45)" }, .3)
        .fromTo("#swoosh", { strokeDashoffset: 420 }, { strokeDashoffset: 0, duration: .4, ease: "power3.out" }, .7)
        .fromTo("#band", { opacity: 0 }, { opacity: 1, duration: .4 }, .45)
        .from(".chip", { y: 120, scale: .3, opacity: 0, rotation: (i) => (i % 2 ? 10 : -10), duration: .5, ease: "back.out(2.6)", stagger: .07 }, .5)
        .fromTo(".chip.cur", { scale: 1 }, { scale: 1.14, duration: .16, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, 1.15)
        .fromTo("#epk", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .35, ease: "steps(16)" }, .85)
        .from("#front .wi", { yPercent: 120, duration: .45, ease: "back.out(2.4)", stagger: .06 }, .9)
        .from("#broke", { scale: 0, rotation: -16, duration: .7, ease: "elastic.out(1,.45)", transformOrigin: "20% 70%" }, 1.2)
        .from(".pseg", { scaleX: 0, transformOrigin: "0 50%", duration: .3, ease: "back.out(2)", stagger: .05 }, 1.1)
        .from(".pfill", { scaleX: 0, duration: .35, ease: "power2.out", stagger: .2 }, 1.4);
    },
  });
})();
