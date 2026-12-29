/* 29 Dec 2026 (Logan): "3D animations showing how it looks for each add-on".
   A generic saloon drawn in three.js, slowly turning, with the body kit parts for the picked
   package shown in red. Not the customer's actual model — a shape to show where each part goes.
   Loaded only on the body kit step. */
(function () {
  var THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
  var state = { pkg: 'full', parts: {}, ready: false, el: null, raf: 0, auto: true, cycle: 0 };
  var PKG = {
    full: ['splitter', 'skirts', 'diffuser', 'spoiler'],
    half: ['splitter', 'diffuser'],
    front: ['splitter'],
    rear: ['diffuser', 'spoiler'],
    skirts: ['skirts']
  };
  var NAMES = { full: 'Full body kit', half: 'Half kit — front and back', front: 'Front only', rear: 'Back only', skirts: 'Side skirts only' };
  var ORDER = ['full', 'half', 'front', 'rear', 'skirts'];

  function colourOf(c) {
    var m = { BLACK: 0x15171a, WHITE: 0xf2f3f5, SILVER: 0xc4c8ce, GREY: 0x6c7178, GRAY: 0x6c7178, BLUE: 0x1f4fa8, RED: 0xb3151b,
      GREEN: 0x245c3a, YELLOW: 0xe8c21b, ORANGE: 0xe0661b, BROWN: 0x5a3a24, BEIGE: 0xd8c7a3, GOLD: 0xc9a54a, PURPLE: 0x5b2a7a,
      BRONZE: 0x8a5a2b, MAROON: 0x5e0f16, TURQUOISE: 0x1aa6a0, PINK: 0xe07aa8, CREAM: 0xefe6cf, MULTI: 0xc4c8ce };
    var k = String(c || '').toUpperCase().split(/[^A-Z]/)[0];
    return m[k] != null ? m[k] : 0xd9dce1;
  }
  function build(T, el) {
    var w = el.clientWidth || 600, h = el.clientHeight || 240;
    var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.outputColorSpace = T.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(32, w / h, 0.1, 100);
    cam.position.set(5.4, 2.3, 5.4); cam.lookAt(0, 0.6, 0);
    scene.add(new T.HemisphereLight(0xffffff, 0x777780, 1.0)); var back = new T.DirectionalLight(0xdfe8ff, 0.8); back.position.set(-6, 4, -5); scene.add(back);
    var sun = new T.DirectionalLight(0xffffff, 1.4); sun.position.set(5, 8, 4); scene.add(sun);

    var car = new T.Group(); scene.add(car);
    var opt = state.opt || {};
    var paint = new T.MeshPhysicalMaterial({ color: colourOf(opt.colour), metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
    var glass = new T.MeshPhysicalMaterial({ color: 0x0e131b, metalness: 0.2, roughness: 0.05, clearcoat: 1 });
    var tyre = new T.MeshStandardMaterial({ color: 0x141416, roughness: 0.92 });
    var rim = new T.MeshStandardMaterial({ color: 0xb9bec6, metalness: 0.9, roughness: 0.22 });
    var trim = new T.MeshStandardMaterial({ color: 0x111214, roughness: 0.6 });
    var lamp = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 0.9 });
    var tail = new T.MeshStandardMaterial({ color: 0x7a0b0b, emissive: 0xd01818, emissiveIntensity: 0.7 });
    var kit = new T.MeshStandardMaterial({ color: 0xd0362b, metalness: 0.2, roughness: 0.4, emissive: 0x400a06 });

    // Side profiles (x along the car, front at +x; y up). One per body shape.
    var SH = {
      saloon: { L: 4.7, W: 1.82, wb: [1.42, -1.5], r: 0.36,
        body: [[-2.35,0.34],[2.3,0.34],[2.45,0.5],[2.42,0.78],[2.2,0.92],[1.0,1.02],[0.3,1.5],[-0.95,1.52],[-1.7,1.08],[-2.32,1.02],[-2.42,0.7]],
        glass: [[0.95,1.04],[0.33,1.46],[-0.92,1.48],[-1.6,1.09]] },
      hatch: { L: 4.25, W: 1.79, wb: [1.3, -1.32], r: 0.34,
        body: [[-2.1,0.34],[2.08,0.34],[2.2,0.5],[2.17,0.78],[1.95,0.92],[0.85,1.03],[0.15,1.5],[-1.55,1.5],[-2.08,1.28],[-2.16,0.7]],
        glass: [[0.8,1.05],[0.18,1.46],[-1.5,1.46],[-1.98,1.27],[-2.0,1.08]] },
      suv: { L: 4.55, W: 1.86, wb: [1.38, -1.4], r: 0.4,
        body: [[-2.25,0.42],[2.25,0.42],[2.36,0.6],[2.32,1.0],[2.05,1.12],[0.95,1.22],[0.3,1.78],[-1.7,1.8],[-2.22,1.55],[-2.3,0.85]],
        glass: [[0.9,1.24],[0.33,1.74],[-1.65,1.76],[-2.12,1.54],[-2.14,1.3]] },
      coupe: { L: 4.5, W: 1.85, wb: [1.38, -1.42], r: 0.36,
        body: [[-2.25,0.32],[2.25,0.32],[2.4,0.46],[2.37,0.72],[2.15,0.84],[0.9,0.96],[0.05,1.36],[-0.8,1.38],[-1.9,1.0],[-2.25,0.96],[-2.33,0.66]],
        glass: [[0.85,0.98],[0.08,1.32],[-0.78,1.34],[-1.75,1.01]] },
      estate: { L: 4.8, W: 1.82, wb: [1.45, -1.55], r: 0.36,
        body: [[-2.4,0.34],[2.35,0.34],[2.5,0.5],[2.47,0.78],[2.25,0.92],[1.05,1.02],[0.35,1.5],[-2.05,1.48],[-2.4,1.2],[-2.46,0.7]],
        glass: [[1.0,1.04],[0.38,1.46],[-2.0,1.44],[-2.3,1.2],[-2.32,1.06]] }
    };
    var S = SH[opt.shape] || SH.saloon, W = S.W;
    function shapeOf(pts) { var s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath(); return s; }
    var body = new T.Mesh(new T.ExtrudeGeometry(shapeOf(S.body), { depth: W - 0.24, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 6, curveSegments: 12 }), paint);
    body.position.z = -(W - 0.24) / 2; car.add(body);
    var gl = new T.Mesh(new T.ExtrudeGeometry(shapeOf(S.glass), { depth: W - 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), glass);
    gl.position.set(0, 0.02, -(W - 0.2) / 2); car.add(gl);
    var fx = S.body[2][0], rx = S.body[0][0], ly = (S.body[2][1] + S.body[3][1]) / 2 + 0.06;
    // Lights, grille, mirrors
    [1, -1].forEach(function (sd) {
      var hl = new T.Mesh(new T.BoxGeometry(0.06, 0.09, 0.42), lamp); hl.position.set(fx + 0.06, ly, sd * (W / 2 - 0.3)); car.add(hl);
      var tl = new T.Mesh(new T.BoxGeometry(0.06, 0.1, 0.45), tail); tl.position.set(rx - 0.12, ly + 0.1, sd * (W / 2 - 0.3)); car.add(tl);
      var mr = new T.Mesh(new T.BoxGeometry(0.16, 0.1, 0.16), paint); mr.position.set(S.glass[0][0] - 0.12, S.glass[0][1] + 0.08, sd * (W / 2 + 0.06)); car.add(mr);
    });
    var gr = new T.Mesh(new T.BoxGeometry(0.05, 0.16, W * 0.42), trim); gr.position.set(fx + 0.07, ly - 0.14, 0); car.add(gr);
    // Wheels with spokes
    [[S.wb[0], 1], [S.wb[0], -1], [S.wb[1], 1], [S.wb[1], -1]].forEach(function (p) {
      var wg = new T.Group(); wg.position.set(p[0], S.r, p[1] * (W / 2 - 0.02)); car.add(wg);
      var tr = new T.Mesh(new T.TorusGeometry(S.r - 0.09, 0.1, 14, 32), tyre); wg.add(tr);
      var dk = new T.Mesh(new T.CylinderGeometry(S.r - 0.12, S.r - 0.12, 0.2, 28), rim); dk.rotation.x = Math.PI / 2; wg.add(dk);
      for (var k = 0; k < 5; k++) { var sp = new T.Mesh(new T.BoxGeometry(0.05, S.r * 1.3, 0.04), trim); sp.rotation.z = k * Math.PI * 2 / 5; sp.position.z = p[1] * 0.105; wg.add(sp); }
      var hub = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.23, 12), trim); hub.rotation.x = Math.PI / 2; wg.add(hub);
    });
    // Kit parts
    function part(geo, x, y, z) { var m = new T.Mesh(geo, kit); m.position.set(x, y, z); car.add(m); return m; }
    var P = {};
    var by = S.body[0][1], sk = (S.wb[0] - S.wb[1]) - S.r * 2 - 0.1, sx = (S.wb[0] + S.wb[1]) / 2;
    P.splitter = [part(new T.BoxGeometry(0.3, 0.05, W), fx + 0.04, by - 0.03, 0)];
    P.skirts = [part(new T.BoxGeometry(sk, 0.12, 0.08), sx, by + 0.02, W / 2 + 0.04), part(new T.BoxGeometry(sk, 0.12, 0.08), sx, by + 0.02, -(W / 2 + 0.04))];
    var diff = [part(new T.BoxGeometry(0.34, 0.05, W - 0.2), rx - 0.06, by - 0.02, 0)];
    for (var i = -2; i <= 2; i++) diff.push(part(new T.BoxGeometry(0.3, 0.14, 0.03), rx - 0.08, by + 0.05, i * 0.3));
    P.diffuser = diff;
    var top = S.body[S.body.length - 2], spx = top[0] + 0.15, spy = top[1] + 0.12;
    P.spoiler = [part(new T.BoxGeometry(0.36, 0.04, W - 0.2), spx, spy + 0.08, 0),
                 part(new T.BoxGeometry(0.06, 0.12, 0.04), spx + 0.04, spy + 0.02, 0.55), part(new T.BoxGeometry(0.06, 0.12, 0.04), spx + 0.04, spy + 0.02, -0.55)];
    state.parts = P;
    // Shadow disc
    var sh = new T.Mesh(new T.CircleGeometry(3, 40), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.08 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.001; scene.add(sh);

    var t0 = performance.now();
    function frame(now) {
      if (!document.body.contains(el)) { cancelAnimationFrame(state.raf); renderer.dispose(); state.ready = false; return; }
      car.rotation.y = ((now - t0) / 1000) * 0.45;
      var pulse = 0.25 + 0.2 * Math.sin(now / 300); kit.emissiveIntensity = pulse;
      if (state.auto && now - state.cycle > 2600) { state.cycle = now; var n = ORDER[(ORDER.indexOf(state.pkg) + 1) % ORDER.length]; apply(n); }
      renderer.render(scene, cam);
      state.raf = requestAnimationFrame(frame);
    }
    state.ready = true; apply(state.pkg); state.raf = requestAnimationFrame(frame);
  }

  function apply(pkg) {
    if (!PKG[pkg]) return;
    state.pkg = pkg;
    Object.keys(state.parts).forEach(function (k) {
      var on = PKG[pkg].indexOf(k) !== -1;
      state.parts[k].forEach(function (m) { m.visible = on; });
    });
    if (state.el) { var lab = state.el.parentNode && state.el.parentNode.querySelector('.kq-kit3d-label'); if (lab) lab.textContent = NAMES[pkg] + ' — shown in red'; }
  }

  window.KitPreview = {
    mount: function (el, opt) {
      state.opt = opt || {};
      if (!el || el.getAttribute('data-on')) return;
      el.setAttribute('data-on', '1'); state.el = el; state.auto = true; state.cycle = performance.now();
      import(THREE_URL).then(function (T) { build(T, el); }).catch(function () { el.style.display = 'none'; });
    },
    show: function (pkg, hold) { state.auto = !hold; state.cycle = performance.now(); if (state.ready) apply(pkg); else state.pkg = pkg; }
  };
})();
