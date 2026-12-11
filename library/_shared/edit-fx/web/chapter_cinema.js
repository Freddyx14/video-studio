/* chapter_cinema: a teal-and-amber film grade; "The Quiet Part" set huge in serif behind the head, its accent word
   springing in amber; under the face a five-part chapter scrubber fills up to the current part. Original work. */
(function () {
  const AMB = "#E8A25C";
  /* shrink a nowrap element's font until its text fits `max` px (measured before anything moves) */
  const fitFont = (el, max) => {
    if (!el) return;
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w).toFixed(1) + "px";
  };
  /* scale a whole inline-block group (several font sizes inside) down to `max` px */
  const fitBox = (el, max, origin) => { if (el && el.offsetWidth > max) gsap.set(el, { scale: max / el.offsetWidth, transformOrigin: origin || "50% 0%" }); };
  const TYPE = `<span style="display:inline-block;overflow:hidden;white-space:nowrap;vertical-align:bottom;padding:.06em .12em .2em;margin:-.06em -.12em -.2em">`;
  const current = (V) => Math.max(1, Math.min(5, Math.round(Number(V.current)) || 3)) - 1;

  function seg(i, label, cur, H) {
    const isCur = i === cur;
    const base = i < cur ? "rgba(246,239,228,.85)" : "rgba(246,239,228,.2)";
    const fill = isCur ? `<i id="fill3" style="position:absolute;inset:0;border-radius:5px;background:${AMB};box-shadow:0 0 22px rgba(232,162,92,.75);transform-origin:left"></i>` : "";
    return `<div style="flex:${isCur ? 4.2 : 2};min-width:0">
      <div class="bar" style="position:relative;height:10px;border-radius:5px;background:${base};transform-origin:left">${fill}</div>
      <div class="mono lblno" style="font-size:17px;margin-top:16px;color:${isCur ? AMB : "rgba(246,239,228,.7)"}">${String(i + 1).padStart(2, "0")}</div>
      <div class="lbltx" ${isCur ? 'id="cur"' : ""} style="font-family:'Instrument Serif';font-size:${isCur ? 42 : 33}px;line-height:1.05;margin-top:4px;white-space:nowrap;
        ${isCur ? "font-style:italic;color:#FFF6EA" : "color:rgba(246,239,228,.8)"}">${H.esc(label)}</div></div>`;
  }

  StageWeb.define("chapter_cinema", {
    duration: 3.4,
    frontTop: 1222,
    defaults: {
      kicker: "CHAPTER THREE", title1: "The", accent: "Quiet", title2: "Part", tag1: "A STORY", tag2: "IN FIVE PARTS",
      status: "NOW PLAYING", time: "12:48 / 31:05",
      ch1: "Before", ch2: "Leaving", ch3: "The quiet part", ch4: "After", ch5: "Now", current: "3",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(6,16,20,.78) 0%,rgba(6,16,20,.42) 30%,rgba(8,20,24,.12) 44%,rgba(0,0,0,0) 56%)"></div>
<div class="full" style="background:rgba(16,60,70,.18);mix-blend-mode:color"></div>
<div class="full" style="background:radial-gradient(700px 900px at 50% 900px,rgba(255,170,90,.2),transparent 70%);mix-blend-mode:soft-light"></div>
<div class="full" style="box-shadow:inset 0 0 260px 60px rgba(0,0,0,.5)"></div><div class="full low"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;display:flex;justify-content:center;align-items:center;gap:26px;font-size:24px;color:${AMB}">
  <i class="hl" style="flex:none;width:150px;height:2px;background:linear-gradient(90deg,transparent,${AMB});transform-origin:right"></i><span id="kt" style="letter-spacing:12px;white-space:nowrap">${H.esc(V.kicker)}</span>
  <i class="hl" style="flex:none;width:150px;height:2px;background:linear-gradient(90deg,${AMB},transparent);transform-origin:left"></i></div>
<div id="t1" class="abs" style="left:0;width:1080px;top:300px;display:flex;justify-content:center;font-family:'Instrument Serif';font-size:178px;line-height:.95;letter-spacing:-.025em;color:#F6EFE4;
  text-shadow:0 10px 40px rgba(0,0,0,.5)"><span id="t1f" style="display:inline-block;white-space:nowrap">${TYPE}${H.letters(V.title1)}</span> <em id="quiet" style="display:inline-block;color:${AMB}">${H.esc(V.accent)}</em> ${TYPE}${H.letters(V.title2, "ch2")}</span></span></div>
<div id="rule" class="abs" style="left:300px;width:480px;top:486px;height:2px;background:linear-gradient(90deg,transparent,${AMB},transparent)"></div>
<div id="ep" class="abs mono" style="left:84px;top:520px;font-size:18px;color:rgba(246,239,228,.75);line-height:1.6;white-space:nowrap">${H.esc(V.tag1)}<br>${H.esc(V.tag2)}</div>`,
    front: (V, H) => {
      const cur = current(V);
      return `<div id="panel" class="abs" style="left:60px;top:1222px;width:880px;padding:26px 34px 26px;border-radius:28px;color:#F6EFE4;
  background:linear-gradient(160deg,rgba(8,22,26,.82),rgba(6,14,18,.66));backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);
  border:1.5px solid rgba(246,239,228,.14);box-shadow:0 30px 60px rgba(0,0,0,.45)">
  <div id="hdr" class="mono" style="display:flex;justify-content:space-between;gap:24px;font-size:16px;color:rgba(246,239,228,.6);margin-bottom:18px;white-space:nowrap">
    <span id="hs">&#9654; ${H.esc(V.status)}</span><span id="ht">${H.esc(V.time)}</span></div>
  <div style="display:flex;gap:10px">${[V.ch1, V.ch2, V.ch3, V.ch4, V.ch5].map((t, i) => seg(i, t, cur, H)).join("")}</div></div>`;
    },
    anim(tl) {
      fitBox(document.getElementById("t1f"), 1000);
      fitFont(document.getElementById("kt"), 520);
      document.querySelectorAll(".lbltx").forEach((el) => fitFont(el, el.parentElement.clientWidth));
      tl.from("#kick .hl", { scaleX: 0, duration: .55, ease: "power3.out" }, 0)
        .fromTo("#kt", { letterSpacing: "0px", opacity: 0 }, { letterSpacing: "12px", opacity: 1, duration: .6, ease: "back.out(2.2)" }, 0)
        .from("#t1 .ch", { yPercent: 135, rotation: 8, duration: .55, ease: "back.out(2.4)", stagger: .06 }, .1)
        .from("#quiet", { scale: 0, rotation: -14, opacity: 0, duration: .8, ease: "elastic.out(1,.5)", transformOrigin: "40% 70%" }, .32)
        .from("#t1 .ch2", { yPercent: 135, rotation: -8, duration: .55, ease: "back.out(2.4)", stagger: .06 }, .5)
        .from("#rule", { scaleX: 0, duration: .5, ease: "power3.out" }, .62)
        .fromTo("#ep", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .4, ease: "steps(14)" }, .7)
        .from("#panel", { scaleY: 0, scaleX: .5, transformOrigin: "50% 100%", duration: .6, ease: "back.out(1.8)" }, .5)
        .fromTo("#hdr span", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .35, ease: "steps(14)", stagger: .12 }, .85)
        .from(".bar", { scaleX: 0, duration: .32, ease: "power2.out", stagger: .09 }, .9)
        .from("#fill3", { scaleX: 0, duration: .6, ease: "back.out(2.4)" }, 1.2)
        .from(".lblno", { y: 18, opacity: 0, duration: .3, ease: "back.out(3)", stagger: .08 }, .95)
        .from(".lbltx", { y: 30, opacity: 0, duration: .4, ease: "back.out(2.6)", stagger: .08 }, 1.0)
        .from("#cur", { scale: .4, duration: .7, ease: "elastic.out(1,.5)", transformOrigin: "0% 70%" }, 1.3);
    },
  });
})();
