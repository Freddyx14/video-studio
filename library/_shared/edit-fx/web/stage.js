/* stageweb: the web edit effects, drawn by the headless browser one frame at a time for edit3d.py. Original work.
   A look is HTML and SVG in two layers, one behind the person and one in front, plus a grade over the room. Its motion is
   one paused GSAP timeline that is seeked to each frame's time, so a frame depends only on t and on that frame's pictures.
   How to write one: README.md here. */
(function () {
  const $ = (id) => document.getElementById(id);
  const DEFS = {};
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const H = {
    esc,
    /* a word as one span per letter (class `cls`), for letters that slam in one by one */
    letters: (word, cls = "ch") => [...String(word ?? "")].map((c) => `<span class="${cls}" style="display:inline-block">${c === " " ? "&nbsp;" : esc(c)}</span>`).join(""),
  };
  let cur = null, master = null;

  /* .sw: each word rises out of its own mask (an element inside it with data-keep stays whole and unmasked);
     .sc: one span per letter (.ci) */
  function split(root) {
    const mask = (node, cls) => {
      const o = document.createElement("span");
      o.style.cssText = "display:inline-block;overflow:hidden;vertical-align:bottom;padding:.08em .12em .18em;margin:-.08em -.12em -.18em";
      const i = document.createElement("span"); i.className = cls; i.style.display = "inline-block"; i.append(node); o.append(i); return o;
    };
    root.querySelectorAll(".sw").forEach((el) => [...el.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => { if (w) f.append(/^\s+$/.test(w) ? document.createTextNode(" ") : mask(document.createTextNode(w), "wi")); });
        n.replaceWith(f);
      } else if (n.nodeType === 1 && !n.hasAttribute("data-keep")) { const ph = document.createComment(""); n.replaceWith(ph); ph.replaceWith(mask(n, "wi")); }
    }));
    root.querySelectorAll(".sc").forEach((el) => { el.innerHTML = [...el.textContent].map((c) => `<span class="ci" style="display:inline-block">${c === " " ? "&nbsp;" : esc(c)}</span>`).join(""); });
  }

  const pic = (el, src) => new Promise((ok, no) => { el.onload = () => ok(); el.onerror = () => no(new Error("cannot load " + src)); el.src = src; });

  window.StageWeb = { define: (name, def) => { DEFS[name] = def; }, H };

  window.edit3d = {
    /* the effect `name` with these options (every option has a default; unknown ones are ignored) */
    async load(name, props) {
      if (!DEFS[name]) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = encodeURIComponent(name) + ".js"; s.onload = ok; s.onerror = () => no(new Error("no web edit effect " + name)); document.head.append(s); });
      const d = DEFS[name]; if (!d) throw new Error("no web edit effect " + name);
      const V = Object.assign({}, d.defaults || {});
      for (const [k, v] of Object.entries(props || {})) if (k in V) V[k] = String(v);
      $("fxcss").textContent = d.css || "";
      $("grade").innerHTML = d.grade ? d.grade(V, H) : "";
      $("behind").innerHTML = d.behind ? d.behind(V, H) : "";
      $("front").innerHTML = d.front ? d.front(V, H) : "";
      split($("root"));
      await document.fonts.ready;
      const dur = d.duration || 3.4;
      if (master) master.kill();
      gsap.set(["#behind", "#front"], { clearProps: "all" });
      master = gsap.timeline({ paused: true });
      const tl = gsap.timeline(); d.anim(tl, V, H); master.add(tl, 0);
      // a slow push for the whole effect, so the world keeps breathing after the entrances
      master.to("#behind", { scale: 1.035, duration: dur, ease: "none" }, 0).fromTo("#front", { y: 0 }, { y: -10, duration: dur, ease: "none", immediateRender: false }, 0);
      cur = { name, dur, top: d.frontTop || 1200 };
      return { duration: dur };
    },
    /* one frame: t in seconds of the effect, n = a new number per frame (the pictures are re-read), head = the face.
       The looks are laid out for a head whose chin is above y 1175 (a medium shot). In a closer shot the front layer slides
       down just under the chin (at most LIFT px), so its words never sit on the face. */
    async frame(q) {
      const k = "?n=" + q.n, h = q.head || {}, LIFT = 360;
      const chin = Number.isFinite(h.y) && Number.isFinite(h.h) ? h.y + h.h * .42 : 0;
      $("lift").style.transform = `translateY(${Math.round(Math.max(0, Math.min(LIFT, chin + 30 - cur.top)))}px)`;
      await Promise.all([pic($("room"), "/__in/frame.jpg" + k), pic($("person"), "/__in/person.png" + k), pic($("shadow"), "/__in/person.png" + k)]);
      master.seek(Math.max(0, Math.min(q.t, cur.dur)), false);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    },
  };
})();
