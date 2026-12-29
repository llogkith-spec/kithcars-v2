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

  function build(T, el) {
    var w = el.clientWidth || 600, h = el.clientHeight || 240;
    var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(32, w / h, 0.1, 100);
    cam.position.set(5.6, 2.4, 5.6); cam.lookAt(0, 0.6, 0);
    scene.add(new T.HemisphereLight(0xffffff, 0x666670, 1.1));
    var sun = new T.DirectionalLight(0xffffff, 1.4); sun.position.set(5, 8, 4); scene.add(sun);

    var car = new T.Group(); scene.add(car);
    var paint = new T.MeshStandardMaterial({ color: 0xe9ebef, metalness: 0.3, roughness: 0.35 });
    var glass = new T.MeshStandardMaterial({ color: 0x1b2230, metalness: 0.6, roughness: 0.15 });
    var tyre = new T.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    var rim = new T.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.8, roughness: 0.3 });
    var kit = new T.MeshStandardMaterial({ color: 0xd0362b, metalness: 0.2, roughness: 0.4, emissive: 0x400a06 });

    // Side profile of a saloon, extruded across the width. Length along X (front at +X).
    var L = 4.6, W = 1.8;
    var s = new T.Shape();
    s.moveTo(-2.3, 0.35); s.lineTo(2.25, 0.35); s.quadraticCurveTo(2.42, 0.4, 2.4, 0.75);
    s.lineTo(2.2, 0.95); s.lineTo(1.05, 1.05); s.lineTo(0.35, 1.55); s.lineTo(-0.95, 1.58);
    s.lineTo(-1.75, 1.12); s.lineTo(-2.3, 1.05); s.quadraticCurveTo(-2.42, 0.8, -2.3, 0.35);
    var body = new T.Mesh(new T.ExtrudeGeometry(s, { depth: W, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 3 }), paint);
    body.position.z = -W / 2; car.add(body);
    // Glasshouse
    var g = new T.Shape();
    g.moveTo(1.0, 1.08); g.lineTo(0.38, 1.5); g.lineTo(-0.92, 1.53); g.lineTo(-1.62, 1.12); g.lineTo(1.0, 1.08);
    var gl = new T.Mesh(new T.ExtrudeGeometry(g, { depth: W + 0.02, bevelEnabled: false }), glass);
    gl.position.z = -(W + 0.02) / 2; gl.position.y = 0.01; car.add(gl);
    // Wheels
    [[1.45, 1], [1.45, -1], [-1.5, 1], [-1.5, -1]].forEach(function (p) {
      var t = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.26, 28), tyre); t.rotation.x = Math.PI / 2;
      t.position.set(p[0], 0.36, p[1] * (W / 2 + 0.02)); car.add(t);
      var r = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.27, 20), rim); r.rotation.x = Math.PI / 2;
      r.position.copy(t.position); car.add(r);
    });
    // Kit parts
    function part(geo, x, y, z) { var m = new T.Mesh(geo, kit); m.position.set(x, y, z); car.add(m); return m; }
    var P = {};
    P.splitter = [part(new T.BoxGeometry(0.28, 0.05, W + 0.1), 2.42, 0.32, 0)];
    P.skirts = [part(new T.BoxGeometry(2.35, 0.12, 0.08), 0, 0.32, W / 2 + 0.1), part(new T.BoxGeometry(2.35, 0.12, 0.08), 0, 0.32, -(W / 2 + 0.1))];
    var diff = [part(new T.BoxGeometry(0.32, 0.05, W - 0.1), -2.4, 0.33, 0)];
    for (var i = -2; i <= 2; i++) diff.push(part(new T.BoxGeometry(0.3, 0.14, 0.03), -2.42, 0.4, i * 0.3));
    P.diffuser = diff;
    P.spoiler = [part(new T.BoxGeometry(0.35, 0.04, W - 0.1), -2.1, 1.27, 0),
                 part(new T.BoxGeometry(0.06, 0.18, 0.04), -2.05, 1.16, 0.55), part(new T.BoxGeometry(0.06, 0.18, 0.04), -2.05, 1.16, -0.55)];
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
    mount: function (el) {
      if (!el || el.getAttribute('data-on')) return;
      el.setAttribute('data-on', '1'); state.el = el; state.auto = true; state.cycle = performance.now();
      import(THREE_URL).then(function (T) { build(T, el); }).catch(function () { el.style.display = 'none'; });
    },
    show: function (pkg, hold) { state.auto = !hold; state.cycle = performance.now(); if (state.ready) apply(pkg); else state.pkg = pkg; }
  };
})();
