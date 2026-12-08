/* The smallest working 3D edit effect: a ball orbits the person (behind, then in front), a box spins at the lens, a puffed word floats
   behind the head. Copy it to start a new one. Not listed in the catalog. */
Stage3D.define("_example", {
  duration: 3.7,
  fonts: [["Titan One", "../../../themes/comic/fonts/files/TitanOne-Regular.ttf"]],
  defaults: { word: "3D", color: "#E4412B" },
  setup(V, M) {
    const T = THREE, { roundedBox, puffGeometry } = Stage3D;
    let ball, box, ring, letter;
    return {
      samples: () => 3,
      build(S) {
        const add = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; S.scene.add(o); return o; };
        ball = add(new T.SphereGeometry(1.1, 48, 32), new T.MeshPhysicalMaterial({ color: V.color, roughness: .18, clearcoat: 1, clearcoatRoughness: .05 }));
        box = add(roundedBox(2, 2, 2, .25), new T.MeshStandardMaterial({ color: "#F2B632", roughness: .45 }));
        ring = add(new T.TorusGeometry(5, .35, 24, 120), new T.MeshStandardMaterial({ color: "#dddddd", metalness: 1, roughness: .2 }));
        letter = add(puffGeometry(700, 500, (c, w, h) => { c.font = '420px "Titan One"'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(V.word, w / 2, h / 2 + 10); }, { depth: .9, round: 62, scale: .013 }), new T.MeshPhysicalMaterial({ color: V.color, metalness: .75, roughness: .2, clearcoat: 1 }));
      },
      update(t, S) {
        const a = t * 3, h = S.head; ball.position.set(Math.cos(a) * 5, (960 - h.y) / 100, Math.sin(a) * 5); box.position.copy(S.at(820, 1500, 3)); box.rotation.set(t, t * 1.3, 0);
        ring.position.set(0, (960 - h.y) / 100, 0); ring.rotation.set(1.25, .15, 0); letter.position.copy(S.at(h.x, h.top - 180, -2)); letter.rotation.y = Math.sin(t * 2) * .5;
      },
    };
  },
});
