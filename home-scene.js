(function () {
  "use strict";
  var errBox = document.getElementById("err");
  function fail() {
    window.HomeHub.setGraphics("unavailable");
    errBox.textContent = "Space is taking a little rest.";
  }
  if (typeof THREE === "undefined") {
    fail("The scene could not load. Reload, or choose an adventure below.");
    return;
  }
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  /* ---------- audio (procedural, no files) ---------- */
  var AC = null,
    soundOn = true,
    audioNodes = new Set(),
    effectsGeneration = 0,
    lost = false,
    pointers = new Map(),
    pinchStart = 0,
    pinchRadius = 0;
  function isPlaying() {
    return (
      window.HomeHub.playing &&
      !document.hidden &&
      !lost &&
      !document.querySelector("dialog[open]")
    );
  }
  function stopEffects() {
    effectsGeneration++;
    audioNodes.forEach(function (node) {
      try {
        node.stop();
      } catch (_) {}
    });
    audioNodes.clear();
    if (AC) AC.suspend().catch(function () {});
    keys = {};
    dragging = false;
    panning = false;
    pointers.clear();
    if (party) setTheme(THEMES.indexOf(theme), true);
    party = false;
    if (partyBtn) partyBtn.classList.remove("on");
    [bursts, waves, beams].forEach(function (effects) {
      effects.forEach(function (effect) {
        scene.remove(effect.m);
        effect.m.geometry.dispose();
        effect.m.material.dispose();
      });
      effects.length = 0;
    });
    pulse = 1;
    shake = 0;
    coreGroup.scale.setScalar(1);
    lastDraw = 0;
    wake();
  }
  function trackAudio(node) {
    audioNodes.add(node);
    node.onended = function () {
      audioNodes.delete(node);
    };
  }
  function laterEffect(fn, ms) {
    var token = effectsGeneration;
    setTimeout(function () {
      if (token === effectsGeneration && isPlaying()) fn();
    }, ms);
  }
  function ac() {
    if (!isPlaying()) return null;
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        AC = null;
      }
    }
    if (AC && AC.state === "suspended") {
      AC.resume().catch(function () {});
    }
    return AC;
  }
  function blip(f, d, type, v, slide) {
    if (!soundOn || !isPlaying()) return;
    var a = ac();
    if (!a) return;
    try {
      var o = a.createOscillator(),
        g = a.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f, a.currentTime);
      if (slide)
        o.frequency.exponentialRampToValueAtTime(
          Math.max(30, slide),
          a.currentTime + d,
        );
      g.gain.setValueAtTime(v || 0.07, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d);
      o.connect(g);
      g.connect(a.destination);
      trackAudio(o);
      o.start();
      o.stop(a.currentTime + d + 0.02);
    } catch (e) {}
  }
  function boom() {
    if (!soundOn || !isPlaying()) return;
    var a = ac();
    if (!a) return;
    try {
      var len = Math.floor(a.sampleRate * 0.28),
        buf = a.createBuffer(1, len, a.sampleRate),
        d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      }
      var s = a.createBufferSource();
      s.buffer = buf;
      var g = a.createGain();
      g.gain.value = 0.22;
      var f = a.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 900;
      s.connect(f);
      f.connect(g);
      g.connect(a.destination);
      trackAudio(s);
      s.start();
    } catch (e) {}
  }

  /* ---------- renderer / scene ---------- */
  var container = document.getElementById("scene-container");
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02030a);
  scene.fog = new THREE.FogExp2(0x02030a, 0.009);
  var camera = new THREE.PerspectiveCamera(
    58,
    innerWidth / innerHeight,
    0.1,
    500,
  );
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (e) {
    fail("WebGL unavailable: " + e.message);
    return;
  }
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2.5));
  window.__maxAniso = renderer.capabilities.getMaxAnisotropy();
  try {
    if (window.matchMedia && window.matchMedia("(pointer:coarse)").matches)
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  } catch (e) {}
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);
  var canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    "3D space playground. Drag to turn; scroll or pinch to zoom. Use WASD or arrow keys to fly.",
  );
  canvas.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  /* lights */
  scene.add(new THREE.AmbientLight(0x36466a, 0.75));
  scene.add(new THREE.HemisphereLight(0x8fc2ff, 0x140a26, 0.5));
  var key = new THREE.DirectionalLight(0xffffff, 1.45);
  key.position.set(9, 14, 8);
  key.castShadow = true;
  key.shadow.mapSize.width = 1024;
  key.shadow.mapSize.height = 1024;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 60;
  scene.add(key);
  var coreLight = new THREE.PointLight(0x00f0ff, 2.0, 34);
  coreLight.position.set(0, 2.4, 0);
  scene.add(coreLight);
  var rimLight = new THREE.PointLight(0xff2d78, 1.1, 46);
  rimLight.position.set(-9, 5, -8);
  scene.add(rimLight);

  /* ground */
  var grid = new THREE.GridHelper(64, 64, 0x236f94, 0x101a36);
  grid.material.transparent = true;
  grid.material.opacity = 0.14;
  grid.position.y = -2.3;
  scene.add(grid);
  var floorDisc = new THREE.Mesh(
    new THREE.CircleGeometry(30, 96),
    new THREE.MeshBasicMaterial({
      color: 0x02030a,
      transparent: true,
      opacity: 0.9,
    }),
  );
  floorDisc.rotation.x = -Math.PI / 2;
  floorDisc.position.y = -2.32;
  floorDisc.receiveShadow = true;
  scene.add(floorDisc);

  /* stars */
  var starSprite = (function () {
    var c = document.createElement("canvas");
    c.width = c.height = 64;
    var x = c.getContext("2d"),
      g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.7)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  function makeStars(n, rMin, rMax, size, color, op) {
    var g = new THREE.BufferGeometry(),
      a = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var r = rMin + Math.random() * (rMax - rMin),
        th = Math.random() * Math.PI * 2,
        ph = Math.acos(2 * Math.random() - 1);
      a[i * 3] = r * Math.sin(ph) * Math.cos(th);
      a[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.85 - 3;
      a[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    var p = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: color,
        size: size * 2.2,
        map: starSprite,
        transparent: true,
        opacity: op,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(p);
    return p;
  }
  var stars1 = makeStars(1500, 50, 170, 0.62, 0xbfe6ff, 0.82);
  var stars2 = makeStars(480, 45, 130, 1.08, 0xffffff, 0.72);

  /* Milky Way depth: a broad, very faint population of stars sits behind
     the playable scene. The layered density keeps it soft at a distance and
     lets brighter stars sparkle through instead of forming a flat texture. */
  var galaxyField = (function () {
    var n = 2600;
    try {
      if (window.matchMedia && window.matchMedia("(pointer:coarse)").matches)
        n = 900;
    } catch (e) {}
    var g = new THREE.BufferGeometry(),
      a = new Float32Array(n * 3),
      cols = new Float32Array(n * 3);
    var warm = new THREE.Color(0xffd9ad),
      cool = new THREE.Color(0x9cc8ff),
      white = new THREE.Color(0xffffff);
    for (var i = 0; i < n; i++) {
      var r = 105 + Math.random() * 255,
        th = Math.random() * Math.PI * 2;
      var spread = (Math.random() + Math.random() + Math.random() - 1.5) * 34;
      a[i * 3] = Math.cos(th) * r;
      a[i * 3 + 1] = spread;
      a[i * 3 + 2] = Math.sin(th) * r;
      var c = Math.random() < 0.22 ? warm : Math.random() < 0.42 ? cool : white,
        b = 0.22 + Math.random() * 0.48;
      cols[i * 3] = c.r * b;
      cols[i * 3 + 1] = c.g * b;
      cols[i * 3 + 2] = c.b * b;
    }
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    var p = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: 1.15,
        map: starSprite,
        vertexColors: true,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    var grp = new THREE.Group();
    grp.add(p);
    grp.rotation.x = 1.04;
    grp.rotation.z = 0.2;
    scene.add(grp);
    return grp;
  })();

  /* themes */
  var THEMES = [
    { name: "cyan", c: 0x00f0ff, e: 0x01333b, ring: 0x54fbff },
    { name: "magenta", c: 0xff2d78, e: 0x430012, ring: 0xff8fbf },
    { name: "lime", c: 0x86ff2e, e: 0x153a00, ring: 0xc9ff8a },
    { name: "amber", c: 0xffa726, e: 0x3a1c00, ring: 0xffd694 },
  ];
  var theme = THEMES[0];
  function radialTex(inner) {
    var c = document.createElement("canvas");
    c.width = c.height = 256;
    var x = c.getContext("2d"),
      g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.28, inner);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    var t = new THREE.CanvasTexture(c);
    if (window.__maxAniso) t.anisotropy = window.__maxAniso;
    return t;
  }

  function milkyWayTex() {
    var c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    var x = c.getContext("2d");
    for (var i = 0; i < 180; i++) {
      var px = Math.random() * 1024,
        center =
          256 + Math.sin(px * 0.008) * 34 + Math.sin(px * 0.021 + 1.4) * 18;
      var py = center + (Math.random() - 0.5) * 72,
        rw = 18 + Math.random() * 70,
        rh = 5 + Math.random() * 18;
      var g = x.createRadialGradient(px, py, 0, px, py, rw);
      g.addColorStop(
        0,
        "rgba(212,222,255," + (0.025 + Math.random() * 0.06) + ")",
      );
      g.addColorStop(
        0.52,
        "rgba(130,153,220," + (0.012 + Math.random() * 0.025) + ")",
      );
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g;
      x.beginPath();
      x.ellipse(px, py, rw, rh, Math.random() * 3.14, 0, 6.29);
      x.fill();
    }
    for (var j = 0; j < 260; j++) {
      var sx = Math.random() * 1024,
        sy = 256 + Math.sin(sx * 0.008) * 34 + (Math.random() - 0.5) * 86;
      x.fillStyle = "rgba(255,244,218," + (0.035 + Math.random() * 0.11) + ")";
      x.fillRect(sx, sy, 0.5 + Math.random() * 1.2, 0.5 + Math.random() * 1.2);
    }
    var t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  }

  /* glowing reactor veins (grayscale → auto-tints with theme emissive) */
  function coreVeins() {
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    var x = c.getContext("2d");
    x.fillStyle = "#161616";
    x.fillRect(0, 0, 256, 128);
    x.lineCap = "round";
    for (var i = 0; i < 70; i++) {
      x.strokeStyle = "rgba(255,255,255," + (0.25 + Math.random() * 0.5) + ")";
      x.lineWidth = 0.6 + Math.random() * 2.2;
      try {
        x.shadowColor = "rgba(255,255,255,0.8)";
        x.shadowBlur = 4 + Math.random() * 6;
      } catch (e) {}
      var sx = Math.random() * 256,
        sy = Math.random() * 128;
      x.beginPath();
      x.moveTo(sx, sy);
      x.bezierCurveTo(
        sx + (Math.random() - 0.5) * 90,
        sy + (Math.random() - 0.5) * 60,
        sx + (Math.random() - 0.5) * 90,
        sy + (Math.random() - 0.5) * 60,
        sx + (Math.random() - 0.5) * 140,
        sy + (Math.random() - 0.5) * 80,
      );
      x.stroke();
    }
    try {
      x.shadowBlur = 0;
    } catch (e) {}
    for (var j = 0; j < 40; j++) {
      x.fillStyle = "rgba(255,255,255," + (0.3 + Math.random() * 0.5) + ")";
      x.beginPath();
      x.arc(
        Math.random() * 256,
        Math.random() * 128,
        0.6 + Math.random() * 1.8,
        0,
        6.29,
      );
      x.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  /* core */
  var coreGroup = new THREE.Group();
  coreGroup.position.set(0, 1.7, 0);
  scene.add(coreGroup);
  var planet = new THREE.Mesh(
    new THREE.SphereGeometry(2.25, 72, 72),
    new THREE.MeshStandardMaterial({
      color: theme.c,
      metalness: 0.68,
      roughness: 0.34,
      emissive: theme.e,
      emissiveIntensity: 0.78,
    }),
  );
  planet.material.emissiveMap = coreVeins();
  planet.material.needsUpdate = true;
  planet.castShadow = true;
  coreGroup.add(planet);
  var wire = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 20, 14),
    new THREE.MeshBasicMaterial({
      color: theme.c,
      wireframe: true,
      transparent: true,
      opacity: 0.1,
    }),
  );
  coreGroup.add(wire);
  var ring1 = new THREE.Mesh(
    new THREE.RingGeometry(2.95, 3.5, 96),
    new THREE.MeshBasicMaterial({
      color: theme.ring,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    }),
  );
  ring1.rotation.x = Math.PI / 2.3;
  coreGroup.add(ring1);
  var ring2 = new THREE.Mesh(
    new THREE.RingGeometry(3.9, 3.98, 96),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    }),
  );
  ring2.rotation.x = Math.PI / 1.85;
  ring2.rotation.y = 0.5;
  coreGroup.add(ring2);
  var glowMat = new THREE.SpriteMaterial({
    map: radialTex("rgba(0,240,255,0.8)"),
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  var glow = new THREE.Sprite(glowMat);
  glow.scale.set(8.6, 8.6, 1);
  coreGroup.add(glow);
  var knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(4.7, 0.14, 130, 12),
    new THREE.MeshBasicMaterial({
      color: theme.c,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    }),
  );
  knot.position.y = 1.7;
  scene.add(knot);

  /* distant nebula veils — broad, soft gas clouds for depth */
  var nebSprites = [];
  [
    [0x433a9a, -18, 14, -92, 62, 0.055, 0.06, 0.0],
    [0x0d5968, 26, -4, -128, 78, 0.045, 0.05, 2.1],
    [0x7c245b, 4, 18, -154, 68, 0.035, 0.07, 4.2],
    [0x263d8a, -34, -12, -175, 56, 0.028, 0.04, 1.3],
    [0x83502c, 36, 22, -210, 82, 0.018, 0.05, 3.0],
  ].forEach(function (nd) {
    var m = new THREE.SpriteMaterial({
      map: radialTex("rgba(255,255,255,0.9)"),
      color: nd[0],
      transparent: true,
      opacity: nd[5],
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    var s = new THREE.Sprite(m);
    s.position.set(nd[1], nd[2], nd[3]);
    s.scale.set(nd[4], nd[4] * 0.62, 1);
    scene.add(s);
    nebSprites.push({ s: s, bx: nd[1], amp: nd[6], ph: nd[7], base: nd[0] });
  });
  var milkyVeil = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: milkyWayTex(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  milkyVeil.position.set(0, 4, -205);
  milkyVeil.scale.set(210, 70, 1);
  scene.add(milkyVeil);

  /* A compact rotating dust disk gives the core a natural galactic halo.
     It is deliberately sparse near the center so the interactive core keeps
     a clean silhouette. */
  var galaxyDust = (function () {
    var n = 1300,
      g = new THREE.BufferGeometry(),
      a = new Float32Array(n * 3),
      cols = new Float32Array(n * 3);
    var c1 = new THREE.Color(0x7bb7d9),
      c2 = new THREE.Color(0xffc58c),
      c3 = new THREE.Color(0xb8a6ff);
    for (var i = 0; i < n; i++) {
      var r = 3.0 + Math.pow(Math.random(), 0.72) * 8.8,
        th = Math.random() * Math.PI * 2;
      var arm = Math.sin(th * 2.0 + r * 0.55) * 0.34;
      r += arm + (Math.random() - 0.5) * 0.42;
      a[i * 3] = Math.cos(th) * r;
      a[i * 3 + 1] = 1.7 + (Math.random() - 0.5) * (0.18 + r * 0.075);
      a[i * 3 + 2] = Math.sin(th) * r * 0.58;
      var c = Math.random() < 0.18 ? c2 : Math.random() < 0.42 ? c3 : c1,
        b = 0.28 + Math.random() * 0.52;
      cols[i * 3] = c.r * b;
      cols[i * 3 + 1] = c.g * b;
      cols[i * 3 + 2] = c.b * b;
    }
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    var p = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: 0.1,
        map: starSprite,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(p);
    return p;
  })();

  /* shell */
  var PN = 520,
    pg = new THREE.BufferGeometry(),
    pa = new Float32Array(PN * 3);
  for (var pi = 0; pi < PN; pi++) {
    var prad = 3.1 + Math.random() * 2.3,
      pth = Math.random() * Math.PI * 2,
      pph = Math.acos(2 * Math.random() - 1);
    pa[pi * 3] = prad * Math.sin(pph) * Math.cos(pth);
    pa[pi * 3 + 1] = prad * Math.cos(pph) * 0.7 + 1.7;
    pa[pi * 3 + 2] = prad * Math.sin(pph) * Math.sin(pth);
  }
  pg.setAttribute("position", new THREE.BufferAttribute(pa, 3));
  var shellMat = new THREE.PointsMaterial({
    color: theme.c,
    size: 0.085,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  scene.add(new THREE.Points(pg, shellMat));
  var shell = scene.children[scene.children.length - 1];

  /* rocks */
  var rocks = new THREE.Group();
  scene.add(rocks);
  var rockGeo = new THREE.IcosahedronGeometry(1, 1);
  var hovered = null;
  function spawnRock(x, y, z) {
    var warmRock = Math.random() < 0.18;
    var m = new THREE.Mesh(
      rockGeo,
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(
          warmRock ? 0.05 + Math.random() * 0.06 : 0.58 + Math.random() * 0.08,
          warmRock ? 0.45 : 0.3,
          0.3 + Math.random() * 0.22,
        ),
        roughness: 0.86,
        metalness: 0.16,
        flatShading: false,
        emissive: 0x000000,
      }),
    );
    m.scale.setScalar(0.28 + Math.random() * 0.48);
    var beltAngle = Math.random() * Math.PI * 2,
      beltRadius = 8 + Math.random() * 5;
    m.position.set(
      x !== undefined ? x : Math.cos(beltAngle) * beltRadius,
      y !== undefined ? y : -0.8 + Math.random() * 1.8,
      z !== undefined ? z : Math.sin(beltAngle) * beltRadius,
    );
    m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    m.castShadow = true;
    m.userData = {
      spin: 0.25 + Math.random() * 0.9,
      ph: Math.random() * 6.28,
      baseY: m.position.y,
      label: "ROCK-" + Math.floor(1000 + Math.random() * 9000),
    };
    rocks.add(m);
    return m;
  }
  for (var ri = 0; ri < 26; ri++) spawnRock();
  function setRockCount(n) {
    while (rocks.children.length < n) spawnRock();
    while (rocks.children.length > n) {
      var m = rocks.children[rocks.children.length - 1];
      rocks.remove(m);
      m.material.dispose();
    }
  }

  /* bursts / waves / beams */
  var bursts = [];
  // A paused scene gives a still sparkle, then releases its temporary geometry.
  function parkEffect(effect, list, delay) {
    if (!paused) return;
    lastDraw = 0;
    wake();
    laterEffect(function () {
      var index = list.indexOf(effect);
      if (index < 0) return;
      scene.remove(effect.m);
      effect.m.geometry.dispose();
      effect.m.material.dispose();
      list.splice(index, 1);
      pulse = 1;
      coreGroup.scale.setScalar(1);
      lastDraw = 0;
      wake();
    }, delay);
  }
  function burst(pos, hex) {
    var n = 46,
      g = new THREE.BufferGeometry(),
      p = new Float32Array(n * 3),
      v = [];
    for (var j = 0; j < n; j++) {
      p[j * 3] = pos.x;
      p[j * 3 + 1] = pos.y;
      p[j * 3 + 2] = pos.z;
      v.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.2) * 9,
          (Math.random() - 0.5) * 9,
        ),
      );
      if (paused) {
        p[j * 3] += v[j].x * 0.18;
        p[j * 3 + 1] += v[j].y * 0.18;
        p[j * 3 + 2] += v[j].z * 0.18;
      }
    }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    var m = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: hex,
        size: 0.16,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    scene.add(m);
    var effect = { m: m, v: v, life: 0 };
    bursts.push(effect);
    parkEffect(effect, bursts, 900);
  }
  var waves = [];
  function shockwave(pos, hex) {
    var m = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.55, 56),
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    m.position.copy(pos);
    m.rotation.x = -Math.PI / 2;
    scene.add(m);
    if (paused) m.scale.setScalar(4);
    var effect = { m: m, t: 0 };
    waves.push(effect);
    parkEffect(effect, waves, 900);
  }
  var beams = [];
  function beam(a, b, hex) {
    var dir = new THREE.Vector3().subVectors(b, a),
      len = dir.length();
    if (len < 0.01) return;
    var geo = new THREE.CylinderGeometry(0.05, 0.05, 1, 8, 1, true);
    var mat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    var m = new THREE.Mesh(geo, mat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.scale.set(1, len, 1);
    m.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    scene.add(m);
    var effect = { m: m, t: 0 };
    beams.push(effect);
    parkEffect(effect, beams, 350);
  }

  /* drone */
  var drone = new THREE.Group();
  drone.position.set(5.2, -0.7, 5.6);
  scene.add(drone);
  var hull = new THREE.Mesh(
    new THREE.ConeGeometry(0.3, 1.2, 18),
    new THREE.MeshStandardMaterial({
      color: 0xff2d78,
      metalness: 0.85,
      roughness: 0.3,
      emissive: 0x4a0010,
      emissiveIntensity: 0.9,
    }),
  );
  hull.rotation.x = Math.PI / 2;
  hull.castShadow = true;
  drone.add(hull);
  var engGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex("rgba(255,150,20,0.95)"),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  engGlow.scale.set(1.3, 1.3, 1);
  engGlow.position.z = 0.8;
  drone.add(engGlow);
  var TN = 34,
    tArr = new Float32Array(TN * 3),
    tg = new THREE.BufferGeometry();
  for (var tni = 0; tni < TN; tni++) {
    tArr[tni * 3] = drone.position.x;
    tArr[tni * 3 + 1] = drone.position.y;
    tArr[tni * 3 + 2] = drone.position.z;
  }
  tg.setAttribute("position", new THREE.BufferAttribute(tArr, 3));
  var trail = new THREE.Line(
    tg,
    new THREE.LineBasicMaterial({
      color: 0xffa726,
      transparent: true,
      opacity: 0.55,
    }),
  );
  scene.add(trail);

  /* ---------- custom orbit + pan + focus + chase ---------- */
  var target = new THREE.Vector3(0, 1.1, 0),
    targetGoal = null;
  var yaw = 0.75,
    pitch = 0.42,
    radius = 15.5,
    tYaw = yaw,
    tPitch = pitch,
    tRadius = radius;
  var autoOrbit = true,
    orbitSpeed = 0.12,
    dragging = false,
    panning = false,
    movedPx = 0,
    lastX = 0,
    lastY = 0;
  var chase = false;
  var HOME = {
    yaw: 0.75,
    pitch: 0.42,
    radius: 15.5,
    target: new THREE.Vector3(0, 1.1, 0),
  };
  function applyCam() {
    if (paused) {
      yaw = tYaw;
      pitch = tPitch;
      radius = tRadius;
      if (targetGoal) {
        target.copy(targetGoal);
        targetGoal = null;
      }
    } else {
      yaw += (tYaw - yaw) * 0.09;
      pitch += (tPitch - pitch) * 0.09;
      radius += (tRadius - radius) * 0.1;
    }
    if (targetGoal) {
      target.lerp(targetGoal, 0.12);
      if (target.distanceTo(targetGoal) < 0.05) targetGoal = null;
    }
    if (chase) {
      target.lerp(drone.position, 0.08);
    }
    var cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    camera.position.set(
      target.x + radius * cp * Math.sin(yaw),
      target.y + radius * sp,
      target.z + radius * cp * Math.cos(yaw),
    );
    if (shake > 0.003) {
      camera.position.x += (Math.random() - 0.5) * shake * 0.7;
      camera.position.y += (Math.random() - 0.5) * shake * 0.7;
      camera.position.z += (Math.random() - 0.5) * shake * 0.4;
    }
    camera.lookAt(target);
  }
  function panBy(dx, dy) {
    var s = radius / 900;
    var fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    var right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize();
    var up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    target.addScaledVector(right, -dx * s * 60);
    target.addScaledVector(up, dy * s * 60);
    targetGoal = null;
    chase = false;
    syncChaseBtn();
  }
  canvas.addEventListener("pointerdown", function (e) {
    if (!isPlaying()) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}
    if (pointers.size === 2) {
      var pair = Array.from(pointers.values());
      pinchStart = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y);
      pinchRadius = tRadius;
      movedPx = 10;
      return;
    }
    if (dragging) return;
    dragging = true;
    movedPx = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    panning = e.button === 2 || e.shiftKey;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {}
    ac();
  });
  window.addEventListener("pointermove", function (e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
    mouseNX = (e.clientX / innerWidth) * 2 - 1;
    mouseNY = -(e.clientY / innerHeight) * 2 + 1;
    if (!isPlaying() || !dragging || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2) {
      var pair = Array.from(pointers.values());
      var distance = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y);
      if (distance > 0 && pinchStart > 0)
        tRadius = clamp((pinchRadius * pinchStart) / distance, 5.5, 42);
      movedPx = 10;
      lastDraw = 0;
      wake();
      return;
    }
    var dx = e.clientX - lastX,
      dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    movedPx += Math.abs(dx) + Math.abs(dy);
    if (panning || e.buttons === 2) {
      panBy(dx, dy);
    } else {
      tYaw -= dx * 0.0052;
      tPitch = clamp(tPitch + dy * 0.0042, 0.08, 1.42);
    }
    lastDraw = 0;
    wake();
  });
  window.addEventListener("pointerup", function (e) {
    var was = dragging;
    pointers.delete(e.pointerId);
    if (pointers.size) {
      var remaining = Array.from(pointers.values())[0];
      lastX = remaining.x;
      lastY = remaining.y;
      movedPx = 10;
      return;
    }
    dragging = false;
    panning = false;
    if (isPlaying() && was && movedPx < 7) {
      handleClick(e.clientX, e.clientY);
      lastDraw = 0;
      wake();
    }
  });
  window.addEventListener("pointercancel", function () {
    dragging = false;
    panning = false;
    pointers.clear();
  });
  canvas.addEventListener(
    "wheel",
    function (e) {
      if (!isPlaying()) return;
      e.preventDefault();
      tRadius = clamp(tRadius * (1 + e.deltaY * 0.0011), 5.5, 42);
      wake();
    },
    { passive: false },
  );
  canvas.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });
  canvas.addEventListener("dblclick", function (e) {
    if (!isPlaying()) return;
    var o = pick(e.clientX, e.clientY);
    if (o) {
      targetGoal = (o === planet ? coreGroup.position : o.position).clone();
      chase = false;
      syncChaseBtn();
      showToast(o === planet ? "Focus · CORE" : "Focus · " + o.userData.label);
      blip(660, 0.12, "sine", 0.06, 990);
      lastDraw = 0;
      wake();
    }
  });

  /* ---------- picking ---------- */
  var ray = new THREE.Raycaster(),
    mouseNX = -2,
    mouseNY = -2,
    mouseX = 0,
    mouseY = 0;
  var tooltip = document.getElementById("tooltip"),
    toast = document.getElementById("toast"),
    infocard = document.getElementById("infocard");
  var score = 0,
    best = 0,
    scoreEl = document.getElementById("score"),
    bestEl = document.getElementById("best");
  try {
    best = parseInt(localStorage.getItem("nebula-best") || "0", 10) || 0;
  } catch (e) {
    best = 0;
  }
  bestEl.textContent = best;
  var pulse = 1,
    toastH = null,
    meteorT = 4;
  var party = false,
    partyT = 0,
    shake = 0,
    comboN = 0,
    comboLast = 0;
  var BOOM_COLORS = [
    0xffcf3f, 0xff5a5a, 0x5ad66f, 0x3fb9ff, 0xc77bff, 0xffffff, 0xffa726,
  ];
  function addShake(n) {
    if (paused) return;
    shake = Math.min(1.4, shake + n);
  }
  function showToast(t) {
    toast.textContent = t;
    toast.classList.add("show");
    clearTimeout(toastH);
    toastH = setTimeout(function () {
      toast.classList.remove("show");
    }, 1700);
  }
  function bump(n) {
    score += n;
    scoreEl.textContent = score;
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      try {
        localStorage.setItem("nebula-best", String(best));
      } catch (e) {}
    }
  }
  function pick(cx, cy) {
    var r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((cx - r.left) / r.width) * 2 - 1,
        -((cy - r.top) / r.height) * 2 + 1,
      ),
      camera,
    );
    var hits = ray.intersectObjects([planet].concat(rocks.children), false);
    return hits.length ? hits[0].object : null;
  }
  function vaporize(o, byLaser) {
    var p = o.position.clone();
    burst(p, 0xffb300);
    shockwave(p, 0xffb300);
    boom();
    addShake(0.22);
    var now = performance.now();
    comboN = now - comboLast < 2500 ? comboN + 1 : 1;
    comboLast = now;
    var base = byLaser ? 8 : 5,
      bonus = comboN >= 3 ? comboN * 2 : 0;
    rocks.remove(o);
    o.material.dispose();
    bump(base + bonus);
    showToast(
      comboN >= 3
        ? "🔥 COMBO x" +
            comboN +
            "  " +
            o.userData.label +
            " vaporized  +" +
            (base + bonus)
        : o.userData.label + " vaporized  " + (byLaser ? "+8" : "+5"),
    );
    spawnRock();
    spawnRock();
  }
  function handleClick(cx, cy) {
    ac();
    if (!isPlaying()) return;
    var o = pick(cx, cy);
    if (!o) return;
    if (o === planet) {
      pulse = 2.3;
      shockwave(coreGroup.position, theme.c);
      burst(coreGroup.position, theme.c);
      bump(10);
      addShake(0.5);
      showToast("CORE OVERDRIVE  +10");
      blip(220, 0.3, "sawtooth", 0.07, 880);
    } else vaporize(o, false);
  }
  function fireLaser() {
    ac();
    var from = drone.position.clone();
    from.y += 0.15;
    var bestR = null,
      bd = 1e9,
      bi;
    for (bi = 0; bi < rocks.children.length; bi++) {
      var r = rocks.children[bi],
        d = r.position.distanceTo(from);
      if (d < bd) {
        bd = d;
        bestR = r;
      }
    }
    if (bestR && bd < 34) {
      beam(from, bestR.position.clone(), 0x7df9ff);
      burst(bestR.position.clone(), 0x7df9ff);
      shockwave(bestR.position.clone(), theme.c);
      vaporize(bestR, true);
      blip(1400, 0.18, "square", 0.05, 220);
    } else {
      var fwd = new THREE.Vector3(
        Math.sin(drone.rotation.y) * -1,
        0.05,
        Math.cos(drone.rotation.y) * -1,
      ).normalize();
      var to = from.clone().addScaledVector(fwd, 22);
      beam(from, to, 0x7df9ff);
      blip(1400, 0.12, "square", 0.04, 300);
      showToast("No target in range");
    }
  }
  function fireworks(silent) {
    ac();
    var pos = new THREE.Vector3(
      (Math.random() - 0.5) * 14,
      2.5 + Math.random() * 5.5,
      (Math.random() - 0.5) * 14,
    );
    if (paused) pos.copy(target).lerp(camera.position, 0.45);
    var hex = BOOM_COLORS[(Math.random() * BOOM_COLORS.length) | 0];
    burst(pos, hex);
    if (Math.random() < 0.5) shockwave(pos, hex);
    if (!silent) {
      boom();
      blip(600 + Math.random() * 900, 0.25, "triangle", 0.05, 1800);
    }
    addShake(0.15);
    if (!silent) {
      bump(2);
      showToast("🎆 Fireworks  +2");
    }
  }
  function meteorStorm() {
    ac();
    addShake(0.8);
    showToast("☄️ METEOR STORM!");
    blip(180, 0.5, "sawtooth", 0.08, 60);
    for (var i = 0; i < 12; i++) {
      (function (k) {
        laterEffect(function () {
          var m = spawnRock(
            (Math.random() - 0.5) * 22,
            8 + Math.random() * 4,
            (Math.random() - 0.5) * 22,
          );
          burst(m.position.clone(), k % 2 ? 0xffa726 : 0xff5a5a);
          shockwave(m.position.clone(), 0xffa726);
          boom();
          addShake(0.12);
        }, k * 95);
      })(i);
    }
    document.getElementById("o-rocks").textContent = rocks.children.length;
    try {
      document.getElementById("r-rocks").value = Math.min(
        80,
        rocks.children.length,
      );
    } catch (e) {}
  }
  function supernova() {
    ac();
    pulse = 3.2;
    addShake(1.2);
    var cols = [theme.c, 0xffffff, 0xff5a5a];
    for (var i = 0; i < 3; i++) {
      (function (k) {
        laterEffect(function () {
          var off = new THREE.Vector3(
            (Math.random() - 0.5) * 4,
            1.7 + (Math.random() - 0.5) * 3,
            (Math.random() - 0.5) * 4,
          );
          burst(off, cols[k % cols.length]);
          shockwave(coreGroup.position, cols[k % cols.length]);
          boom();
          blip(150 + k * 120, 0.4, "sawtooth", 0.09, 900);
        }, k * 180);
      })(i);
    }
    var oldExp = renderer.toneMappingExposure;
    renderer.toneMappingExposure = 2;
    document.getElementById("o-exp").textContent = "2.00";
    laterEffect(function () {
      renderer.toneMappingExposure = oldExp;
      document.getElementById("o-exp").textContent = oldExp.toFixed(2);
    }, 450);
    bump(25);
    showToast("💥 SUPERNOVA  +25");
  }
  function clearHover() {
    if (hovered && hovered !== planet) {
      hovered.material.emissive.setHex(0x000000);
    }
    hovered = null;
  }

  /* ---------- keys ---------- */
  var keys = {};
  window.addEventListener("keydown", function (e) {
    if (
      !isPlaying() ||
      !e.key ||
      e.repeat ||
      e.target.closest("button,a,input,summary")
    )
      return;
    var k = e.key.toLowerCase();
    keys[k] = true;
    if (k === " ") {
      e.preventDefault();
    }
    ac();
    if (k === "f") fireLaser();
    if (k === "g") fireworks(false);
    if (k === "n") supernova();
    if (k === "p") toggleParty();
    if (k === "r") {
      goHome();
    }
    if (k === "m") {
      setSound(!soundOn);
    }
    if (k === "h") {
      document.body.classList.toggle("ui-hidden");
    }
    if (k === "t") {
      setTheme((THEMES.indexOf(theme) + 1) % THEMES.length);
    }
    if (k === "1" || k === "2" || k === "3" || k === "4") {
      setTheme((parseInt(k, 10) - 1) % THEMES.length);
    }
    if (k === " " || k === "c") {
      targetGoal = null;
    }
    wake();
  });
  window.addEventListener("keyup", function (e) {
    if (e.key) keys[e.key.toLowerCase()] = false;
  });

  /* ---------- state + UI ---------- */
  var speed = 1,
    glowAmt = 1,
    driftAmt = 1,
    gravity = 0,
    paused = window.HomeHub.motionPaused;
  var isCoarse = false;
  try {
    isCoarse =
      window.matchMedia && window.matchMedia("(pointer:coarse)").matches;
  } catch (e) {}
  var prBase = Math.min(devicePixelRatio || 1, isCoarse ? 2 : 2.5);
  var qSteps = [prBase, 1.5, 1.25, 1].filter(function (v, i, a) {
    return v <= prBase && a.indexOf(v) === i;
  });
  var qLevel = 0,
    qAuto = true,
    qT = 0,
    qAnnounced = false;
  function bindRange(id, out, fn, fmt) {
    var r = document.getElementById(id),
      o = document.getElementById(out);
    r.addEventListener("input", function () {
      var v = parseFloat(r.value);
      o.textContent = fmt(v);
      fn(v);
    });
  }
  bindRange(
    "r-speed",
    "o-speed",
    function (v) {
      speed = v;
    },
    function (v) {
      return v.toFixed(2) + "×";
    },
  );
  bindRange(
    "r-glow",
    "o-glow",
    function (v) {
      glowAmt = v;
    },
    function (v) {
      return v.toFixed(2);
    },
  );
  bindRange(
    "r-drift",
    "o-drift",
    function (v) {
      driftAmt = v;
    },
    function (v) {
      return v.toFixed(2) + "×";
    },
  );
  bindRange(
    "r-exp",
    "o-exp",
    function (v) {
      renderer.toneMappingExposure = v;
    },
    function (v) {
      return v.toFixed(2);
    },
  );
  bindRange(
    "r-stars",
    "o-stars",
    function (v) {
      stars1.material.opacity = 0.8 * v;
      stars2.material.opacity = 0.65 * v;
    },
    function (v) {
      return v.toFixed(2);
    },
  );
  bindRange(
    "r-grid",
    "o-grid",
    function (v) {
      grid.material.opacity = v;
    },
    function (v) {
      return v.toFixed(2);
    },
  );
  bindRange(
    "r-rocks",
    "o-rocks",
    function (v) {
      setRockCount(Math.round(v));
    },
    function (v) {
      return String(Math.round(v));
    },
  );
  bindRange(
    "r-grav",
    "o-grav",
    function (v) {
      gravity = v;
    },
    function (v) {
      return (v >= 0 ? "+" : "") + v.toFixed(2);
    },
  );
  bindRange(
    "r-fov",
    "o-fov",
    function (v) {
      camera.fov = v;
      camera.updateProjectionMatrix();
    },
    function (v) {
      return v + "°";
    },
  );
  bindRange(
    "r-os",
    "o-os",
    function (v) {
      orbitSpeed = v;
    },
    function (v) {
      return v.toFixed(2);
    },
  );

  function setBtn(id, on) {
    var b = document.getElementById(id);
    if (b) b.classList.toggle("on", !!on);
  }
  function toggle(id, initial, fn) {
    var b = document.getElementById(id),
      on = !!initial;
    setBtn(id, on);
    b.addEventListener("click", function () {
      on = !on;
      setBtn(id, on);
      fn(on);
      ac();
    });
  }
  toggle("b-orbit", true, function (on) {
    autoOrbit = on;
  });
  toggle("b-rocks", true, function (on) {
    rocks.visible = on;
  });
  toggle("b-trail", true, function (on) {
    trail.visible = on;
  });
  toggle("b-shadow", true, function (on) {
    key.castShadow = on;
  });
  toggle("b-quality", true, function (on) {
    qAuto = on;
    qLevel = 0;
    qT = 0;
    renderer.setPixelRatio(on ? prBase : 1);
  });
  toggle("b-sound", true, function (on) {
    setSound(on);
    if (on) blip(520, 0.1, "sine", 0.06, 780);
  });
  function setSound(on) {
    soundOn = on;
    setBtn("b-sound", on);
    if (!on) {
      audioNodes.forEach(function (node) {
        try {
          node.stop();
        } catch (_) {}
      });
      audioNodes.clear();
    }
  }
  var pauseBtn = document.getElementById("b-pause");

  document.getElementById("b-add").addEventListener("click", function () {
    var m = spawnRock(
      drone.position.x + (Math.random() - 0.5) * 4,
      drone.position.y + 2,
      drone.position.z + (Math.random() - 0.5) * 4,
    );
    document.getElementById("o-rocks").textContent = rocks.children.length;
    document.getElementById("r-rocks").value = rocks.children.length;
    showToast(m.userData.label + " deployed");
    blip(440, 0.1, "triangle", 0.06, 660);
  });
  document.getElementById("b-clear").addEventListener("click", function () {
    while (rocks.children.length) {
      var m = rocks.children.pop();
      m.material.dispose();
    }
    clearHover();
    document.getElementById("o-rocks").textContent = "0";
    document.getElementById("r-rocks").value = 0;
    showToast("Field cleared");
  });
  document.getElementById("b-reset").addEventListener("click", goHome);
  document.getElementById("b-fire").addEventListener("click", fireLaser);
  document.getElementById("b-shock").addEventListener("click", function () {
    shockwave(coreGroup.position, theme.c);
    pulse = 1.8;
    boom();
    addShake(0.3);
    showToast("Shockwave");
  });
  var partyBtn = document.getElementById("b-party");
  function toggleParty() {
    party = !party;
    partyT = 0;
    if (partyBtn) partyBtn.classList.toggle("on", party);
    if (party) {
      showToast("🎉 PARTY MODE on!");
      blip(523, 0.12, "square", 0.05, 1046);
      laterEffect(function () {
        if (party) blip(659, 0.12, "square", 0.05, 1318);
      }, 130);
      laterEffect(function () {
        if (party) blip(784, 0.2, "square", 0.05, 1568);
      }, 260);
    } else {
      showToast("Party off");
      setTheme(THEMES.indexOf(theme));
    }
    ac();
  }
  if (partyBtn) partyBtn.addEventListener("click", toggleParty);
  document.getElementById("b-boom").addEventListener("click", function () {
    fireworks(false);
  });
  document.getElementById("b-storm").addEventListener("click", meteorStorm);
  document.getElementById("b-nova").addEventListener("click", supernova);

  function goHome() {
    chase = false;
    syncChaseBtn();
    targetGoal = null;
    target.copy(HOME.target);
    tYaw = HOME.yaw;
    tPitch = HOME.pitch;
    tRadius = HOME.radius;
    showToast("Camera reset");
  }
  function flyTo(y, p, r, t) {
    chase = false;
    syncChaseBtn();
    targetGoal = t ? t.clone() : null;
    if (t) targetGoal && 0;
    tYaw = y;
    tPitch = p;
    tRadius = r;
    if (t) {
      target.copy(t);
      targetGoal = null;
    }
  }
  document.getElementById("v-over").addEventListener("click", function () {
    chase = false;
    syncChaseBtn();
    targetGoal = null;
    target.set(0, 1.1, 0);
    tYaw = 0.75;
    tPitch = 0.42;
    tRadius = 15.5;
  });
  document.getElementById("v-top").addEventListener("click", function () {
    chase = false;
    syncChaseBtn();
    targetGoal = null;
    target.set(0, 1, 0);
    tYaw = 0.7;
    tPitch = 1.35;
    tRadius = 17;
  });
  document.getElementById("v-core").addEventListener("click", function () {
    chase = false;
    syncChaseBtn();
    targetGoal = null;
    target.copy(coreGroup.position);
    tYaw = 0.5;
    tPitch = 0.25;
    tRadius = 7;
  });
  var chaseBtn = document.getElementById("v-chase");
  function syncChaseBtn() {
    chaseBtn.classList.toggle("on", chase);
  }
  chaseBtn.addEventListener("click", function () {
    chase = !chase;
    syncChaseBtn();
    targetGoal = null;
    showToast(chase ? "Chase cam · drone" : "Chase off");
  });

  var panel = document.getElementById("panel");
  document.getElementById("panelToggle").addEventListener("click", function () {
    var closed = panel.classList.toggle("hidden");
    panel.inert = closed;
    this.setAttribute("aria-expanded", String(!closed));
    if (!closed) panel.querySelector("input,button").focus();
  });
  window.addEventListener("keydown", function (event) {
    if (document.querySelector("dialog[open]")) return;
    if (event.key === "Escape" && !panel.classList.contains("hidden")) {
      panel.classList.add("hidden");
      panel.inert = true;
      var toggle = document.getElementById("panelToggle");
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }
  });
  if (innerWidth < 720) panel.classList.add("hidden");

  var themeBox = document.getElementById("themes");
  function setTheme(idx, quiet) {
    theme = THEMES[idx];
    planet.material.color.setHex(theme.c);
    planet.material.emissive.setHex(theme.e);
    wire.material.color.setHex(theme.c);
    ring1.material.color.setHex(theme.ring);
    knot.material.color.setHex(theme.c);
    shellMat.color.setHex(theme.c);
    coreLight.color.setHex(theme.c);
    glowMat.map = radialTex("#" + theme.c.toString(16).padStart(6, "0"));
    glowMat.needsUpdate = true;
    for (var ni2 = 0; ni2 < nebSprites.length; ni2++) {
      var nb2 = nebSprites[ni2];
      nb2.s.material.color
        .setHex(nb2.base)
        .lerp(new THREE.Color(theme.c), 0.35);
    }
    var dots = themeBox.querySelectorAll(".dot");
    for (var d = 0; d < dots.length; d++) {
      dots[d].classList.toggle("on", d === idx);
      dots[d].setAttribute("aria-pressed", String(d === idx));
    }
    document.documentElement.style.setProperty(
      "--accent",
      "#" + theme.c.toString(16).padStart(6, "0"),
    );
    if (!quiet) {
      showToast("Theme · " + theme.name);
      blip(500 + idx * 120, 0.1, "sine", 0.05, 900);
    }
  }
  THEMES.forEach(function (t, idx) {
    var el = document.createElement("button");
    el.type = "button";
    el.setAttribute("aria-label", t.name + " theme");
    el.className = "dot" + (idx === 0 ? " on" : "");
    var hex = "#" + t.c.toString(16).padStart(6, "0");
    el.style.background = hex;
    el.style.boxShadow = "0 0 10px " + hex;
    el.title = t.name;
    el.addEventListener("click", function () {
      setTheme(idx);
    });
    el.setAttribute("aria-pressed", String(idx === 0));
    themeBox.appendChild(el);
  });
  laterEffect(function () {
    var h = document.getElementById("hint");
    if (h) h.style.opacity = "0.6";
  }, 8000);

  /* ---------- loop ---------- */
  var clock = new THREE.Clock(),
    fpsEl = document.getElementById("fps"),
    marker = document.getElementById("marker");
  var frames = 0,
    fpsT = 0,
    first = true,
    intro = 1,
    raf = 0,
    lastDraw = 0,
    sceneTime = 0;
  function wake() {
    if (!raf && !document.hidden && !lost) raf = requestAnimationFrame(animate);
  }
  var startYaw = tYaw - 0.9,
    startR = tRadius + 9;
  // Open at the final camera position; the launcher is ready immediately.
  var projV = new THREE.Vector3();

  function animate(now) {
    raf = 0;
    if (document.hidden || lost) return;
    // On the start screen the planet has the graphics chip to itself.
    if (window.HomeHub.planet && !window.HomeHub.playing && !first) return;
    if (!paused) wake();
    if (
      !paused &&
      lastDraw &&
      now - lastDraw < 1000 / (window.HomeHub.playing ? 30 : 15) - 1
    )
      return;
    lastDraw = now;
    var rawDt = Math.min(clock.getDelta(), 0.08),
      dt = paused ? 0 : rawDt * speed;
    if (!paused) sceneTime += rawDt;
    var t = sceneTime;
    if (paused) coreGroup.scale.setScalar(pulse);
    if (shake > 0) shake = Math.max(0, shake - rawDt * 2.2);
    if (party && !paused) {
      partyT += rawDt;
      var hue = (t * 0.15) % 1;
      planet.material.color.setHSL(hue, 0.85, 0.6);
      coreLight.color.setHSL(hue, 0.9, 0.6);
      shellMat.color.setHSL((hue + 0.15) % 1, 0.9, 0.65);
      knot.material.color.setHSL((hue + 0.5) % 1, 0.85, 0.6);
      if (partyT > 0.8) {
        partyT = 0;
        fireworks(true);
      }
    }

    if (intro < 1) {
      intro = Math.min(1, intro + rawDt * 0.4);
      var e = 1 - Math.pow(1 - intro, 3);
      tYaw = startYaw + (HOME.yaw - startYaw) * e;
      tRadius = startR + (HOME.radius - startR) * e;
    } else if (autoOrbit && !dragging && !paused) {
      tYaw += rawDt * orbitSpeed;
    }

    /* drone */
    if (!paused) {
      var mx =
        (keys.d || keys.arrowright ? 1 : 0) -
        (keys.a || keys.arrowleft ? 1 : 0);
      var mz =
        (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
      var my = (keys[" "] ? 1 : 0) - (keys.c || keys.shift ? 1 : 0);
      drone.position.x = clamp(drone.position.x + mx * rawDt * 7.5, -19, 19);
      drone.position.z = clamp(drone.position.z - mz * rawDt * 7.5, -19, 19);
      drone.position.y = clamp(drone.position.y + my * rawDt * 6, -1.6, 12);
      drone.position.y += Math.sin(t * 3.1) * rawDt * 0.3;
      if (mx || mz) drone.rotation.y = Math.atan2(mx, -mz);
      else drone.rotation.y += rawDt * 0.5;
      engGlow.scale.setScalar(1.15 + Math.sin(t * 20) * 0.22 * glowAmt);
      var tp = tg.attributes.position.array;
      for (var k = TN - 1; k > 0; k--) {
        tp[k * 3] = tp[(k - 1) * 3];
        tp[k * 3 + 1] = tp[(k - 1) * 3 + 1];
        tp[k * 3 + 2] = tp[(k - 1) * 3 + 2];
      }
      tp[0] = drone.position.x;
      tp[1] = drone.position.y;
      tp[2] = drone.position.z;
      tg.attributes.position.needsUpdate = true;
    }

    /* core */
    if (!paused) {
      pulse += (1 - pulse) * Math.min(1, rawDt * 2.4);
      var prox =
        1 - clamp(camera.position.distanceTo(coreGroup.position) / 26, 0, 1);
      coreGroup.scale.setScalar(
        pulse * (1 + Math.sin(t * 2.1) * 0.04 * glowAmt + prox * 0.1),
      );
      planet.rotation.y += dt * 0.35;
      wire.rotation.y -= dt * 0.1;
      ring1.rotation.z += dt * 0.22;
      ring2.rotation.z -= dt * 0.16;
      knot.rotation.y += dt * 0.07 * driftAmt;
      galaxyDust.rotation.y += dt * 0.035 * driftAmt;
      galaxyDust.rotation.z = Math.sin(t * 0.08) * 0.035;
      for (var ni = 0; ni < nebSprites.length; ni++) {
        var nb = nebSprites[ni];
        nb.s.position.x = nb.bx + Math.sin(t * 0.05 + nb.ph) * 2 * nb.amp * 10;
      }
      /* ambient meteors — silent light-streaks with glowing heads, no score */
      meteorT -= rawDt;
      if (meteorT <= 0) {
        meteorT = 6 + Math.random() * 7;
        var mhex = BOOM_COLORS[(Math.random() * BOOM_COLORS.length) | 0];
        var mhead = new THREE.Vector3(
          (Math.random() - 0.5) * 24,
          4 + Math.random() * 6,
          (Math.random() - 0.5) * 24,
        );
        var mdir = new THREE.Vector3(
          Math.random() - 0.5,
          -0.25 - Math.random() * 0.2,
          Math.random() - 0.5,
        ).normalize();
        beam(
          mhead.clone().addScaledVector(mdir, -3 - Math.random() * 2),
          mhead,
          mhex,
        );
        burst(mhead, mhex);
      }
      shell.rotation.y -= dt * 0.1 * driftAmt;
      stars1.rotation.y += dt * 0.004;
      stars2.rotation.y -= dt * 0.005;
      coreLight.intensity =
        (1.7 + Math.sin(t * 3.1) * 0.45 * glowAmt + prox * 1.3) * glowAmt;
      glow.material.opacity = clamp(
        0.55 + prox * 0.35 + Math.sin(t * 2.3) * 0.07 * glowAmt,
        0,
        1,
      );
      rimLight.intensity = 1.05 + Math.sin(t * 1.25) * 0.3;

      if (rocks.visible && rocks.children.length) {
        for (var rc = 0; rc < rocks.children.length; rc++) {
          var m = rocks.children[rc];
          m.rotation.x += dt * 0.35 * m.userData.spin;
          m.rotation.y += dt * 0.45 * m.userData.spin;
          if (gravity !== 0) {
            var toC = new THREE.Vector3().subVectors(
              coreGroup.position,
              m.position,
            );
            var dist = toC.length();
            if (dist > 4.6) {
              toC.normalize();
              m.position.addScaledVector(toC, gravity * dt * 1.4);
              m.userData.baseY = m.position.y;
            }
          }
          m.position.y =
            m.userData.baseY + Math.sin(t * 0.8 + m.userData.ph) * 0.45;
        }
      }
      var bi, bj;
      for (bi = bursts.length - 1; bi >= 0; bi--) {
        var B = bursts[bi];
        B.life += rawDt;
        var bp = B.m.geometry.attributes.position.array;
        for (bj = 0; bj < B.v.length; bj++) {
          bp[bj * 3] += B.v[bj].x * rawDt;
          bp[bj * 3 + 1] += B.v[bj].y * rawDt;
          bp[bj * 3 + 2] += B.v[bj].z * rawDt;
          B.v[bj].multiplyScalar(0.985);
        }
        B.m.geometry.attributes.position.needsUpdate = true;
        B.m.material.opacity = Math.max(0, 1 - B.life / 0.85);
        if (B.life > 0.85) {
          scene.remove(B.m);
          B.m.geometry.dispose();
          B.m.material.dispose();
          bursts.splice(bi, 1);
        }
      }
      for (var wi = waves.length - 1; wi >= 0; wi--) {
        var W = waves[wi];
        W.t += rawDt * 1.5;
        W.m.scale.setScalar(1 + W.t * 10);
        W.m.material.opacity = Math.max(0, 0.9 - W.t);
        if (W.t >= 1) {
          scene.remove(W.m);
          W.m.geometry.dispose();
          W.m.material.dispose();
          waves.splice(wi, 1);
        }
      }
      for (var li = beams.length - 1; li >= 0; li--) {
        var L = beams[li];
        L.t += rawDt * 7;
        L.m.material.opacity = Math.max(0, 0.95 - L.t);
        L.m.scale.x = L.m.scale.z = Math.max(0.01, 1 - L.t * 0.7);
        if (L.t >= 1) {
          scene.remove(L.m);
          L.m.geometry.dispose();
          L.m.material.dispose();
          beams.splice(li, 1);
        }
      }
    }

    /* hover */
    if (isPlaying() && !paused && frames % 3 === 0 && !dragging) {
      var hov = pick(mouseX, mouseY);
      clearHover();
      if (hov) {
        hovered = hov;
        document.body.style.cursor = "pointer";
        if (hov !== planet) hov.material.emissive.setHex(0x3a2400);
        tooltip.style.display = "block";
        tooltip.style.left = mouseX + 14 + "px";
        tooltip.style.top = mouseY + 12 + "px";
        if (hov === planet) {
          tooltip.textContent =
            "◆ NEBULA CORE — click for overdrive · double-click to focus";
          infocard.style.display = "block";
          infocard.innerHTML =
            "<b>NEBULA CORE</b><br>type · reactor<br>status · " +
            (pulse > 1.4 ? "OVERDRIVE" : "stable");
        } else {
          tooltip.textContent =
            "▲ " + hov.userData.label + " — click / F to vaporize";
          infocard.style.display = "block";
          infocard.innerHTML =
            "<b>" +
            hov.userData.label +
            "</b><br>size · " +
            hov.scale.x.toFixed(2) +
            "<br>spin · " +
            hov.userData.spin.toFixed(2) +
            " rad/s<br>dist · " +
            hov.position.distanceTo(camera.position).toFixed(1) +
            "m";
        }
      } else {
        tooltip.style.display = "none";
        document.body.style.cursor = "default";
        infocard.style.display = "none";
      }
    }
    if (dragging) tooltip.style.display = "none";

    applyCam();

    /* drone marker */
    projV.copy(drone.position).project(camera);
    if (projV.z < 1) {
      marker.style.display = "block";
      marker.style.left = (projV.x * 0.5 + 0.5) * innerWidth + "px";
      marker.style.top = (-projV.y * 0.5 + 0.5) * innerHeight + "px";
    } else marker.style.display = "none";

    renderer.render(scene, camera);
    if (first) {
      first = false;
      window.HomeHub.setGraphics("ready");
    }
    frames++;
    fpsT += rawDt;
    if (fpsT >= 0.5) {
      var fpsN = Math.round(frames / fpsT);
      fpsEl.textContent = paused ? "II" : String(fpsN);
      frames = 0;
      fpsT = 0;
      if (qAuto && !paused) {
        if (
          fpsN < (window.HomeHub.playing ? 22 : 11) &&
          qLevel < qSteps.length - 1
        ) {
          qT++;
          if (qT >= 4) {
            qLevel++;
            renderer.setPixelRatio(qSteps[qLevel]);
            qT = 0;
            if (!qAnnounced) {
              qAnnounced = true;
              showToast("⚡ Performance mode on");
            }
          }
        } else if (fpsN > (window.HomeHub.playing ? 28 : 14) && qLevel > 0) {
          qT--;
          if (qT <= -8) {
            qLevel--;
            renderer.setPixelRatio(qSteps[qLevel]);
            qT = 0;
          }
        } else qT = 0;
      }
    }
  }

  window.addEventListener("resize", function () {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    lastDraw = 0;
    wake();
  });

  applyCam();
  function syncHomeScene() {
    paused = window.HomeHub.motionPaused;
    if (paused || !window.HomeHub.playing) {
      stopEffects();
      clearHover();
      tooltip.style.display = "none";
      infocard.style.display = "none";
      toast.classList.remove("show");
      document.body.style.cursor = "";
      renderer.toneMappingExposure = parseFloat(
        document.getElementById("r-exp").value,
      );
    }
    rocks.visible =
      window.HomeHub.playing &&
      document.getElementById("b-rocks").classList.contains("on");
    drone.visible = window.HomeHub.playing;
    trail.visible =
      window.HomeHub.playing &&
      document.getElementById("b-trail").classList.contains("on");
    grid.visible = window.HomeHub.playing;
    floorDisc.visible = window.HomeHub.playing;
    lastDraw = 0;
    clock.getDelta();
    wake();
  }
  window.addEventListener("homestatechange", syncHomeScene);
  syncHomeScene();
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stopEffects();
      cancelAnimationFrame(raf);
      raf = 0;
    } else {
      lastDraw = 0;
      clock.getDelta();
      wake();
    }
  });
  window.addEventListener("blur", stopEffects);
  window.addEventListener("adventurenavigationopen", stopEffects);
  window.addEventListener("pagehide", function () {
    stopEffects();
    cancelAnimationFrame(raf);
    raf = 0;
  });
  window.addEventListener("pageshow", function () {
    clock.getDelta();
    lastDraw = 0;
    wake();
  });
  canvas.addEventListener("webglcontextlost", function (event) {
    event.preventDefault();
    lost = true;
    stopEffects();
    cancelAnimationFrame(raf);
    raf = 0;
    fail();
  });
  canvas.addEventListener("webglcontextrestored", function () {
    lost = false;
    window.HomeHub.setGraphics("ready");
    lastDraw = 0;
    clock.getDelta();
    wake();
  });
  // Paused camera and scene controls still render their requested final state.
  document.getElementById("panel").addEventListener("input", function () {
    lastDraw = 0;
    wake();
  });
  document.getElementById("panel").addEventListener("click", function () {
    lastDraw = 0;
    wake();
  });
  wake();
})();
