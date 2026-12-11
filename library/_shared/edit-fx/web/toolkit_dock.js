/* toolkit_dock: MY EDIT stack slams in behind the head under a blue glow; under the face a frosted dock opens and five
   app tiles pop in, each with a drawn glyph and a typed label, and the middle one pulses as the favourite. Original work. */
(function () {
  // plain drawn glyphs, no logos: scissors, sound bars, type, colour wheel, calendar
  const eq = [10, 22, 38, 50, 30, 44, 20, 12].map((h, i) => `<rect class="eq" x="${6 + i * 9}" y="${35 - h / 2}" width="5" height="${h}" rx="2.5" fill="#fff"/>`).join("");
  const cal = [0, 1].map((r) => [0, 1, 2].map((c) => `<rect x="${18 + c * 13}" y="${35 + r * 11}" width="7" height="7" rx="2" fill="#fff" opacity="${r === 1 && c === 1 ? 1 : .55}"/>`).join("")).join("");
  const GL = {
    cut: '<circle cx="22" cy="48" r="9" fill="none" stroke="#fff" stroke-width="5"/><circle cx="48" cy="48" r="9" fill="none" stroke="#fff" stroke-width="5"/><path d="M27 41 L50 10 M43 41 L20 10" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    sound: eq,
    caps: '<text x="35" y="50" text-anchor="middle" font-family="Fraunces" font-style="italic" font-weight="700" font-size="44" fill="#fff">Aa</text><rect x="10" y="57" width="50" height="5" rx="2.5" fill="#fff" opacity=".6"/>',
    color: '<circle cx="35" cy="35" r="26" fill="none" stroke="#fff" stroke-width="5"/><path d="M35 9 A26 26 0 0 1 35 61 Z" fill="#fff"/><circle cx="35" cy="35" r="7" fill="#1C2A66"/>',
    plan: '<rect x="10" y="14" width="50" height="46" rx="9" fill="none" stroke="#fff" stroke-width="5"/><path d="M10 28 H60 M23 8 V18 M47 8 V18" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' + cal,
  };
  function tile(H, g, label, bg, hero) {
    const ring = hero ? "box-shadow:0 0 0 5px rgba(255,255,255,.9),0 0 40px rgba(91,140,255,.7),0 16px 30px rgba(0,10,50,.45),inset 0 2px 0 rgba(255,255,255,.35);"
      : "box-shadow:0 16px 30px rgba(0,10,50,.45),inset 0 2px 0 rgba(255,255,255,.35);";
    return `<div class="tcol" style="display:flex;flex-direction:column;align-items:center;gap:12px;width:150px">`
      + `<div class="tile${hero ? " hero" : ""}" style="width:128px;height:128px;border-radius:34px;background:${bg};display:grid;place-items:center;${ring}">`
      + `<svg class="glyph" width="66" height="66" viewBox="0 0 70 70">${GL[g]}</svg></div>`
      + `<div class="mono tl" style="font-size:16px;white-space:nowrap;color:rgba(235,240,255,${hero ? 1 : .72})">${H.esc(label)}</div></div>`;
  }
  const fit = (sel, w) => document.querySelectorAll(sel).forEach((el) => { const s = Math.min(1, w / el.scrollWidth); if (s < 1) gsap.set(el, { scale: s, transformOrigin: "50% 50%" }); });

  StageWeb.define("toolkit_dock", {
    duration: 3.4,
    frontTop: 1222,
    defaults: {
      kicker: "WHAT'S ON MY HOME SCREEN", count: "05 APPS", title: "MY EDIT", accent: "stack",
      app1: "CUT", app2: "SOUND", app3: "CAPTIONS", app4: "COLOUR", app5: "PLAN",
    },
    grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(10,14,34,.62) 0%,rgba(10,14,34,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(800px 600px at 50% 22%,rgba(91,140,255,.2),transparent 70%);mix-blend-mode:screen"></div>`,
    behind: (V, H) => `
<div id="kick" class="abs mono" style="left:100px;width:880px;top:250px;font-size:24px;white-space:nowrap;color:rgba(240,244,255,.92);display:flex;justify-content:center"><span id="kickin">${H.esc(V.kicker)} <span style="opacity:.45">·</span> ${H.esc(V.count)}</span></div>
<div class="abs" style="left:0;width:1080px;top:300px;display:flex;justify-content:center">
<div id="stackw" style="display:inline-flex;justify-content:center;align-items:baseline;gap:18px;white-space:nowrap">
  <span id="myedit" class="cond sc" style="display:inline-block;font-size:196px;color:#F4F7FF;filter:drop-shadow(0 12px 30px rgba(0,10,50,.4))">${H.esc(V.title)}</span>
  <span id="stack" class="serif" style="display:inline-block;font-weight:700;font-size:156px;line-height:.9;letter-spacing:-.04em;padding:0 .1em;
  background:linear-gradient(180deg,#B9CCFF,#5B8CFF 70%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 40px rgba(91,140,255,.45))">${H.esc(V.accent)}</span></div></div>`,
    front: (V, H) => `<div id="dock" class="abs glass-dark" style="left:60px;top:1222px;width:880px;height:228px;border-radius:58px;padding:24px 20px;display:flex;justify-content:space-between;
  background:linear-gradient(160deg,rgba(16,20,40,.72),rgba(16,20,40,.52))">
  ${tile(H, "cut", V.app1, "linear-gradient(160deg,#2B3A7A,#141C44)")}${tile(H, "sound", V.app2, "linear-gradient(160deg,#3D5BD9,#1F2F86)")}${tile(H, "caps", V.app3, "linear-gradient(160deg,#7FA4FF,#3E6BF0)", true)}${tile(H, "color", V.app4, "linear-gradient(160deg,#3D5BD9,#1F2F86)")}${tile(H, "plan", V.app5, "linear-gradient(160deg,#2B3A7A,#141C44)")}
</div>`,
    anim(tl) {
      fit("#stackw", 880); fit("#kickin", 880); fit("#dock .tl", 160);
      tl.fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, 0)
        .from("#myedit .ci", { yPercent: -150, scale: 1.6, rotation: (i) => i % 2 ? 10 : -10, opacity: 0, filter: "blur(10px)", duration: .5, ease: "back.out(2.6)", stagger: .05 }, 0)
        .from("#stack", { scale: 0, rotation: -12, opacity: 0, duration: .8, ease: "elastic.out(1,.42)", transformOrigin: "50% 80%" }, .4)
        .fromTo("#dock", { clipPath: "inset(0 50% 0 50% round 58px)" }, { clipPath: "inset(0 0% 0 0% round 58px)", duration: .5, ease: "power3.out" }, .5)
        .from("#dock", { y: 120, scaleY: .5, duration: .6, ease: "back.out(2)" }, .5)
        .from(".tile", { scale: 0, rotation: (i) => [-20, 14, -10, 16, -18][i % 5], duration: .5, ease: "back.out(3.2)", stagger: .08 }, .78)
        .from(".glyph", { scale: 0, opacity: 0, duration: .35, ease: "back.out(3)", stagger: .08 }, .95)
        .fromTo(".tl", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .3, ease: "steps(10)", stagger: .08 }, 1.05)
        .from(".eq", { scaleY: .1, transformOrigin: "50% 50%", duration: .4, ease: "back.out(3)", stagger: .03 }, 1.05)
        .to(".hero", { scale: 1.14, duration: .16, yoyo: true, repeat: 1, ease: "power2.out" }, 1.55)
        .fromTo(".hero", { boxShadow: "0 0 0 5px rgba(255,255,255,.9),0 0 40px rgba(91,140,255,.7),0 16px 30px rgba(0,10,50,.45)" },
          { boxShadow: "0 0 0 5px rgba(255,255,255,.9),0 0 90px rgba(91,140,255,1),0 16px 30px rgba(0,10,50,.45)", duration: .25, yoyo: true, repeat: 1, immediateRender: false }, 1.55);
    },
  });
})();
