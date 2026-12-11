/* launch_shipping: orange rays burst from behind the head while the product name slams in above it; under the face a
   shipping label slides in across the chest, NOW SHIPPING rises, "finally." pops and the barcode prints. Original work. */
StageWeb.define("launch_shipping", {
  duration: 3.4,
  frontTop: 1222,
  defaults: {
    kicker: "LAUNCH DAY", tag: "PRODUCT 001", name: "MODEL ONE", priority: "PRIORITY", number: "01", shipto: "SHIP TO · EVERYONE WHO ASKED",
    headline: "NOW SHIPPING", accent: "finally.", weight: "WT 0.4 KG · 1 OF 1", code: "NO 0001", date: "12.08.26",
  },
  grade: () => `<div class="full" style="background:linear-gradient(180deg,rgba(28,16,10,.62) 0%,rgba(28,16,10,.25) 24%,rgba(0,0,0,0) 36%)"></div><div class="full low"></div>
<div class="full" style="background:radial-gradient(560px 520px at 560px 830px,rgba(255,110,40,.30),transparent 72%);mix-blend-mode:screen"></div>`,
  behind: (V, H) => `
<div id="rays" class="full" style="background:repeating-conic-gradient(from 0deg at 560px 830px,rgba(255,120,60,.55) 0deg 1.1deg,transparent 1.1deg 9deg);
  -webkit-mask:radial-gradient(circle at 560px 830px,transparent 300px,#000 380px,#000 640px,transparent 980px);transform-origin:560px 830px"></div>
<div id="kick" class="abs mono" style="left:0;width:1080px;top:250px;text-align:center;font-size:24px;color:rgba(255,246,238,.92);display:flex;justify-content:center;gap:16px;align-items:center">
  <i style="width:12px;height:12px;background:#FF5A1F;box-shadow:0 0 16px #FF5A1F"></i>${H.esc(V.kicker)} <span style="opacity:.45">/</span> ${H.esc(V.tag)}</div>
<div id="name" class="abs cond" style="left:0;width:1080px;top:290px;display:flex;justify-content:center;font-size:236px;white-space:nowrap;color:#FFF1E8;
  filter:drop-shadow(0 14px 34px rgba(80,24,0,.45))"><span id="namein" style="display:inline-block">${H.letters(V.name)}</span></div>`,
  front: (V, H) => `
<div id="label" class="abs" style="left:64px;top:1222px;width:872px;height:196px;transform:rotate(-1.6deg);filter:drop-shadow(0 24px 36px rgba(20,8,0,.5))">
  <div style="position:absolute;inset:0;border-radius:14px;background:linear-gradient(180deg,#FBF7F0,#EFE7DA)"></div>
  <div style="position:absolute;left:0;top:0;bottom:0;width:170px;border-radius:14px 0 0 14px;background:#FF5A1F;display:flex;flex-direction:column;justify-content:center;align-items:center;color:#fff;overflow:hidden">
    <div class="mono" style="font-size:18px;letter-spacing:.14em">${H.esc(V.priority)}</div>
    <div id="lab01" class="cond" style="font-size:110px;margin-top:6px;white-space:nowrap">${H.esc(V.number)}</div></div>
  <div style="position:absolute;left:198px;top:20px;width:470px;color:#1E140E">
    <div class="mono" style="font-size:18px;letter-spacing:.1em;color:rgba(30,20,14,.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${H.esc(V.shipto)}</div>
    <div id="ship" style="margin-top:10px;white-space:nowrap;transform-origin:0 50%"><span class="cond sw" style="font-size:86px;letter-spacing:-.01em">${H.esc(V.headline)}</span></div>
    <div style="display:flex;gap:14px;align-items:baseline;margin-top:6px;white-space:nowrap">
      <span id="fin" class="serif" style="display:inline-block;font-weight:600;font-size:36px;color:#FF5A1F">${H.esc(V.accent)}</span>
      <span class="mono" style="font-size:16px;letter-spacing:.1em;color:rgba(30,20,14,.55)">${H.esc(V.weight)}</span></div></div>
  <div style="position:absolute;left:686px;top:24px;bottom:24px;border-left:2px dashed rgba(30,20,14,.22)"></div>
  <div style="position:absolute;left:704px;top:26px;width:150px;color:#1E140E">
    <div id="bars" style="height:96px;background:repeating-linear-gradient(90deg,#1E140E 0 4px,transparent 4px 7px,#1E140E 7px 8px,transparent 8px 12px,#1E140E 12px 15px,transparent 15px 17px)"></div>
    <div class="mono" style="font-size:16px;margin-top:10px;letter-spacing:.08em;white-space:nowrap;overflow:hidden">${H.esc(V.code)}</div>
    <div class="mono" style="font-size:16px;margin-top:4px;color:rgba(30,20,14,.55);letter-spacing:.08em;white-space:nowrap;overflow:hidden">${H.esc(V.date)}</div></div></div>`,
  anim(tl) {
    // the name keeps inside x 60-940, the headline inside the label, whatever their length
    const n = document.getElementById("namein").offsetWidth;
    if (n > 880) gsap.set("#namein", { scale: 880 / n, transformOrigin: "50% 0%" });
    const s = document.querySelector("#ship .cond").offsetWidth;
    if (s > 470) gsap.set("#ship", { scale: 470 / s });
    tl.fromTo("#rays", { rotation: -40, opacity: 0, scale: .3 }, { rotation: 0, opacity: 1, scale: 1, duration: .9, ease: "expo.out" }, 0)
      .to("#rays", { rotation: 6, duration: 1.5, ease: "none" }, .9)
      .fromTo("#kick", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .45, ease: "steps(18)" }, .05)
      .from("#name .ch", { yPercent: -150, scale: 1.7, opacity: 0, rotation: (i) => (i % 2 ? 9 : -9), duration: .55, ease: "back.out(2.8)", stagger: .045 }, .1)
      .from("#label", { x: 1200, rotation: 16, duration: .7, ease: "back.out(1.7)" }, .55)
      .from("#lab01", { scale: 0, rotation: -20, duration: .5, ease: "back.out(3.5)" }, .95)
      .from("#ship .wi", { yPercent: 120, duration: .45, ease: "back.out(2.4)", stagger: .08 }, .95)
      .from("#fin", { scale: 0, rotation: -14, duration: .6, ease: "elastic.out(1,.45)", transformOrigin: "0% 70%" }, 1.2)
      .fromTo("#bars", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .4, ease: "steps(14)" }, 1.15);
  },
});
