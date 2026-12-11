/* poll_glass: the poll question slams in huge behind the head, a pink serif "or" springing between its halves; under the
   face a frosted results panel where two bars race and the winner gets a check. Original work. */
(function () {
  const PINK = "#FF4FA3";
  const fitFont = (el, max) => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w).toFixed(1) + "px";
  };
  const fitBox = (el, max, origin) => { if (el && el.offsetWidth > max) gsap.set(el, { scale: max / el.offsetWidth, transformOrigin: origin || "50% 0%" }); };
  const pct = (v) => Math.max(0, Math.min(100, Math.round(parseFloat(v)) || 0));

  function row(i, label, value, win, H) {
    const fill = win ? `background:linear-gradient(90deg,#FFB3D6,${PINK});box-shadow:0 6px 18px rgba(255,60,150,.35)` : "background:rgba(60,14,36,.16)";
    const check = win ? `<svg id="chk" width="32" height="32" viewBox="0 0 30 30" style="flex:none"><circle cx="15" cy="15" r="15" fill="#2A0C1C"/>
      <path d="M8 15.5l4.5 4.5L22 10" fill="none" stroke="${PINK}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>` : "";
    const col = win ? "#2A0C1C" : "rgba(42,12,28,.62)";
    return `<div class="prow" style="position:relative;height:70px;border-radius:35px;background:rgba(60,14,36,.07);overflow:hidden">
    <div id="b${i}" style="position:absolute;left:0;top:0;bottom:0;width:0;border-radius:35px;${fill}"></div>
    <div style="position:absolute;inset:0;display:flex;align-items:center;gap:14px;padding:0 30px 0 22px;color:${col}">
      ${check}<span class="plab" style="font-weight:700;font-size:32px;letter-spacing:-.02em;white-space:nowrap">${H.esc(label)}</span><span style="flex:1"></span>
      <span class="cond" style="font-size:52px;white-space:nowrap"><span id="p${i}">0</span>%</span></div></div>`;
  }

  StageWeb.define("poll_glass", {
    duration: 3.4,
    frontTop: 1222,
    defaults: {
      kicker: "I ASKED", votes: "4,812 VOTES", line1: "RESULT FIRST", or: "or", line2: "STORY?",
      header: "FINAL RESULTS", status: "CLOSED", option1: "Result first", pct1: "68", option2: "Story first", pct2: "32",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(34,10,24,.62) 0%,rgba(34,10,24,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(900px 520px at 50% 18%,rgba(255,79,163,.18),transparent 70%)"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;text-align:center;top:250px;font-size:24px;color:rgba(255,244,250,.92);white-space:nowrap">${H.esc(V.kicker)} <span style="opacity:.45">·</span> ${H.esc(V.votes)}</div>
<div id="q1" class="abs cond" style="left:0;width:1080px;top:286px;display:flex;justify-content:center;font-size:146px;color:#FFF4FA;filter:drop-shadow(0 10px 28px rgba(40,0,20,.4))">
  <span id="q1f" style="display:inline-block;white-space:nowrap">${H.letters(V.line1)}</span></div>
<div id="q2" class="abs" style="left:0;width:1080px;top:404px;display:flex;justify-content:center;filter:drop-shadow(0 10px 28px rgba(40,0,20,.4))">
  <span id="q2f" style="display:inline-block;white-space:nowrap"><em id="or" class="serif" style="display:inline-block;font-weight:600;font-size:128px;letter-spacing:-.02em;color:${PINK};text-shadow:0 0 40px rgba(255,79,163,.5);margin-right:26px">${H.esc(V.or)}</em><span class="cond" style="font-size:146px;color:#FFF4FA">${H.letters(V.line2)}</span></span></div>`,
    front: (V, H) => `<div id="panel" class="abs glass" style="left:60px;top:1222px;width:880px;border-radius:40px;padding:22px 26px 24px;display:flex;flex-direction:column;gap:14px">
  <div id="hdr" class="mono" style="display:flex;justify-content:space-between;gap:24px;font-size:16px;color:rgba(42,12,28,.6);padding:0 8px;white-space:nowrap"><span>${H.esc(V.header)}</span><span style="color:${PINK}">● ${H.esc(V.status)}</span></div>
  ${row(1, V.option1, V.pct1, true, H)}
  ${row(2, V.option2, V.pct2, false, H)}</div>`,
    anim(tl, V) {
      fitBox(document.getElementById("q1f"), 1000);
      fitBox(document.getElementById("q2f"), 1000);
      fitFont(document.getElementById("kick"), 860);
      document.querySelectorAll(".plab").forEach((el) => fitFont(el, 560));
      const a = pct(V.pct1), b = pct(V.pct2), c = { a: 0, b: 0 };
      const p1 = document.getElementById("p1"), p2 = document.getElementById("p2");
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#q1 .ch", { yPercent: -130, rotation: (i) => i % 2 ? 11 : -11, scale: 1.5, opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .035 }, 0)
        .from("#q2 .ch", { yPercent: 130, rotation: (i) => i % 2 ? -11 : 11, opacity: 0, duration: .5, ease: "back.out(2.8)", stagger: .045 }, .32)
        .from("#or", { scale: 0, rotation: -20, opacity: 0, duration: .75, ease: "elastic.out(1,.45)", transformOrigin: "50% 70%" }, .62)
        .from("#panel", { y: 120, scale: .7, opacity: 0, filter: "blur(18px)", duration: .6, ease: "back.out(1.9)" }, .5)
        .fromTo("#hdr span", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .35, ease: "steps(14)", stagger: .12 }, .8)
        .from(".prow", { scaleX: .3, opacity: 0, transformOrigin: "0% 50%", duration: .45, ease: "back.out(2.2)", stagger: .1 }, .72)
        .fromTo("#b1", { width: "0%" }, { width: a + "%", duration: .85, ease: "back.out(2.2)" }, .95)
        .fromTo("#b2", { width: "0%" }, { width: b + "%", duration: .7, ease: "power3.out" }, .95)
        .fromTo(c, { a: 0, b: 0 }, { a, b, duration: .8, ease: "power3.out", onUpdate: () => { p1.textContent = Math.round(c.a); p2.textContent = Math.round(c.b); } }, .95)
        .from("#chk", { scale: 0, rotation: -90, transformOrigin: "50% 50%", duration: .45, ease: "back.out(4)" }, 1.55);
    },
  });
})();
