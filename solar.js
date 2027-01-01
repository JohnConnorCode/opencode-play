(function () {
  "use strict";
  var errBox = document.getElementById("err");
  function fail(m) {
    errBox.style.display = "block";
    errBox.textContent = m;
  }
  if (typeof THREE === "undefined") {
    fail("The space view could not start. Reload to try again.");
    document.getElementById("loader").classList.add("done");
    return;
  }
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  /* tiny blip */
  var AC = null,
    soundOn = false;
  function blip(f, d) {
    if (!soundOn) return;
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === "suspended") AC.resume();
      var o = AC.createOscillator(),
        g = AC.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.05, AC.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d);
      o.connect(g);
      g.connect(AC.destination);
      o.start();
      o.stop(AC.currentTime + d + 0.02);
    } catch (e) {}
  }

  /* ---------- scene (shared core pattern) ---------- */
  var container = document.getElementById("scene-container");
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030309);
  scene.fog = new THREE.FogExp2(0x030309, 0.0035);
  var camera = new THREE.PerspectiveCamera(
    58,
    innerWidth / innerHeight,
    0.1,
    800,
  );
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (e) {
    fail(
      "This browser cannot show the 3D view. Try a browser with WebGL enabled.",
    );
    document.getElementById("loader").classList.add("done");
    return;
  }
  renderer.setSize(innerWidth, innerHeight);
  var isCoarse = false;
  try {
    isCoarse =
      window.matchMedia && window.matchMedia("(pointer:coarse)").matches;
  } catch (e) {}
  var reduceMotion = false;
  try {
    reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {}
  var basePR = Math.min(devicePixelRatio || 1, isCoarse ? 1.5 : 2);
  renderer.setPixelRatio(basePR);
  window.__maxAniso = renderer.capabilities.getMaxAnisotropy();
  renderer.shadowMap.enabled = false;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  container.appendChild(renderer.domElement);
  var canvas = renderer.domElement;
  container.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  scene.add(new THREE.AmbientLight(0x8a93b8, 0.34));
  scene.add(new THREE.HemisphereLight(0x8fb8ff, 0x1a0f08, 0.35));
  var fillLight = new THREE.DirectionalLight(0xbfd4ff, 0.22);
  fillLight.position.set(30, 24, 18);
  scene.add(fillLight);
  var sunLight = new THREE.PointLight(0xfff2d8, 2.3, 220);
  scene.add(sunLight);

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
      a = new Float32Array(n * 3),
      cols = new Float32Array(n * 3);
    var pal = [
      new THREE.Color(color),
      new THREE.Color(0xffffff),
      new THREE.Color(0xbcd2ff),
      new THREE.Color(0xffe3c0),
    ];
    for (var i = 0; i < n; i++) {
      var r = rMin + Math.random() * (rMax - rMin),
        th = Math.random() * Math.PI * 2,
        ph = Math.acos(2 * Math.random() - 1);
      a[i * 3] = r * Math.sin(ph) * Math.cos(th);
      a[i * 3 + 1] = r * Math.cos(ph);
      a[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      var c = pal[(Math.random() * pal.length) | 0];
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    var p = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: size,
        map: starSprite,
        vertexColors: true,
        transparent: true,
        opacity: op,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(p);
    return p;
  }
  var stars1 = makeStars(1500, 90, 380, 1.5, 0xbfe0ff, 0.9);
  var stars2 = makeStars(400, 80, 300, 2.6, 0xffffff, 0.7);
  /* milky way band: dense faint points along a tilted great circle */
  var band = (function () {
    var n = 900,
      g = new THREE.BufferGeometry(),
      a = new Float32Array(n * 3),
      cols = new Float32Array(n * 3);
    var c1 = new THREE.Color(0x9fb6ff),
      c2 = new THREE.Color(0xffffff);
    for (var i = 0; i < n; i++) {
      var r = 150 + Math.random() * 150,
        th = Math.random() * Math.PI * 2;
      var spread = (Math.random() + Math.random() + Math.random() - 1.5) * 22;
      a[i * 3] = Math.cos(th) * r;
      a[i * 3 + 1] = spread;
      a[i * 3 + 2] = Math.sin(th) * r;
      var c = Math.random() < 0.5 ? c1 : c2,
        f = 0.35 + Math.random() * 0.4;
      cols[i * 3] = c.r * f;
      cols[i * 3 + 1] = c.g * f;
      cols[i * 3 + 2] = c.b * f;
    }
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    var grp = new THREE.Group();
    grp.add(
      new THREE.Points(
        g,
        new THREE.PointsMaterial({
          size: 1.3,
          map: starSprite,
          vertexColors: true,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    grp.rotation.x = 1.05;
    grp.rotation.z = 0.25;
    scene.add(grp);
    return grp;
  })();

  function radialTex(inner) {
    var c = document.createElement("canvas");
    c.width = c.height = 256;
    var x = c.getContext("2d"),
      g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.3, inner);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    var t = new THREE.CanvasTexture(c);
    if (window.__maxAniso) t.anisotropy = window.__maxAniso;
    return t;
  }

  /* ---------- procedural textures (no external assets) ---------- */
  /* PX=2 doubles canvas resolution on capable devices (mobile stays 1x for memory) */
  var PX = isCoarse ? 1 : 2,
    SEG = isCoarse ? 32 : 64;
  function canvasTex(w, h, draw) {
    var c = document.createElement("canvas");
    c.width = w * PX;
    c.height = h * PX;
    draw(c.getContext("2d"), c.width, c.height);
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    if (window.__maxAniso) t.anisotropy = window.__maxAniso;
    return t;
  }
  function speckle(x, W, H, n, colors, rMin, rMax, alpha) {
    n = Math.round(n * PX);
    for (var i = 0; i < n; i++) {
      x.globalAlpha = alpha * (0.35 + Math.random() * 0.65);
      x.fillStyle = colors[(Math.random() * colors.length) | 0];
      var r = rMin + Math.random() * (rMax - rMin);
      x.beginPath();
      x.ellipse(
        Math.random() * W,
        Math.random() * H,
        r,
        r * (0.4 + Math.random() * 0.7),
        Math.random() * 3.2,
        0,
        6.29,
      );
      x.fill();
    }
    x.globalAlpha = 1;
  }
  function wavyBands(x, W, H, bands) {
    bands.forEach(function (b) {
      for (var y = Math.floor(b.y0 * H); y < b.y1 * H; y += 2) {
        var wob =
          (Math.sin((y * 0.22) / PX + b.seed) * b.wob +
            Math.sin((y * 0.06) / PX + b.seed * 2.7) * b.wob * 1.8) *
          PX;
        x.globalAlpha =
          b.alpha * (0.8 + 0.2 * Math.sin((y * 0.5) / PX + b.seed));
        x.fillStyle = b.color;
        x.fillRect(0, y + wob, W, 2);
      }
    });
    x.globalAlpha = 1;
  }
  function craters(x, W, H, n, rMin, rMax) {
    n = Math.round(n * PX);
    for (var i = 0; i < n; i++) {
      var cx = Math.random() * W,
        cy = Math.random() * H,
        r = (rMin + Math.random() * (rMax - rMin)) * PX;
      x.globalAlpha = 0.5;
      x.strokeStyle = "rgba(255,255,255,0.5)";
      x.lineWidth = Math.max(1, r * 0.18);
      x.beginPath();
      x.arc(cx - r * 0.12, cy - r * 0.12, r, Math.PI * 0.9, Math.PI * 1.9);
      x.stroke();
      x.globalAlpha = 0.45;
      x.fillStyle = "rgba(0,0,0,0.35)";
      x.beginPath();
      x.arc(cx, cy, r * 0.82, 0, 6.29);
      x.fill();
    }
    x.globalAlpha = 1;
  }
  function moonTex() {
    return canvasTex(256, 128, function (x, W, H) {
      x.fillStyle = "#b9bdc6";
      x.fillRect(0, 0, W, H);
      speckle(x, W, H, 400, ["#8a8f99", "#d5d9e0"], 1, 5, 0.6);
      craters(x, W, H, 30, 2, 9);
    });
  }
  function nightTex() {
    return canvasTex(512, 256, function (x, W, H) {
      x.fillStyle = "#000000";
      x.fillRect(0, 0, W, H);
      for (var m = 0; m < 14; m++) {
        var mx = Math.random() * W;
        var my =
          Math.random() < 0.55
            ? H * (0.25 + Math.random() * 0.17)
            : H * (0.58 + Math.random() * 0.17);
        var spread = (0.008 + Math.random() * 0.014) * W;
        var nd = 18 + ((Math.random() * 22) | 0);
        for (var di = 0; di < nd; di++) {
          var dx =
            (Math.random() + Math.random() + Math.random() - 1.5) * spread;
          var dy =
            (Math.random() + Math.random() + Math.random() - 1.5) *
            spread *
            0.6;
          var warm = 90 + ((Math.random() * 70) | 0);
          x.globalAlpha = 0.5 + Math.random() * 0.5;
          x.fillStyle =
            "rgb(" +
            warm +
            "," +
            ((warm * 0.62) | 0) +
            "," +
            ((warm * 0.32) | 0) +
            ")";
          var dr = (0.6 + Math.random() * 1.1) * PX;
          for (var ox = -1; ox <= 1; ox++) {
            x.beginPath();
            x.arc(mx + dx + ox * W, my + dy, dr, 0, 6.29);
            x.fill();
          }
        }
      }
      x.globalAlpha = 1;
    });
  }
  function mercuryTex() {
    return canvasTex(512, 256, function (x, W, H) {
      x.fillStyle = "#9a8d82";
      x.fillRect(0, 0, W, H);
      speckle(x, W, H, 1600, ["#6f6459", "#b5a894", "#7d7268"], 1, 5, 0.55);
      craters(x, W, H, 34, 3, 12);
      var rx = W * 0.7,
        ry = H * 0.4;
      x.globalAlpha = 0.28;
      x.strokeStyle = "#e8ded0";
      x.lineWidth = Math.max(1, 1.2 * PX);
      for (var ri = 0; ri < 9; ri++) {
        var ra = (ri / 9) * 6.283 + 0.3,
          rl = (10 + Math.random() * 22) * PX;
        x.beginPath();
        x.moveTo(rx, ry);
        x.lineTo(rx + Math.cos(ra) * rl, ry + Math.sin(ra) * rl * 0.6);
        x.stroke();
      }
      x.globalAlpha = 0.85;
      x.fillStyle = "#c9bcab";
      x.beginPath();
      x.arc(rx, ry, 3.2 * PX, 0, 6.29);
      x.fill();
      x.globalAlpha = 0.22;
      x.fillStyle = "#b5a894";
      x.beginPath();
      x.ellipse(W * 0.25, H * 0.65, W * 0.14, H * 0.1, 0.3, 0, 6.29);
      x.fill();
      x.globalAlpha = 1;
    });
  }
  function venusTex() {
    return canvasTex(512, 256, function (x, W, H) {
      x.fillStyle = "#dfb973";
      x.fillRect(0, 0, W, H);
      wavyBands(x, W, H, [
        { y0: 0.1, y1: 0.35, color: "#f0d9a8", alpha: 0.5, wob: 4, seed: 1 },
        { y0: 0.4, y1: 0.6, color: "#c9a05e", alpha: 0.45, wob: 4, seed: 2 },
        { y0: 0.62, y1: 0.9, color: "#f0d9a8", alpha: 0.5, wob: 4, seed: 3 },
      ]);
      x.globalAlpha = 0.16;
      x.fillStyle = "#fff3d9";
      x.beginPath();
      x.ellipse(W * 0.35, H * 0.42, W * 0.16, H * 0.05, 0.35, 0, 6.29);
      x.fill();
      x.beginPath();
      x.ellipse(W * 0.65, H * 0.6, W * 0.13, H * 0.04, 0.35, 0, 6.29);
      x.fill();
      x.globalAlpha = 1;
      speckle(x, W, H, 120, ["#fff3d9"], 2, 7, 0.2);
    });
  }
  function earthTex() {
    return canvasTex(512, 256, function (x, W, H) {
      var g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#0a2a6e");
      g.addColorStop(0.5, "#0d4fa8");
      g.addColorStop(1, "#0a2a6e");
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
      for (var i = 0; i < 22; i++) {
        x.globalAlpha = 0.92;
        x.fillStyle = ["#3f8f3f", "#55a04d", "#a8905a", "#4a7a44", "#97854e"][
          (Math.random() * 5) | 0
        ];
        var cx0 = Math.random() * W,
          cy0 = H * 0.18 + Math.random() * H * 0.64,
          r = (6 + Math.random() * 20) * PX;
        for (var j = 0; j < 7; j++) {
          x.beginPath();
          x.ellipse(
            cx0 + (Math.random() - 0.5) * r * 2,
            cy0 + (Math.random() - 0.5) * r,
            r * (0.3 + Math.random() * 0.5),
            r * (0.25 + Math.random() * 0.4),
            Math.random() * 3,
            0,
            6.29,
          );
          x.fill();
        }
      }
      x.globalAlpha = 0.95;
      x.fillStyle = "#eef4fa";
      x.fillRect(0, 0, W, 6 * PX);
      x.fillRect(0, H - 7 * PX, W, 7 * PX);
      for (var ci = 0; ci < 90 * PX; ci++) {
        x.globalAlpha = 0.4 + Math.random() * 0.55;
        x.fillStyle = "#eef4fa";
        var ex = Math.random() * W,
          ey =
            Math.random() < 0.5
              ? Math.random() * H * 0.06
              : H - Math.random() * H * 0.06;
        x.beginPath();
        x.ellipse(
          ex,
          ey,
          (1 + Math.random() * 3) * PX,
          (0.5 + Math.random() * 1.5) * PX,
          0,
          0,
          6.29,
        );
        x.fill();
      }
      x.globalAlpha = 1;
      speckle(x, W, H, 120, ["#ffffff"], 1, 2, 0.12);
    });
  }
  function marsTex() {
    return canvasTex(512, 256, function (x, W, H) {
      x.fillStyle = "#b85a36";
      x.fillRect(0, 0, W, H);
      speckle(x, W, H, 40, ["#8a3b28", "#7a3325"], 10, 34, 0.5);
      speckle(x, W, H, 300, ["#d98a5f", "#c9713f"], 1, 4, 0.35);
      craters(x, W, H, 16, 2, 7);
      x.globalAlpha = 0.4;
      x.fillStyle = "#6e2f20";
      x.beginPath();
      x.ellipse(W * 0.42, H * 0.58, W * 0.09, H * 0.02, -0.06, 0, 6.29);
      x.fill();
      x.globalAlpha = 0.25;
      x.fillStyle = "#7d3a26";
      x.beginPath();
      x.ellipse(W * 0.42, H * 0.56, W * 0.07, H * 0.012, -0.06, 0, 6.29);
      x.fill();
      var dg = x.createLinearGradient(0, 0, 0, H * 0.45);
      dg.addColorStop(0, "rgba(40,15,8,0.25)");
      dg.addColorStop(1, "rgba(40,15,8,0)");
      x.globalAlpha = 1;
      x.fillStyle = dg;
      x.fillRect(0, 0, W, H * 0.45);
      x.globalAlpha = 0.95;
      x.fillStyle = "#f2ece2";
      x.fillRect(0, 0, W, 7 * PX);
      x.fillRect(0, H - 9 * PX, W, 9 * PX);
      for (var mi2 = 0; mi2 < 50 * PX; mi2++) {
        x.globalAlpha = 0.4 + Math.random() * 0.5;
        x.fillStyle = "#f2ece2";
        var mex = Math.random() * W,
          mey =
            Math.random() < 0.5
              ? Math.random() * H * 0.05
              : H - Math.random() * H * 0.05;
        x.beginPath();
        x.ellipse(
          mex,
          mey,
          (1 + Math.random() * 2.5) * PX,
          (0.5 + Math.random() * 1.2) * PX,
          0,
          0,
          6.29,
        );
        x.fill();
      }
      x.globalAlpha = 1;
    });
  }
  function jupiterTex() {
    return canvasTex(1024, 512, function (x, W, H) {
      x.fillStyle = "#c9a26f";
      x.fillRect(0, 0, W, H);
      wavyBands(x, W, H, [
        { y0: 0.02, y1: 0.14, color: "#8a5a3b", alpha: 0.55, wob: 2, seed: 1 },
        { y0: 0.14, y1: 0.26, color: "#e8d3a8", alpha: 0.7, wob: 3, seed: 2 },
        { y0: 0.26, y1: 0.36, color: "#a5714b", alpha: 0.6, wob: 2.5, seed: 3 },
        { y0: 0.36, y1: 0.47, color: "#f2e8d5", alpha: 0.75, wob: 2, seed: 4 },
        { y0: 0.47, y1: 0.58, color: "#b3815a", alpha: 0.6, wob: 3, seed: 5 },
        { y0: 0.58, y1: 0.7, color: "#e3c493", alpha: 0.7, wob: 2.5, seed: 6 },
        { y0: 0.7, y1: 0.82, color: "#8a5a3b", alpha: 0.55, wob: 2, seed: 7 },
        { y0: 0.82, y1: 0.98, color: "#d9bd8f", alpha: 0.6, wob: 3, seed: 8 },
      ]);
      x.globalAlpha = 0.9;
      x.fillStyle = "#c65a3d";
      x.beginPath();
      x.ellipse(W * 0.68, H * 0.63, W * 0.055, H * 0.075, 0, 0, 6.29);
      x.fill();
      x.globalAlpha = 0.7;
      x.fillStyle = "#e08a63";
      x.beginPath();
      x.ellipse(W * 0.68, H * 0.63, W * 0.032, H * 0.045, 0, 0, 6.29);
      x.fill();
      x.globalAlpha = 0.7;
      x.fillStyle = "#f2e8d5";
      [
        [0.3, 0.7, 0.018],
        [0.42, 0.74, 0.013],
        [0.55, 0.3, 0.015],
      ].forEach(function (o) {
        x.beginPath();
        x.ellipse(W * o[0], H * o[1], W * o[2], H * o[2] * 0.7, 0, 0, 6.29);
        x.fill();
      });
      x.globalAlpha = 0.5;
      x.fillStyle = "#8a5a3b";
      x.beginPath();
      x.ellipse(W * 0.22, H * 0.55, W * 0.03, H * 0.02, 0.15, 0, 6.29);
      x.fill();
      x.globalAlpha = 0.4;
      x.fillStyle = "#f2e8d5";
      x.beginPath();
      x.ellipse(W * 0.8, H * 0.4, W * 0.05, H * 0.025, -0.2, 0, 6.29);
      x.fill();
      var jg = x.createLinearGradient(0, 0, 0, H);
      jg.addColorStop(0, "rgba(60,45,40,0.35)");
      jg.addColorStop(0.14, "rgba(60,45,40,0)");
      jg.addColorStop(0.86, "rgba(60,45,40,0)");
      jg.addColorStop(1, "rgba(60,45,40,0.35)");
      x.globalAlpha = 1;
      x.fillStyle = jg;
      x.fillRect(0, 0, W, H);
      speckle(x, W, H, 500, ["#ffffff", "#7a4e33"], 1, 3, 0.15);
    });
  }
  function saturnTex() {
    return canvasTex(1024, 512, function (x, W, H) {
      x.fillStyle = "#ddc69c";
      x.fillRect(0, 0, W, H);
      wavyBands(x, W, H, [
        { y0: 0.05, y1: 0.25, color: "#c9ad7d", alpha: 0.5, wob: 2, seed: 1 },
        { y0: 0.25, y1: 0.45, color: "#f0e2c0", alpha: 0.6, wob: 2.5, seed: 2 },
        { y0: 0.45, y1: 0.6, color: "#d4ba8a", alpha: 0.5, wob: 2, seed: 3 },
        { y0: 0.6, y1: 0.8, color: "#efe0bd", alpha: 0.6, wob: 2.5, seed: 4 },
        { y0: 0.8, y1: 0.97, color: "#c2a173", alpha: 0.5, wob: 2, seed: 5 },
      ]);
      x.globalAlpha = 0.35;
      x.fillStyle = "#f5ecd8";
      x.beginPath();
      x.ellipse(W * 0.5, H * 0.22, W * 0.04, H * 0.015, 0, 0, 6.29);
      x.fill();
      x.globalAlpha = 1;
      var sg = x.createLinearGradient(0, 0, 0, H);
      sg.addColorStop(0, "rgba(70,55,35,0.30)");
      sg.addColorStop(0.14, "rgba(70,55,35,0)");
      sg.addColorStop(0.86, "rgba(70,55,35,0)");
      sg.addColorStop(1, "rgba(70,55,35,0.30)");
      x.fillStyle = sg;
      x.fillRect(0, 0, W, H);
      speckle(x, W, H, 300, ["#ffffff"], 1, 3, 0.1);
    });
  }
  function uranusTex() {
    return canvasTex(512, 256, function (x, W, H) {
      x.fillStyle = "#9fe3de";
      x.fillRect(0, 0, W, H);
      wavyBands(x, W, H, [
        { y0: 0.2, y1: 0.45, color: "#ffffff", alpha: 0.16, wob: 3, seed: 1 },
        { y0: 0.55, y1: 0.8, color: "#7fc9c4", alpha: 0.2, wob: 3, seed: 2 },
      ]);
      var pg = x.createRadialGradient(W / 2, 0, 0, W / 2, 0, H * 0.4);
      pg.addColorStop(0, "rgba(255,255,255,0.20)");
      pg.addColorStop(1, "rgba(255,255,255,0)");
      x.globalAlpha = 1;
      x.fillStyle = pg;
      x.fillRect(0, 0, W, H * 0.4);
      speckle(x, W, H, 80, ["#ffffff"], 1, 3, 0.08);
    });
  }
  function neptuneTex() {
    return canvasTex(512, 256, function (x, W, H) {
      x.fillStyle = "#3b63d8";
      x.fillRect(0, 0, W, H);
      wavyBands(x, W, H, [
        { y0: 0.15, y1: 0.3, color: "#2c4cab", alpha: 0.5, wob: 2.5, seed: 1 },
        { y0: 0.45, y1: 0.52, color: "#7f9df0", alpha: 0.5, wob: 2, seed: 2 },
        { y0: 0.65, y1: 0.8, color: "#2c4cab", alpha: 0.5, wob: 2.5, seed: 3 },
      ]);
      x.globalAlpha = 0.85;
      x.fillStyle = "#243d99";
      x.beginPath();
      x.ellipse(W * 0.3, H * 0.6, W * 0.05, H * 0.08, 0, 0, 6.29);
      x.fill();
      x.globalAlpha = 0.8;
      x.fillStyle = "#cfe0ff";
      x.beginPath();
      x.ellipse(W * 0.62, H * 0.42, W * 0.035, H * 0.012, 0.1, 0, 6.29);
      x.fill();
      x.beginPath();
      x.ellipse(W * 0.45, H * 0.7, W * 0.025, H * 0.01, -0.08, 0, 6.29);
      x.fill();
      x.globalAlpha = 1;
      speckle(x, W, H, 150, ["#ffffff"], 1, 2, 0.22);
    });
  }
  function sunTex() {
    return canvasTex(256, 128, function (x, W, H) {
      x.fillStyle = "#ffb52e";
      x.fillRect(0, 0, W, H);
      speckle(x, W, H, 1400, ["#ff8a1e", "#ffd75e", "#ff9a2e"], 1, 3, 0.5);
    });
  }
  function cloudTex() {
    return canvasTex(512, 256, function (x, W, H) {
      x.clearRect(0, 0, W, H);
      x.fillStyle = "#ffffff";
      for (var i = 0; i < 220 * PX; i++) {
        x.globalAlpha = 0.22 + Math.random() * 0.35;
        var cx = Math.random() * W,
          cy = Math.random() * H,
          cr = (3 + Math.random() * 10) * PX;
        x.beginPath();
        x.ellipse(
          cx,
          cy,
          cr * (1.6 + Math.random() * 1.6),
          cr * 0.45,
          0,
          0,
          6.29,
        );
        x.fill();
      }
      x.globalAlpha = 1;
    });
  }
  function saturnRingTex() {
    return canvasTex(512, 512, function (x, W, H) {
      x.clearRect(0, 0, W, H);
      var cx = W / 2,
        cy = H / 2,
        rOut = W * 0.5,
        rIn = W * 0.5 * (1.25 / 2.15);
      for (var r = rIn; r < rOut; r += 1) {
        var f = (r - rIn) / (rOut - rIn);
        var a =
          0.25 +
          0.55 * Math.abs(Math.sin(f * 22) + Math.sin(f * 7 + 1.3) * 0.5);
        if (f > 0.6 && f < 0.68) a *= 0.12;
        if (f > 0.855 && f < 0.875) a *= 0.15;
        if (f < 0.12) a *= 0.15 + 0.85 * (f / 0.12);
        x.globalAlpha = Math.min(1, a);
        var sh = 200 + ((Math.sin(f * 40) * 20) | 0);
        var rr = sh,
          gg = (sh * 0.86) | 0,
          bb = (sh * 0.62) | 0;
        if (f > 0.8) {
          var t = (f - 0.8) / 0.2;
          bb = Math.round(bb * (1 - t) + 208 * t);
          gg = Math.round(gg * (1 - t) + 200 * t);
        }
        x.strokeStyle = "rgb(" + rr + "," + gg + "," + bb + ")";
        x.lineWidth = 1.2 * PX;
        x.beginPath();
        x.arc(cx, cy, r, 0, 6.2832);
        x.stroke();
      }
      x.globalAlpha = 1;
    });
  }
  function uranusRingTex() {
    return canvasTex(256, 256, function (x, W, H) {
      x.clearRect(0, 0, W, H);
      var cx = W / 2;
      [
        [0.82, 0.5],
        [0.9, 0.85],
        [0.96, 0.4],
      ].forEach(function (bd) {
        x.globalAlpha = bd[1] * 0.45;
        x.strokeStyle = "#9be8ff";
        x.lineWidth = 1.5 * PX;
        x.beginPath();
        x.arc(cx, cx, W * 0.5 * bd[0], 0, 6.2832);
        x.stroke();
      });
      x.globalAlpha = 1;
    });
  }
  function atmosphereMat(hex, strength) {
    return new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color(hex) },
        glowStrength: { value: strength },
      },
      vertexShader:
        "varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader:
        "varying vec3 vN; uniform vec3 glowColor; uniform float glowStrength; void main(){ float i=pow(max(0.0,0.68-dot(vN,vec3(0.0,0.0,1.0))),3.0); gl_FragColor=vec4(glowColor,1.0)*i*glowStrength; }",
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
  }
  function plutoTex() {
    return canvasTex(512, 256, function (x, W, H) {
      x.fillStyle = "#b39272";
      x.fillRect(0, 0, W, H);
      speckle(x, W, H, 600, ["#8a6d52", "#c9ab86", "#a0805f"], 2, 8, 0.4);
      x.globalAlpha = 0.25;
      x.fillStyle = "#6e563d";
      x.beginPath();
      x.ellipse(W * 0.5, H * 0.62, W * 0.5, H * 0.06, 0, 0, 6.29);
      x.fill();
      x.globalAlpha = 1;
      var cx0 = W * 0.62,
        cy0 = H * 0.56,
        r = W * 0.032;
      x.globalAlpha = 0.95;
      x.fillStyle = "#f2e3cf";
      x.beginPath();
      x.arc(cx0 - r * 0.9, cy0, r, 0, 6.2832);
      x.fill();
      x.beginPath();
      x.arc(cx0 + r * 0.9, cy0, r, 0, 6.2832);
      x.fill();
      x.beginPath();
      x.moveTo(cx0 - r * 1.8, cy0 + r * 0.45);
      x.lineTo(cx0 + r * 1.8, cy0 + r * 0.45);
      x.lineTo(cx0, cy0 + r * 2.7);
      x.closePath();
      x.fill();
      x.globalAlpha = 1;
    });
  }
  function planetSkin(name) {
    switch (name) {
      case "Mercury":
        return { map: mercuryTex(), gas: false };
      case "Venus":
        return { map: venusTex(), gas: true };
      case "Earth":
        return { map: earthTex(), gas: false };
      case "Mars":
        return { map: marsTex(), gas: false };
      case "Jupiter":
        return { map: jupiterTex(), gas: true };
      case "Saturn":
        return { map: saturnTex(), gas: true };
      case "Uranus":
        return { map: uranusTex(), gas: true };
      case "Neptune":
        return { map: neptuneTex(), gas: true };
      case "Pluto":
        return { map: plutoTex(), gas: false };
      default:
        return {};
    }
  }

  /* ---------- solar data (semi-real, compressed for viewing) ---------- */
  var PLANETS = [
    {
      name: "Mercury",
      color: 0x9c8e84,
      radius: 0.22,
      au: 0.39,
      periodY: 0.24,
      rot: 0.5,
      e: 0.206,
      incl: 7.0,
      tilt: 0.03,
      diam: "4,879 km",
      year: "88 days",
      day: "59 days",
      moons: 0,
      blurb: "Swift iron-hearted rock, scorched by day, frozen by night.",
    },
    {
      name: "Venus",
      color: 0xe8c47a,
      radius: 0.4,
      au: 0.72,
      periodY: 0.62,
      rot: -0.25,
      e: 0.007,
      incl: 3.39,
      tilt: 177.4,
      diam: "12,104 km",
      year: "225 days",
      day: "243 days ↺",
      moons: 0,
      blurb: "Cloud-wrapped furnace. Hottest surface in the system.",
    },
    {
      name: "Earth",
      color: 0x3fa9ff,
      radius: 0.43,
      au: 1.0,
      periodY: 1.0,
      rot: 1.4,
      e: 0.017,
      incl: 0.0,
      tilt: 23.4,
      diam: "12,742 km",
      year: "365.25 days",
      day: "23.9 hrs",
      moons: 1,
      blurb: "The only known world with oceans, oxygen and you.",
    },
    {
      name: "Mars",
      color: 0xff6b35,
      radius: 0.31,
      au: 1.52,
      periodY: 1.88,
      rot: 1.3,
      e: 0.093,
      incl: 1.85,
      tilt: 25.2,
      diam: "6,779 km",
      year: "687 days",
      day: "24.6 hrs",
      moons: 2,
      moonsShow: 2,
      blurb: "Rust-red desert hosting Olympus Mons, tallest volcano.",
    },
    {
      name: "Jupiter",
      color: 0xd8a06a,
      radius: 1.15,
      au: 5.2,
      periodY: 11.86,
      rot: 2.6,
      e: 0.049,
      incl: 1.3,
      tilt: 3.1,
      diam: "139,820 km",
      year: "11.9 yrs",
      day: "9.9 hrs",
      moons: 95,
      moonsShow: 4,
      blurb: "Giant. The Great Red Spot is a storm wider than Earth.",
    },
    {
      name: "Saturn",
      color: 0xe6cf9e,
      radius: 0.95,
      au: 9.58,
      periodY: 29.45,
      rot: 2.4,
      e: 0.057,
      incl: 2.49,
      tilt: 26.7,
      diam: "116,460 km",
      year: "29.4 yrs",
      day: "10.7 hrs",
      moons: 146,
      moonsShow: 1,
      blurb: "Ringed jewel — rings are billions of ice shards.",
    },
    {
      name: "Uranus",
      color: 0x8ef1e8,
      radius: 0.6,
      au: 19.2,
      periodY: 84.0,
      rot: -1.6,
      e: 0.046,
      incl: 0.77,
      tilt: 97.8,
      diam: "50,724 km",
      year: "84 yrs",
      day: "17.2 hrs ↺",
      moons: 28,
      blurb: "Ice giant tipped on its side, rolling around the Sun.",
    },
    {
      name: "Neptune",
      color: 0x4f7bff,
      radius: 0.58,
      au: 30.1,
      periodY: 164.8,
      rot: 1.7,
      e: 0.011,
      incl: 1.77,
      tilt: 28.3,
      diam: "49,244 km",
      year: "164.8 yrs",
      day: "16.1 hrs",
      moons: 16,
      blurb: "Windiest world — supersonic methane storms, deep blue.",
    },
    {
      name: "Pluto",
      color: 0xc9a689,
      radius: 0.18,
      au: 39.5,
      periodY: 248.0,
      rot: 1.0,
      e: 0.249,
      incl: 17.2,
      tilt: 122.5,
      diam: "2,377 km",
      year: "248 yrs",
      day: "6.4 days",
      moons: 5,
      blurb: "A tiny dwarf planet with a giant heart on its belly!",
    },
  ];
  var SUN_R = 3;
  function baseDist(au) {
    return 5.6 + au * 0.95;
  }
  /* elliptical + inclined orbit position (subtle but real shapes) */
  function orbitPos(data, ang, R, out) {
    var e = data.e || 0,
      incl = ((data.incl || 0) * Math.PI) / 180;
    var r = (R * (1 - e * e)) / (1 + e * Math.cos(ang));
    var x = Math.cos(ang) * r,
      z0 = Math.sin(ang) * r;
    out.set(x, -z0 * Math.sin(incl), z0 * Math.cos(incl));
    return out;
  }

  var sunUniforms = { uTime: { value: 0 } };
  var coronaUniforms = {
    uTime: { value: 0 },
    glowColor: { value: new THREE.Color(0xff9638) },
    glowStrength: { value: 0.48 },
  };
  var sun = new THREE.Mesh(
    new THREE.SphereGeometry(SUN_R, 64, 64),
    new THREE.ShaderMaterial({
      uniforms: sunUniforms,
      vertexShader:
        "varying vec2 vUv; varying vec3 vN; varying vec3 vPos; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vPos=mv.xyz; gl_Position=projectionMatrix*mv; }",
      fragmentShader: [
        "varying vec2 vUv; varying vec3 vN; varying vec3 vPos; uniform float uTime;",
        "float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }",
        "float vnoise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f);",
        " return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y); }",
        "float fbm(vec2 p){ float v=0.0; float a=0.5; for(int i=0;i<5;i++){ v+=a*vnoise(p); p=p*2.03+vec2(1.7,0.6); a*=0.5; } return v; }",
        "void main(){",
        " float t=uTime;",
        " vec2 uv=vUv*vec2(5.2,2.8);",
        " vec2 warp=vec2(fbm(uv+t*0.10),fbm(uv+vec2(5.2,1.3)-t*0.12));",
        " float n=fbm(uv+warp*1.6+vec2(t*0.15,t*0.05));",
        " n+=0.42*fbm(uv*1.8-warp+vec2(-t*0.10,-t*0.20));",
        " n/=1.5;",
        " float gran=vnoise(uv*7.0+vec2(-t*0.7,t*0.35))*0.6+vnoise(uv*15.0+vec2(t*0.45,-t*0.3))*0.4;",
        " n=n*0.92+gran*0.08;",
        " vec3 deep=vec3(0.70,0.16,0.015);",
        " vec3 mid=vec3(1.0,0.44,0.07);",
        " vec3 hot=vec3(1.0,0.80,0.42);",
        " vec3 white=vec3(1.0,0.97,0.88);",
        " vec3 col=mix(deep,mid,smoothstep(0.24,0.58,n));",
        " col=mix(col,hot,smoothstep(0.58,0.78,n));",
        " col=mix(col,white,smoothstep(0.78,0.93,n));",
        " col+=vec3(1.0,0.55,0.18)*pow(smoothstep(0.60,0.95,n),2.0)*0.18;",
        " vec3 V=normalize(-vPos); float limb=max(dot(normalize(vN),V),0.0);",
        " col*=0.42+0.68*pow(limb,0.55);",
        " col+=vec3(1.0,0.32,0.06)*pow(1.0-limb,3.2)*0.18;",
        " gl_FragColor=vec4(col*1.06,1.0);",
        "}",
      ].join("\n"),
    }),
  );
  sun.userData = { isSun: true, label: "SOL" };
  scene.add(sun);
  /* animated plasma corona shell just above the surface */
  var coronaShell = new THREE.Mesh(
    new THREE.SphereGeometry(SUN_R * 1.11, 48, 48),
    new THREE.ShaderMaterial({
      uniforms: coronaUniforms,
      vertexShader:
        "varying vec3 vN; varying vec2 vUv; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: [
        "varying vec3 vN; varying vec2 vUv; uniform vec3 glowColor; uniform float glowStrength; uniform float uTime;",
        "void main(){",
        " float rim=pow(max(0.0,0.58-dot(vN,vec3(0.0,0.0,1.0))),3.4);",
        " float flick=0.96+0.04*sin(uTime*1.7+vUv.x*11.0)*sin(uTime*1.3+vUv.y*9.0);",
        " gl_FragColor=vec4(glowColor,1.0)*rim*glowStrength*flick;",
        "}",
      ].join("\n"),
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(coronaShell);
  var sunGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex("rgba(255,190,70,0.82)"),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sunGlow.scale.set(12, 12, 1);
  scene.add(sunGlow);
  var corona = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex("rgba(255,120,20,0.42)"),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  corona.scale.set(22, 22, 1);
  scene.add(corona);
  /* soft, sparse coronal wisps */
  var raysTex = canvasTex(256, 256, function (x, W, H) {
    x.clearRect(0, 0, W, H);
    x.translate(W / 2, H / 2);
    for (var i = 0; i < 14; i++) {
      var a = (i / 14) * Math.PI * 2 + Math.random() * 0.12;
      var len = W * 0.5 * (0.45 + Math.random() * 0.55),
        w = 5 + Math.random() * 11;
      x.save();
      x.rotate(a);
      var g = x.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, "rgba(255,200,110,0.36)");
      g.addColorStop(1, "rgba(255,120,20,0)");
      x.fillStyle = g;
      x.globalAlpha = 0.06 + Math.random() * 0.08;
      x.fillRect(0, -w / 2, len, w);
      x.restore();
    }
    x.globalAlpha = 1;
  });
  var rays = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: raysTex,
      color: 0xffc37a,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  rays.scale.set(19, 19, 1);
  scene.add(rays);
  /* anamorphic sun streak (screen-aligned glare) */
  var streakTex = canvasTex(256, 16, function (x, W, H) {
    var g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = "destination-in";
    var v = x.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(0.5, "rgba(0,0,0,1)");
    v.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = v;
    x.fillRect(0, 0, W, H);
  });
  var streak = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: streakTex,
      color: 0xffd9a0,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  streak.scale.set(26, 1.1, 1);
  scene.add(streak);
  /* glare fades automatically while tracking a planet so worlds stay readable */
  var glareTarget = 1,
    glareCur = 1;
  /* gradient sky shell */
  var sky = new THREE.Mesh(
    new THREE.SphereGeometry(650, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader:
        "varying vec3 vP; void main(){ float h=normalize(vP).y*0.5+0.5; vec3 bot=vec3(0.008,0.008,0.030); vec3 mid=vec3(0.020,0.023,0.070); vec3 top=vec3(0.012,0.014,0.045); vec3 c=mix(bot,mid,smoothstep(0.0,0.5,h)); c=mix(c,top,smoothstep(0.5,1.0,h)); float gr=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(gr-0.5)*0.012,1.0); }",
    }),
  );
  sky.frustumCulled = false;
  scene.add(sky);
  /* faint ecliptic reference grid */
  var ecliptic = new THREE.PolarGridHelper(42, 12, 7, 72, 0x2a3a6e, 0x1a2444);
  ecliptic.material.transparent = true;
  ecliptic.material.opacity = 0.07;
  scene.add(ecliptic);

  var bodies = []; // {data, mesh, angle, orbitLine, distBase, label}
  var orbitGroup = new THREE.Group();
  scene.add(orbitGroup);
  var labelLayer = document.createElement("div");
  labelLayer.style.cssText =
    "position:fixed;inset:0;z-index:8;pointer-events:none;";
  container.appendChild(labelLayer);

  PLANETS.forEach(function (p, idx) {
    var skin = planetSkin(p.name);
    var matOpts = {
      color: p.color,
      roughness: 0.9,
      metalness: 0.03,
      emissive: 0x000000,
    };
    if (skin.map) {
      matOpts.map = skin.map;
      matOpts.color = new THREE.Color(0xffffff);
      matOpts.bumpMap = skin.map;
      matOpts.bumpScale = skin.gas ? 0.015 : 0.085;
      if (skin.gas) {
        matOpts.roughness = 0.62;
        matOpts.metalness = 0.05;
      } else {
        matOpts.roughness = 0.96;
        matOpts.metalness = 0.02;
      }
    }
    if (p.name === "Earth") {
      matOpts.roughness = 0.9;
      matOpts.roughnessMap = skin.map;
      matOpts.metalness = 0.08;
      matOpts.emissive = new THREE.Color(0xffc37a);
      matOpts.emissiveIntensity = 0.85;
      matOpts.emissiveMap = nightTex();
    }
    var mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.radius, SEG, SEG),
      new THREE.MeshStandardMaterial(matOpts),
    );
    mesh.userData = { label: p.name, idx: idx };
    mesh.rotation.z = ((p.tilt || 0) * Math.PI) / 180;
    scene.add(mesh);
    if (idx >= 4) {
      var pglow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: radialTex("rgba(255,255,255,0.9)"),
          color: p.color,
          transparent: true,
          opacity: 0.1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      pglow.scale.set(p.radius * 5.5, p.radius * 5.5, 1);
      mesh.add(pglow);
    }

    var pts = [];
    (function () {
      var R0 = baseDist(p.au),
        e = p.e || 0,
        inc = ((p.incl || 0) * Math.PI) / 180;
      for (var s = 0; s <= 128; s++) {
        var a = (s / 128) * Math.PI * 2,
          r = (R0 * (1 - e * e)) / (1 + e * Math.cos(a));
        var xx = Math.cos(a) * r,
          zz = Math.sin(a) * r;
        pts.push(
          new THREE.Vector3(xx, -zz * Math.sin(inc), zz * Math.cos(inc)),
        );
      }
    })();
    var line = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: new THREE.Color(p.color).lerp(new THREE.Color(0x4a5a8a), 0.7),
        transparent: true,
        opacity: 0.3,
      }),
    );
    orbitGroup.add(line);

    var el = document.createElement("div");
    el.className = "plabel";
    el.textContent = p.name.toUpperCase();
    el.style.pointerEvents = "auto";
    el.style.borderColor = "#" + p.color.toString(16).padStart(6, "0");
    el.addEventListener("click", function (ev) {
      ev.stopPropagation();
      focusBody(p.name);
    });
    labelLayer.appendChild(el);

    var rec = {
      data: p,
      mesh: mesh,
      angle: Math.random() * Math.PI * 2,
      orbitLine: line,
      distBase: baseDist(p.au),
      label: el,
      moon: null,
      moonAngle: Math.random() * 6,
    };
    if (p.name === "Saturn") {
      var rg = new THREE.Mesh(
        new THREE.RingGeometry(p.radius * 1.25, p.radius * 2.15, 128),
        new THREE.MeshLambertMaterial({
          map: saturnRingTex(),
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
        }),
      );
      rg.rotation.x = Math.PI / 2;
      mesh.add(rg);
      rec.ring = rg;
    }
    if (p.name === "Uranus") {
      var ur = new THREE.Mesh(
        new THREE.RingGeometry(p.radius * 1.5, p.radius * 1.9, 96),
        new THREE.MeshLambertMaterial({
          map: uranusRingTex(),
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        }),
      );
      ur.rotation.x = Math.PI / 2;
      mesh.add(ur);
    }
    if (p.name === "Venus") {
      mesh.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(p.radius * 1.18, 32, 32),
          atmosphereMat(0xe8c47a, 0.55),
        ),
      );
    }
    if (p.name === "Mars") {
      mesh.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(p.radius * 1.15, 32, 32),
          atmosphereMat(0xff9a6a, 0.28),
        ),
      );
    }
    if (p.name === "Jupiter") {
      mesh.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(p.radius * 1.16, 32, 32),
          atmosphereMat(0xd8b08a, 0.32),
        ),
      );
    }
    if (p.name === "Saturn") {
      mesh.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(p.radius * 1.16, 32, 32),
          atmosphereMat(0xe8d9b0, 0.32),
        ),
      );
    }
    if (p.name === "Uranus") {
      mesh.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(p.radius * 1.18, 32, 32),
          atmosphereMat(0x9fe8ff, 0.5),
        ),
      );
    }
    if (p.name === "Neptune") {
      mesh.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(p.radius * 1.18, 32, 32),
          atmosphereMat(0x6f8fff, 0.5),
        ),
      );
    }
    if (p.moonsShow) {
      rec.moons = [];
      var msz = p.name === "Mars" ? 0.045 : p.name === "Saturn" ? 0.1 : 0.075;
      var mcol = p.name === "Saturn" ? 0xd8b06a : 0xb9bdc6;
      var msp = p.name === "Mars" ? 2.2 : 0.9;
      for (var mi = 0; mi < p.moonsShow; mi++) {
        var mm = new THREE.Mesh(
          new THREE.SphereGeometry(msz * (0.75 + Math.random() * 0.5), 12, 12),
          new THREE.MeshStandardMaterial({ color: mcol, roughness: 0.95 }),
        );
        mm.visible = false;
        scene.add(mm);
        rec.moons.push({
          m: mm,
          r: p.radius * 1.9 + mi * p.radius * 0.85,
          sp: msp * (0.7 + Math.random() * 0.6),
          a: Math.random() * 6.28,
        });
      }
    }
    if (p.name === "Earth") {
      var cl = new THREE.Mesh(
        new THREE.SphereGeometry(p.radius * 1.03, SEG, SEG),
        new THREE.MeshStandardMaterial({
          map: cloudTex(),
          transparent: true,
          opacity: 0.8,
          depthWrite: false,
        }),
      );
      mesh.add(cl);
      rec.clouds = cl;
      mesh.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(p.radius * 1.22, SEG, SEG),
          atmosphereMat(0x4d9fff, 1.0),
        ),
      );
      var moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 20, 20),
        new THREE.MeshStandardMaterial({
          map: moonTex(),
          roughness: 0.96,
          metalness: 0.02,
        }),
      );
      moon.userData = { label: "Moon" };
      scene.add(moon);
      rec.moon = moon;
    }
    bodies.push(rec);
  });
  var sunLabel = document.createElement("div");
  sunLabel.className = "plabel sun";
  sunLabel.textContent = "SUN";
  sunLabel.style.pointerEvents = "auto";
  sunLabel.addEventListener("click", function (ev) {
    ev.stopPropagation();
    focusBody("Sun");
  });
  labelLayer.appendChild(sunLabel);

  /* ---------- milky way backdrop (faint, far, no fog) ---------- */
  function nebulaSprite(hex, op, sx, sy, px, py, pz) {
    var s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: radialTex(hex),
        transparent: true,
        opacity: op,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    s.scale.set(sx, sy, 1);
    s.position.set(px, py, pz);
    scene.add(s);
    return s;
  }
  nebulaSprite("rgba(90,110,255,0.5)", 0.1, 320, 150, -140, 60, -260);
  nebulaSprite("rgba(180,90,255,0.45)", 0.08, 260, 130, 170, -40, -280);
  nebulaSprite("rgba(60,200,255,0.4)", 0.06, 220, 110, 40, 120, -300);

  /* ---------- asteroid belt (Mars ↔ Jupiter), layered for depth ---------- */
  var belt = (function () {
    var grp = new THREE.Group();
    var rIn = baseDist(1.52) + 0.9,
      rOut = baseDist(5.2) - 1.4;
    [
      { n: 420, size: 0.13, op: 0.5 },
      { n: 220, size: 0.2, op: 0.75 },
      { n: 90, size: 0.3, op: 0.9 },
    ].forEach(function (L) {
      var g = new THREE.BufferGeometry(),
        a = new Float32Array(L.n * 3);
      for (var i = 0; i < L.n; i++) {
        var r = rIn + Math.random() * (rOut - rIn),
          th = Math.random() * Math.PI * 2;
        a[i * 3] = Math.cos(th) * r;
        a[i * 3 + 1] = (Math.random() - 0.5) * 0.8;
        a[i * 3 + 2] = Math.sin(th) * r;
      }
      g.setAttribute("position", new THREE.BufferAttribute(a, 3));
      grp.add(
        new THREE.Points(
          g,
          new THREE.PointsMaterial({
            color: 0x9a8a72,
            size: L.size,
            map: starSprite,
            transparent: true,
            opacity: L.op,
            depthWrite: false,
          }),
        ),
      );
    });
    scene.add(grp);
    return grp;
  })();

  /* ---------- comet (head glow + tail, long lazy loop) ---------- */
  var cometAng = 1.2,
    tmpV = new THREE.Vector3(),
    orbV = new THREE.Vector3();
  var cometHead = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex("rgba(180,240,255,0.95)"),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  cometHead.scale.set(1.4, 1.4, 1);
  scene.add(cometHead);
  var tailGeo = new THREE.BufferGeometry();
  var tailPos = new Float32Array(6);
  tailGeo.setAttribute("position", new THREE.BufferAttribute(tailPos, 3));
  var tailMat = new THREE.LineBasicMaterial({
    color: 0x9fe4ff,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  var cometTail = new THREE.Line(tailGeo, tailMat);
  scene.add(cometTail);
  var tailGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex("rgba(140,220,255,0.8)"),
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  tailGlow.scale.set(2, 2, 1);
  scene.add(tailGlow);
  var cometLabel = document.createElement("div");
  cometLabel.className = "plabel";
  cometLabel.textContent = "☄ COMET";
  cometLabel.style.pointerEvents = "none";
  cometLabel.style.borderColor = "#9fe4ff";
  labelLayer.appendChild(cometLabel);

  /* ---------- motion trails (fading ribbons behind planets) ---------- */
  var TRAIL_N = 70,
    showTrails = true,
    showEcliptic = true;
  function makeTrail(hex, op) {
    var g = new THREE.BufferGeometry();
    var pos = new Float32Array(TRAIL_N * 3),
      col = new Float32Array(TRAIL_N * 3);
    var c = new THREE.Color(hex);
    for (var i = 0; i < TRAIL_N; i++) {
      var f = 1 - i / TRAIL_N,
        f2 = f * f;
      col[i * 3] = c.r * f2;
      col[i * 3 + 1] = c.g * f2;
      col[i * 3 + 2] = c.b * f2;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    var l = new THREE.Line(
      g,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: op,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    l.frustumCulled = false;
    scene.add(l);
    return {
      line: l,
      hist: [],
      push: function (p) {
        this.hist.unshift(p.x, p.y, p.z);
        if (this.hist.length > TRAIL_N * 3) this.hist.length = TRAIL_N * 3;
        var a = g.attributes.position.array,
          n = this.hist.length / 3;
        for (var k = 0; k < TRAIL_N; k++) {
          var s = Math.min(k, n - 1) * 3;
          a[k * 3] = this.hist[s];
          a[k * 3 + 1] = this.hist[s + 1];
          a[k * 3 + 2] = this.hist[s + 2];
        }
        g.attributes.position.needsUpdate = true;
      },
    };
  }
  bodies.forEach(function (b) {
    orbitPos(b.data, b.angle, b.distBase, orbV);
    b.mesh.position.copy(orbV);
    b.mesh.scale.setScalar(1);
    b.trail = makeTrail(b.data.color, 0.55);
    for (var s = 0; s < TRAIL_N; s++) b.trail.push(b.mesh.position);
  });

  /* ---------- state ---------- */
  var warp = 1,
    paused = false,
    realistic = false,
    sizeBoost = 1,
    distSpread = 1;
  var showOrbits = true,
    showLabels = true,
    showMoons = true;
  var focusName = null; // 'Sun' | planet name | null
  var simT = 0;

  /* ---------- label size, narration, and planet activities ---------- */
  var kidMode = false,
    voiceOn = false;
  var quiz = { active: false, kind: null, target: null, ask: "", stars: 0 };
  var tour = { active: false, idx: -1, timer: 0 };
  var count = { active: false, idx: -1, timer: 0 };
  var song = { active: false, idx: -1, timer: 0 };
  var muteNext = false;
  var NUMW = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
  var COUNTORDER = [
    "Mercury",
    "Venus",
    "Earth",
    "Mars",
    "Jupiter",
    "Saturn",
    "Uranus",
    "Neptune",
  ];
  var COLORGAME = [
    { say: "RED", names: ["Mars"] },
    { say: "BLUE", names: ["Earth", "Neptune"] },
    { say: "LIGHT BLUE", names: ["Uranus"] },
    { say: "YELLOW", names: ["Venus"] },
    { say: "ORANGE", names: ["Jupiter"] },
    { say: "GRAY", names: ["Mercury"] },
    {
      say: "RINGS",
      names: ["Jupiter", "Saturn", "Uranus", "Neptune"],
      rings: true,
    },
  ];
  var sizeQ = "small";
  var bestStars = 0;
  var sessionStars = 0;
  var streakN = 0,
    bestStreakN = 0;
  try {
    bestStars =
      parseInt(localStorage.getItem("nebula-stars-best") || "0", 10) || 0;
  } catch (e) {}
  try {
    bestStreakN =
      parseInt(localStorage.getItem("nebula-streak-best") || "0", 10) || 0;
  } catch (e) {}
  function walletStars() {
    var v = 0;
    try {
      v = parseInt(localStorage.getItem("kid-stars") || "0", 10) || 0;
    } catch (e) {}
    return v;
  }
  function pushWallet(n) {
    var before = walletStars(),
      after = before + n;
    try {
      localStorage.setItem("kid-stars", String(after));
      var k = (function () {
        var d = new Date();
        return (
          d.getFullYear() +
          "-" +
          String(d.getMonth() + 1).padStart(2, "0") +
          "-" +
          String(d.getDate()).padStart(2, "0")
        );
      })();
      var log = JSON.parse(localStorage.getItem("aury-activity") || "{}") || {};
      var e = log[k] || { stars: 0, taps: 0, correct: 0, words: 0 };
      e.stars += n;
      e.taps += n;
      e.correct += n;
      log[k] = e;
      localStorage.setItem("aury-activity", JSON.stringify(log));
    } catch (e) {}
    if (Math.floor(after / 100) > Math.floor(before / 100))
      showToast(
        "🌈 " +
          Math.floor(after / 100) * 100 +
          " stars in the wallet! Amazing!",
      );
  }
  function saveBest() {
    if (quiz.stars > bestStars) {
      var firstRecord = bestStars < 3;
      bestStars = quiz.stars;
      try {
        localStorage.setItem("nebula-stars-best", String(bestStars));
      } catch (e) {}
      chipStars.title = "Best: " + bestStars + " · Wallet: " + walletStars();
      if (!firstRecord) showToast("🏆 New record: " + bestStars + " stars!");
    }
  }
  var TOURORDER = [
    "Sun",
    "Mercury",
    "Venus",
    "Earth",
    "Mars",
    "Jupiter",
    "Saturn",
    "Uranus",
    "Neptune",
    "Pluto",
  ];
  var celeb = { mesh: null, t: 1 };
  var chipStars = document.getElementById("chipStars");
  chipStars.textContent = walletStars();
  window.addEventListener("storage", function () {
    chipStars.textContent = walletStars();
  });
  var quizbar = document.getElementById("quizbar"),
    quiztext = document.getElementById("quiztext");

  function speak(text) {
    window.SpaceSpeech.say(text, voiceOn);
  }
  function celebrate(mesh) {
    if (reduceMotion) return;
    celeb.mesh = mesh;
    celeb.t = 0;
    blip(660, 0.12);
  }
  function setKid(on) {
    kidMode = on;
    document.body.classList.toggle("kid", on);
    labelLayer.querySelectorAll(".plabel").forEach(function (el) {
      el._width = 0;
    });
    setBtn("b-kid", on);
    if (on && warp > 3) {
      warp = 1;
      syncWarpUI();
    }
    renderInfo();
  }
  function syncWarpUI() {
    document.getElementById("r-warp").value = warp;
    var label = (warp + "").replace(/\.0$/, "") + "×";
    document.getElementById("o-warp").textContent = label;
    chipWarp.textContent = label;
  }
  function kidOnFocus(name) {
    if (!name) return;
    if (muteNext) {
      muteNext = false;
      return;
    }
    if (quiz.active) {
      answerQuiz(name);
      return;
    }
    if (SpaceGuides[name]) speak(SpaceGuides[name].fact);
  }
  function startQuiz() {
    quiz.round = 0;
    quiz.waiting = false;
    exitCompare(true);
    stopTour();
    stopCount();
    stopSong();
    setKid(true);
    quiz.active = true;
    quiz.kind = "planet";
    quizbar.classList.add("show");
    setBtn("b-quiz", true);
    setBtn("b-colors", false);
    setBtn("b-size", false);
    nextQuestion();
  }
  function nextQuestion() {
    var pool = COUNTORDER;
    var pickName = pool[Math.floor(Math.random() * pool.length)];
    if (pickName === quiz.target)
      pickName = pool[(pool.indexOf(pickName) + 3) % pool.length];
    quiz.target = pickName;
    quiz.kind = "planet";
    quiz.ask = "Find " + pickName + " · " + (quiz.round + 1) + "/3";
    quiztext.textContent = "🔍 " + quiz.ask;
    speak(quiz.ask);
  }
  function startColorGame() {
    quiz.round = 0;
    quiz.waiting = false;
    exitCompare(true);
    stopTour();
    stopCount();
    stopSong();
    setKid(true);
    quiz.active = true;
    quiz.kind = "color";
    quizbar.classList.add("show");
    setBtn("b-colors", true);
    setBtn("b-quiz", false);
    setBtn("b-size", false);
    nextColorQ();
  }
  function nextColorQ() {
    var q = COLORGAME[Math.floor(Math.random() * COLORGAME.length)];
    if (quiz.prompt === q)
      q = COLORGAME[(COLORGAME.indexOf(q) + 3) % COLORGAME.length];
    quiz.prompt = q;
    quiz.target = q.names;
    quiz.ask = q.rings
      ? "Which planet has rings?"
      : "Find something " + q.say + "!";
    quiztext.textContent = "🎨 " + quiz.ask;
    speak(quiz.ask);
  }
  function startSizeGame() {
    quiz.round = 0;
    quiz.waiting = false;
    exitCompare(true);
    stopTour();
    stopCount();
    stopSong();
    setKid(true);
    quiz.active = true;
    quiz.kind = "size";
    quizbar.classList.add("show");
    setBtn("b-size", true);
    setBtn("b-quiz", false);
    setBtn("b-colors", false);
    nextSizeQ();
  }
  function nextSizeQ() {
    sizeQ = sizeQ === "big" ? "small" : "big";
    if (sizeQ === "big") {
      quiz.target = ["Jupiter"];
      quiz.ask = "Which planet is the biggest?";
    } else {
      quiz.target = ["Mercury"];
      quiz.ask = "Which planet is the smallest?";
    }
    quiztext.textContent = "📏 " + quiz.ask;
    speak(quiz.ask);
  }
  function answerQuiz(name) {
    if (!quiz.active || quiz.waiting || !name) return;
    var ok =
      quiz.target instanceof Array
        ? quiz.target.indexOf(name) >= 0
        : name === quiz.target;
    if (ok) {
      quiz.waiting = true;
      quiz.round++;
      var next = document.getElementById("b-quiznext");
      next.hidden = false;
      next.textContent = quiz.round >= 3 ? "Finish" : "Next";
      quiz.stars++;
      sessionStars++;
      pushWallet(1);
      chipStars.textContent = walletStars();
      saveBest();
      buzz([25, 40, 25]);
      streakN++;
      if (streakN > bestStreakN) {
        bestStreakN = streakN;
        try {
          localStorage.setItem("nebula-streak-best", String(bestStreakN));
        } catch (e) {}
      }
      confettiBurst();
      var rec = focusedRec();
      if (rec) celebrate(rec.mesh);
      speak(
        "Yay! " +
          (quiz.kind === "color"
            ? "Yes! " + name + "!"
            : "You found " + name + "!") +
          " Great job!",
      );
      showToast(
        "⭐ Yay! " +
          name +
          "! +1 star" +
          (streakN >= 2 ? " · 🔥×" + streakN : ""),
      );
      try {
        quiztext.textContent =
          "⭐ Correct!" + (streakN >= 2 ? " 🔥 Streak ×" + streakN : "");
      } catch (e) {}
    } else {
      var lost = streakN >= 2;
      streakN = 0;
      speak("That is " + name + ". Try again! " + quiz.ask);
      showToast("That is " + name + ". Keep looking!");
    }
  }
  function confettiBurst() {
    if (typeof reduceMotion !== "undefined" && reduceMotion) return;
    if (window.Cheer && !window.Cheer.wild()) return; // At 7 the planet he found rejoices, and nothing else (next/engine/grow.js).
    try {
      var colors = [
        "#ffb300",
        "#ff5a5a",
        "#4d9fff",
        "#7dff8a",
        "#d47dff",
        "#ffffff",
      ];
      for (var ci = 0; ci < 26; ci++) {
        var s = document.createElement("span");
        s.style.cssText =
          "position:fixed;left:50%;top:110px;width:8px;height:12px;z-index:40;pointer-events:none;border-radius:2px;background:" +
          colors[ci % colors.length];
        document.body.appendChild(s);
        var cdx = (Math.random() - 0.5) * (window.innerWidth || 300) * 0.7,
          cdy = 60 + Math.random() * ((window.innerHeight || 500) * 0.5),
          crot = Math.random() * 720 - 360;
        (function (el, dx, dy, rot, dur) {
          try {
            var an = el.animate(
              [
                { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
                {
                  transform:
                    "translate(" +
                    dx +
                    "px," +
                    dy +
                    "px) rotate(" +
                    rot +
                    "deg)",
                  opacity: 0,
                },
              ],
              { duration: dur, easing: "cubic-bezier(.2,.7,.3,1)" },
            );
            an.onfinish = function () {
              el.remove();
            };
            setTimeout(function () {
              if (el.parentNode) el.remove();
            }, dur + 200);
          } catch (e) {
            el.remove();
          }
        })(s, cdx, cdy, crot, 900 + Math.random() * 700);
      }
    } catch (e) {}
  }
  function stopQuiz() {
    window.SpaceSpeech.stop();
    quiz.waiting = false;
    document.getElementById("b-quiznext").hidden = true;
    quiz.active = false;
    quiz.kind = null;
    quiz.target = null;
    quiz.prompt = null;
    quizbar.classList.remove("show");
    setBtn("b-quiz", false);
    setBtn("b-colors", false);
    setBtn("b-size", false);
  }
  function startTour() {
    exitCompare(true);
    stopQuiz();
    stopCount();
    stopSong();
    setKid(true);
    tour.active = true;
    tour.idx = -1;
    tour.timer = 3.0;
    setBtn("b-tour", true);
    speak("Rocket tour! Here we go! Three, two, one, blast off!");
  }
  function stopTour() {
    window.SpaceSpeech.stop();
    tour.active = false;
    setBtn("b-tour", false);
    try {
      syncFocusBar();
    } catch (e) {}
  }
  function startCount() {
    exitCompare(true);
    stopQuiz();
    stopTour();
    stopSong();
    setKid(true);
    count.active = true;
    count.idx = -1;
    count.timer = 2.6;
    setBtn("b-count", true);
    speak("Let us count the planets! Ready?");
  }
  function stopCount() {
    window.SpaceSpeech.stop();
    count.active = false;
    setBtn("b-count", false);
  }
  function countTick(dt) {
    if (!count.active || paused) return;
    count.timer += dt;
    if (count.timer > 3.4) {
      count.timer = 0;
      count.idx++;
      if (count.idx >= COUNTORDER.length) {
        stopCount();
        quiz.stars++;
        sessionStars++;
        pushWallet(1);
        chipStars.textContent = walletStars();
        saveBest();
        showToast("⭐ Eight planets! You counted them all!");
        return;
      }
      var n = COUNTORDER[count.idx];
      muteNext = true;
      focusBody(n);
      speak(NUMW[count.idx] + "! " + n + "!");
    }
  }
  function playSong() {
    exitCompare(true);
    stopQuiz();
    stopTour();
    stopCount();
    setKid(true);
    song.active = true;
    song.idx = -1;
    song.timer = 2.8;
    setBtn("b-song", true);
    speak("Let us sing the planet song! Here we go!");
  }
  function stopSong() {
    window.SpaceSpeech.stop();
    song.active = false;
    setBtn("b-song", false);
  }
  function songTick(dt) {
    if (!song.active || paused) return;
    song.timer += dt;
    if (song.timer > 4.6) {
      song.timer = 0;
      song.idx++;
      if (song.idx >= COUNTORDER.length) {
        stopSong();
        showToast("🎵 Great singing!");
        return;
      }
      var n = COUNTORDER[song.idx];
      muteNext = true;
      focusBody(n);
      speak(n + "!");
    }
  }
  function tourTick(dt) {
    if (!tour.active || paused) return;
    tour.timer += dt;
    if (tour.timer > 5.0) {
      tour.timer = 0;
      tour.idx++;
      if (tour.idx >= TOURORDER.length) {
        stopTour();
        showToast("⭐ Tour complete! You are a star!");
        return;
      }
      focusBody(TOURORDER[tour.idx]);
    }
  }

  var chipWarp = document.getElementById("chipWarp"),
    chipFocus = document.getElementById("chipFocus");
  var tooltip = document.getElementById("tooltip"),
    toast = document.getElementById("toast"),
    infocard = document.getElementById("infocard");
  var toastH = null;
  function showToast(t) {
    toast.textContent = t;
    toast.classList.add("show");
    clearTimeout(toastH);
    toastH = setTimeout(function () {
      toast.classList.remove("show");
    }, 1700);
  }
  function orbitTime(p) {
    return realistic ? p.periodY * 60 : 12 * Math.pow(p.periodY, 0.35);
  }

  function focusBody(name) {
    introSweep = 1;
    lastInteract = Date.now();
    velYaw = velPitch = 0;
    focusName = name;
    targetGoal = null;
    var rec = null,
      i;
    for (i = 0; i < bodies.length; i++)
      if (bodies[i].data.name === name) rec = bodies[i];
    if (!compareMode) {
      var visualR =
        name === "Sun"
          ? SUN_R
          : rec
            ? rec.data.radius * sizeBoost * (name === "Saturn" ? 2.15 : 1)
            : 1;
      var screenR = Math.min(innerWidth * 0.3, innerHeight * 0.23);
      if (innerWidth <= 720 && innerHeight <= 650 && name !== "Saturn")
        screenR = Math.min(screenR, innerHeight * 0.07);
      tRadius = Math.max(
        minZoom(),
        Math.sqrt(
          visualR * visualR +
            Math.pow(
              (visualR * innerHeight) /
                (2 * screenR * Math.tan((camera.fov * Math.PI) / 360)),
              2,
            ),
        ),
      );
    }
    chipFocus.textContent = (name || "FREE").toUpperCase();
    glareTarget = name && name !== "Sun" ? 0.35 : 1;
    updateFocusScene();
    syncFocusGrid();
    syncFocusBar();
    renderInfo();
    blip(name ? 620 : 420, 0.1);
    buzz(12);
    if (name && !kidMode) {
      var seenT = false;
      try {
        seenT = !!localStorage.getItem("nebula-solar-seen");
      } catch (e) {}
      showToast(
        seenT
          ? "Tracking · " + name
          : "Tracking · " + name + " — tap empty space to release",
      );
    }
    kidOnFocus(name);
  }
  function clearFocus(silent) {
    window.SpaceSpeech.stop();
    focusName = null;
    targetGoal = null;
    glareTarget = 1;
    chipFocus.textContent = "FREE";
    updateFocusScene();
    syncFocusGrid();
    syncFocusBar();
    infocard.style.display = "none";
    if (!silent) blip(420, 0.08);
  }
  function releaseFocus() {
    if (!focusName) return;
    clearFocus(true);
    showToast("Released — free camera");
    blip(420, 0.08);
    buzz(8);
  }
  function goOverview() {
    introSweep = 1;
    lastInteract = Date.now();
    velYaw = velPitch = 0;
    stopActivities();
    exitCompare(true);
    clearFocus(true);
    targetGoal = new THREE.Vector3(0, 0, 0);
    tYaw = HOME.yaw;
    tPitch = HOME.pitch;
    tRadius = HOME.radius;
    showToast("🌍 System overview");
    blip(520, 0.1);
    buzz(8);
  }
  /* ---------- compare sizes: true-ratio lineup ---------- */
  var compareMode = false;
  function enterCompare() {
    if (compareMode) return;
    stopQuiz();
    stopTour();
    stopCount();
    stopSong();
    clearFocus(true);
    compareMode = true;
    var unit = 3.2 / 69911,
      gap = 0.9,
      n = bodies.length,
      rs = [],
      i,
      total = 0;
    for (i = 0; i < n; i++) {
      var km =
        parseFloat(String(bodies[i].data.diam).replace(/[^0-9.]/g, "")) ||
        10000;
      var r = (km / 2) * unit;
      rs.push(r);
      total += r * 2;
    }
    total += gap * (n - 1);
    var cur = -total / 2;
    for (i = 0; i < n; i++) {
      bodies[i].cmpScale = rs[i] / bodies[i].data.radius;
      bodies[i].slot = new THREE.Vector3(cur + rs[i], 0, 0);
      cur += rs[i] * 2 + gap;
    }
    orbitGroup.visible = false;
    ecliptic.visible = false;
    belt.visible = false;
    sun.visible = false;
    sunGlow.visible = false;
    corona.visible = false;
    rays.visible = false;
    streak.visible = false;
    coronaShell.visible = false;
    sunLabel.style.display = "none";
    cometHead.visible = false;
    cometTail.visible = false;
    tailGlow.visible = false;
    bodies.forEach(function (b) {
      b.trail.line.visible = false;
    });
    sunLight.position.set(0, 26, 44);
    targetGoal = new THREE.Vector3(0, 0.2, 0);
    tYaw = 0.25;
    tPitch = 0.16;
    var asp = innerWidth / Math.max(innerHeight, 1);
    var halfW = total / 2 + 1.2;
    var vF = (camera.fov * Math.PI) / 180,
      hF = 2 * Math.atan(Math.tan(vF / 2) * asp);
    tRadius = clamp(halfW / Math.tan(hF / 2) + 2, 12, 70);
    document.getElementById("comparebar").classList.add("show");
    setBtn("b-compare", true);
    showToast("⚖️ True sizes — tap a planet for facts!");
    speak(
      "Compare sizes! Jupiter is the biggest! Can you find the smallest planet?",
    );
    buzz(12);
  }
  function exitCompare(silent) {
    if (!compareMode) return;
    compareMode = false;
    orbitGroup.visible = showOrbits;
    ecliptic.visible = showEcliptic;
    belt.visible = true;
    sun.visible = true;
    sunGlow.visible = true;
    corona.visible = true;
    rays.visible = true;
    streak.visible = true;
    coronaShell.visible = true;
    cometHead.visible = true;
    cometTail.visible = true;
    tailGlow.visible = true;
    bodies.forEach(function (b) {
      b.trail.line.visible = showTrails;
    });
    sunLight.position.set(0, 0, 0);
    document.getElementById("comparebar").classList.remove("show");
    setBtn("b-compare", false);
    resetTrails();
    updateFocusScene();
    if (!silent) showToast("Back to orbits");
  }
  function resetTrails() {
    bodies.forEach(function (b) {
      var R = b.distBase * distSpread;
      orbitPos(b.data, b.angle, R, orbV);
      b.mesh.position.copy(orbV);
      b.mesh.scale.setScalar(sizeBoost);
      b.trail.hist.length = 0;
      for (var s = 0; s < TRAIL_N; s++) b.trail.push(b.mesh.position);
    });
  }
  function updateFocusScene() {
    bodies.forEach(function (b) {
      b.mesh.visible = compareMode || !focusName || b.data.name === focusName;
      b.trail.line.visible = showTrails && !compareMode && !focusName;
    });
    var sunVisible = !compareMode && (!focusName || focusName === "Sun");
    [sun, sunGlow, corona, rays, streak, coronaShell].forEach(function (o) {
      o.visible = sunVisible;
    });
    orbitGroup.visible = showOrbits && !compareMode && !focusName;
    ecliptic.visible = showEcliptic && !compareMode && !focusName;
    belt.visible = !compareMode && !focusName;
    [cometHead, cometTail, tailGlow].forEach(function (o) {
      o.visible = !compareMode && !focusName;
    });
  }
  var STEPORDER = [
    "Sun",
    "Mercury",
    "Venus",
    "Earth",
    "Mars",
    "Jupiter",
    "Saturn",
    "Uranus",
    "Neptune",
    "Pluto",
  ];
  function stepFocus(d) {
    stopCount();
    stopSong();
    var i = STEPORDER.indexOf(focusName);
    if (i < 0) i = d > 0 ? -1 : 0;
    focusBody(STEPORDER[(i + d + STEPORDER.length) % STEPORDER.length]);
  }
  function syncFocusBar() {
    var bar = document.getElementById("focusbar");
    if (!bar) return;
    document.body.classList.toggle("has-focus", !!focusName);
    window.dispatchEvent(new Event("spacechange"));
    if (focusName) {
      bar.classList.add("show");
      document.getElementById("focusbarName").textContent =
        focusName === "Sun" ? "☀ SOL" : focusName.toUpperCase();
      try {
        var kick = document.getElementById("focusbarKicker");
        if (kick)
          kick.textContent =
            typeof tour !== "undefined" && tour.active
              ? "TOUR " + (tour.idx + 1) + "/" + TOURORDER.length
              : "TRACKING";
      } catch (e) {}
    } else bar.classList.remove("show");
    var diveBtn = document.getElementById("b-dive");
    if (diveBtn) diveBtn.classList.toggle("show", focusName === "Earth");
    try {
      if (typeof bodies !== "undefined")
        bodies.forEach(function (b) {
          if (b.label)
            b.label.classList.toggle("active", b.data.name === focusName);
        });
      if (typeof sunLabel !== "undefined" && sunLabel)
        sunLabel.classList.toggle("active", focusName === "Sun");
    } catch (e) {}
  }
  function focusedRec() {
    for (var i = 0; i < bodies.length; i++)
      if (bodies[i].data.name === focusName) return bodies[i];
    return null;
  }

  var _diving = false;
  function diveEarth() {
    stopActivities();
    if (_diving) return;
    _diving = true;
    var fade = document.getElementById("earthFade");
    var earthRec = focusedRec();
    if (!earthRec) {
      _diving = false;
      return;
    }
    targetGoal = earthRec.mesh.position.clone();
    tRadius = 0.5;
    fade.classList.add("active");
    setTimeout(function () {
      window.location.href = "earth.html";
    }, 850);
  }

  var SUN_INFO = {
    name: "Sun",
    diam: "1,392,700 km",
    au: "—",
    year: "—",
    day: "About 27 days",
    blurb: "Our nearest star.",
  };
  function renderInfo() {
    var rec = focusedRec(),
      d = focusName === "Sun" ? SUN_INFO : rec ? rec.data : null;
    if (!d) {
      infocard.style.display = "none";
      return;
    }
    var g = SpaceGuides[focusName],
      earthWide = parseFloat(d.diam.replace(/[^0-9.]/g, "")) / 12742;
    infocard.style.display = "block";
    infocard.innerHTML =
      '<div class="world-guide"><div class="guide-head"><span class="mini-world ' +
      focusName.toLowerCase() +
      '" style="--world-color:' +
      g.color +
      '" aria-hidden="true"></span><div><div class="guide-kicker">' +
      g.type +
      "</div><h3>" +
      focusName +
      '</h3></div><button class="guide-listen" data-listen aria-label="Hear this world">🔊 Hear this world</button></div><p class="guide-fact">' +
      g.fact +
      '</p><div class="guide-stats"><div><strong>' +
      d.diam +
      "</strong><small>Width across</small></div><div><strong>" +
      (focusName === "Sun" ? "109 Earths wide" : d.year) +
      "</strong><small>" +
      (focusName === "Sun" ? "Size comparison" : "One trip around the Sun") +
      '</small></div></div><details class="guide-more"><summary>Discover more</summary><p>' +
      g.detail +
      '</p><div class="meta"><span>One rotation</span><span>' +
      d.day +
      "</span>" +
      (focusName === "Sun"
        ? ""
        : "<span>Distance from the Sun</span><span>" +
          d.au +
          " × Earth–Sun</span><span>Width compared with Earth</span><span>" +
          earthWide.toFixed(2) +
          "×</span>") +
      '</div><p class="guide-challenge">Try it: ' +
      g.question +
      '</p><a class="guide-source" href="https://science.nasa.gov/' +
      (focusName === "Sun"
        ? "sun"
        : focusName === "Pluto"
          ? "dwarf-planets/pluto"
          : focusName.toLowerCase()) +
      '/" target="_blank" rel="noopener">Explore with NASA ↗</a>' +
      (focusName === "Earth"
        ? '<a class="guide-listen divebtn" href="earth.html">🌍 Explore our home</a>'
        : "") +
      "</details></div>";
    if (!window.SpaceSpeech.supported) {
      var listen = infocard.querySelector("[data-listen]");
      listen.disabled = true;
      listen.textContent = "Voice unavailable";
      listen.setAttribute("aria-label", "Voice unavailable");
    }
    infocard
      .querySelector("[data-listen]")
      .addEventListener("click", function () {
        window.SpaceSpeech.active
          ? window.SpaceSpeech.stop()
          : window.SpaceSpeech.say(g.fact + " " + g.detail);
      });
  }

  var focusGrid = document.getElementById("focusGrid");
  var focusBtns = {};
  ["Sun"]
    .concat(
      PLANETS.map(function (p) {
        return p.name;
      }),
    )
    .forEach(function (n) {
      var EMOJI = {
        Sun: "☀️",
        Mercury: "🌑",
        Venus: "🌕",
        Earth: "🌍",
        Mars: "🔴",
        Jupiter: "🟠",
        Saturn: "🪐",
        Uranus: "🔵",
        Neptune: "🔷",
      };
      var b = document.createElement("button");
      b.textContent = (EMOJI[n] || "🪐") + " " + n;
      b.title = n;
      b.addEventListener("click", function () {
        focusName === n ? clearFocus() : focusBody(n);
      });
      focusGrid.appendChild(b);
      focusBtns[n] = b;
    });
  function syncFocusGrid() {
    for (var k in focusBtns) {
      if (focusBtns.hasOwnProperty(k)) {
        focusBtns[k].classList.toggle("on", focusName === k);
        focusBtns[k].setAttribute("aria-pressed", focusName === k);
      }
    }
  }

  /* ---------- camera: 1-finger/mouse orbit · pinch/wheel zoom · 2-finger/right-drag pan ---------- */
  var target = new THREE.Vector3(0, 0, 0),
    targetGoal = null;
  var yaw = 0.6,
    pitch = 0.55,
    radius = 30,
    tYaw = yaw,
    tPitch = pitch,
    tRadius = radius;
  var autoOrbit = false,
    orbitSpeed = 0.06,
    dragging = false,
    panning = false;
  var HOME = { yaw: 0.6, pitch: 0.68, radius: innerWidth < 720 ? 76 : 48 };
  function dampF(a, b, l, dt) {
    return a + (b - a) * (1 - Math.exp(-l * dt));
  }
  function applyCam(dt) {
    var d = reduceMotion ? 1 : Math.min(dt || 0.016, 0.05);
    var offset = focusName && innerWidth < 720 ? innerHeight * 0.17 : 0;
    var ox = focusName && innerWidth > 720 ? -innerWidth * 0.13 : 0;
    if (
      camera.view === null ||
      Math.abs(camera.view.offsetY - offset) > 0.1 ||
      camera.view.offsetX !== ox
    )
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        ox,
        offset,
        innerWidth,
        innerHeight,
      );
    yaw = dampF(yaw, tYaw, 9, d);
    pitch = dampF(pitch, tPitch, 9, d);
    radius = dampF(radius, tRadius, 11, d);
    if (targetGoal) {
      target.lerp(targetGoal, 1 - Math.exp(-9 * d));
      if (target.distanceTo(targetGoal) < 0.05) targetGoal = null;
    }
    var cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    camera.position.set(
      target.x + radius * cp * Math.sin(yaw),
      target.y + radius * sp,
      target.z + radius * cp * Math.cos(yaw),
    );
    camera.lookAt(target);
  }
  /* zoom limits follow the tracked body so you can get close to tiny
     planets without ever entering them; overview stays wide */
  function minZoom() {
    if (typeof focusedRec !== "undefined") {
      try {
        if (focusName === "Sun") return 4.6;
        var fr = focusedRec();
        if (fr)
          return Math.max(
            0.55,
            fr.data.radius *
              (typeof sizeBoost !== "undefined" ? sizeBoost : 1) *
              2.4,
          );
      } catch (e) {}
    }
    return 2.2;
  }
  function maxZoom() {
    return 130;
  }
  function clampZoom(v) {
    return clamp(v, minZoom(), maxZoom());
  }
  function panBy(dx, dy, keepFocus) {
    var s = (2 * radius * Math.tan((camera.fov * Math.PI) / 360)) / innerHeight;
    var fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    var right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize();
    var up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    target.addScaledVector(right, -dx * s);
    target.addScaledVector(up, dy * s);
    targetGoal = null;
    if (focusName && !keepFocus) {
      clearFocus(true);
      syncFocusBar();
      showToast("Released — free camera");
    }
  }
  function buzz(p) {
    try {
      if (navigator.vibrate) navigator.vibrate(p);
    } catch (e) {}
  }
  var fingers = window.Fingers(), // hand.js: the finger that moves counts, two zoom only when both move.
    pointerTargets = new Map();
  var velYaw = 0,
    velPitch = 0,
    lastInteract = Date.now();
  container.addEventListener("pointerdown", function (e) {
    introSweep = 1;
    if (tour.active || count.active || song.active) stopActivities();
    window.SpaceSpeech.stop();
    lastInteract = Date.now();
    if (e.isPrimary) fingers.clear();
    if (!fingers.down(e.pointerId, e.clientX, e.clientY, e.timeStamp, e.pointerType === "touch" ? Math.max(e.width, e.height) : 0)) return; // A palm.
    pointerTargets.set(e.pointerId, e.target.closest(".plabel"));
    if (fingers.size === 1) {
      dragging = true;
      panning = e.button === 2 || e.shiftKey;
      velYaw = 0;
      velPitch = 0;
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {}
  });
  window.addEventListener("pointermove", function (e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
    mouseType = e.pointerType || "mouse";
    var m = fingers.move(e.pointerId, e.clientX, e.clientY);
    if (!m) return;
    if (m.pinch) {
      dragging = true;
      tRadius = clampZoom(tRadius / m.zoom);
      /* locked on a world: only a deliberate 2-finger drag (>10px) breaks
         lock into a pan, else the target stays glued to the planet */
      if (!focusName || Math.hypot(m.dx, m.dy) > 10) panBy(m.dx * 1.4, m.dy * 1.4);
      velYaw = 0;
      velPitch = 0;
      return;
    }
    dragging = true; // Also when a thumb that lay there has just gone.
    if (panning || e.buttons === 2) {
      panBy(m.dx, m.dy);
      velYaw = 0;
      velPitch = 0;
    } else {
      var k = e.pointerType === "touch" ? 0.0085 : 0.0052;
      var k2 = e.pointerType === "touch" ? 0.0068 : 0.0042;
      var dYaw = -m.dx * k,
        dPitch = m.dy * k2;
      tYaw -= m.dx * k;
      tPitch = clamp(tPitch + m.dy * k2, 0.06, 1.45);
      velYaw = velYaw * 0.65 + dYaw * 0.35;
      velPitch = velPitch * 0.65 + dPitch * 0.35;
    }
  });
  function endPointer(e) {
    lastInteract = Date.now();
    var target = pointerTargets.get(e.pointerId);
    pointerTargets.delete(e.pointerId);
    var tap = fingers.up(e.pointerId, e.timeStamp).tap;
    if (!fingers.moving) {
      // A thumb that only lies there does not keep the picture held.
      dragging = false;
      panning = false;
    }
    if (tap) {
      if (target) {
        if (e.pointerType === "touch") target.click();
      } else handleClick(e.clientX, e.clientY);
    }
  }
  window.addEventListener("pointerup", endPointer);
  window.addEventListener("pointercancel", function (e) {
    fingers.up(e.pointerId, e.timeStamp, true);
    pointerTargets.delete(e.pointerId);
    if (!fingers.moving) {
      dragging = false;
      panning = false;
    }
  });
  container.addEventListener(
    "wheel",
    function (e) {
      e.preventDefault();
      introSweep = 1;
      lastInteract = Date.now();
      var unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
      tRadius = clampZoom(
        tRadius * Math.exp(clamp(e.deltaY * unit, -160, 160) * 0.0015),
      );
    },
    { passive: false },
  );
  container.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });
  container.addEventListener("dblclick", function () {
    releaseFocus();
  });

  /* ---------- picking ---------- */
  var ray = new THREE.Raycaster(),
    mouseX = 0,
    mouseY = 0,
    mouseType = "mouse",
    hovered = null;
  function pick(cx, cy) {
    var r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((cx - r.left) / r.width) * 2 - 1,
        -((cy - r.top) / r.height) * 2 + 1,
      ),
      camera,
    );
    var meshes = [sun];
    for (var i = 0; i < bodies.length; i++) meshes.push(bodies[i].mesh);
    var hits = ray.intersectObjects(meshes, false);
    return hits.length ? hits[0].object : null;
  }
  function handleClick(cx, cy) {
    var o = pick(cx, cy);
    if (!o) {
      if (focusName) releaseFocus();
      return;
    }
    if (tour.active) stopTour();
    if (o === sun) focusBody("Sun");
    else if (o.userData && o.userData.label) focusBody(o.userData.label);
  }
  function clearHover() {
    if (hovered && hovered !== sun) {
      try {
        hovered.material.emissive.setHex(0x000000);
      } catch (e) {}
    }
    hovered = null;
  }

  /* ---------- keys ---------- */
  var keys = {};
  var order = [
    "Mercury",
    "Venus",
    "Earth",
    "Mars",
    "Jupiter",
    "Saturn",
    "Uranus",
    "Neptune",
  ];
  window.addEventListener("keydown", function (e) {
    if (
      !e.key ||
      document.querySelector("dialog[open]") ||
      /INPUT|BUTTON|A|SUMMARY/.test(e.target.tagName)
    )
      return;
    var k = e.key.toLowerCase();
    if (k === "h") document.body.classList.toggle("ui-hidden");
    if (k === "r") {
      goOverview();
    }
    if (k === " ") {
      e.preventDefault();
      togglePause();
    }
    if (k === "escape") {
      stopActivities();
      releaseFocus();
    }
    if (k === "0") focusBody("Sun");
    if (k === "k") setKid(!kidMode);
    if (k === "g") {
      quiz.active ? stopQuiz() : startQuiz();
    }
    var n = parseInt(k, 10);
    if (n >= 1 && n <= 8) focusBody(order[n - 1]);
    if (k === "9") focusBody("Pluto");
  });

  /* ---------- panel wiring ---------- */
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
    "r-warp",
    "o-warp",
    function (v) {
      warp = v;
      chipWarp.textContent = (v + "").replace(/\.0$/, "") + "×";
    },
    function (v) {
      return (v + "").replace(/\.0$/, "") + "×";
    },
  );
  bindRange(
    "r-size",
    "o-size",
    function (v) {
      sizeBoost = v;
    },
    function (v) {
      return v.toFixed(2) + "×";
    },
  );
  bindRange(
    "r-dist",
    "o-dist",
    function (v) {
      distSpread = v;
      layoutOrbits();
    },
    function (v) {
      return v.toFixed(2) + "×";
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
  function setBtn(id, on) {
    var b = document.getElementById(id);
    // While he looks for a planet its name does not stand next to it.
    if (id === "b-quiz") document.body.classList.toggle("asking", !!on);
    if (b) {
      b.classList.toggle("on", !!on);
      b.setAttribute("aria-pressed", !!on);
    }
    queueMicrotask(function () {
      window.dispatchEvent(new Event("spacechange"));
    });
  }
  function toggle(id, initial, fn) {
    var b = document.getElementById(id),
      on = !!initial;
    setBtn(id, on);
    b.addEventListener("click", function () {
      on = !b.classList.contains("on");
      setBtn(id, on);
      fn(on);
    });
  }
  var pauseBtn = document.getElementById("b-pause");
  function togglePause() {
    paused = !paused;
    introSweep = 1;
    window.SpaceSpeech.stop();
    setBtn("b-pause", paused);
    pauseBtn.textContent = paused ? "Resume" : "Pause";
  }
  pauseBtn.addEventListener("click", togglePause);
  var realBtn = document.getElementById("b-real");
  realBtn.addEventListener("click", function () {
    realistic = !realistic;
    realBtn.classList.toggle("on", realistic);
    showToast(
      realistic ? "Real orbital periods (crank warp!)" : "Cinematic periods",
    );
  });
  toggle("b-orbits", true, function (on) {
    showOrbits = on;
    updateFocusScene();
  });
  toggle("b-labels", true, function (on) {
    showLabels = on;
    labelLayer.style.display = on ? "block" : "none";
  });
  toggle("b-moons", true, function (on) {
    showMoons = on;
    bodies.forEach(function (b) {
      if (b.moon) b.moon.visible = on;
    });
  });
  toggle("b-orbit", false, function (on) {
    autoOrbit = on;
  });
  toggle("b-trails", true, function (on) {
    showTrails = on;
    updateFocusScene();
  });
  toggle("b-ecliptic", true, function (on) {
    showEcliptic = on;
    updateFocusScene();
  });
  setBtn("b-kid", false);
  document.getElementById("b-kid").addEventListener("click", function () {
    setKid(!kidMode);
  });
  setBtn("b-voice", false);
  document.getElementById("b-voice").addEventListener("click", function () {
    voiceOn = !voiceOn;
    setBtn("b-voice", voiceOn);
    if (!voiceOn) window.SpaceSpeech.stop();
  });
  document.getElementById("b-tour").addEventListener("click", function () {
    if (tour.active) {
      stopTour();
    } else {
      startTour();
    }
  });
  document.getElementById("b-quiz").addEventListener("click", function () {
    if (quiz.active && quiz.kind === "planet") {
      stopQuiz();
    } else {
      startQuiz();
    }
  });
  document.getElementById("b-colors").addEventListener("click", function () {
    if (quiz.active && quiz.kind === "color") {
      stopQuiz();
    } else {
      startColorGame();
    }
  });
  document.getElementById("b-size").addEventListener("click", function () {
    if (quiz.active && quiz.kind === "size") {
      stopQuiz();
    } else {
      startSizeGame();
    }
  });
  document.getElementById("b-song").addEventListener("click", function () {
    if (song.active) {
      stopSong();
    } else {
      playSong();
    }
  });
  document.getElementById("b-count").addEventListener("click", function () {
    if (count.active) {
      stopCount();
    } else {
      startCount();
    }
  });
  document.getElementById("b-quizstop").addEventListener("click", stopQuiz);
  document.getElementById("b-compare").addEventListener("click", function () {
    compareMode ? exitCompare() : enterCompare();
  });
  document
    .getElementById("b-compareexit")
    .addEventListener("click", function () {
      exitCompare();
    });
  document.getElementById("b-gotit").addEventListener("click", function () {
    document.getElementById("onboard").classList.remove("show");
    document.getElementById("onboard").close();
    try {
      localStorage.setItem("nebula-solar-seen", "1");
    } catch (e) {}
  });
  document.getElementById("b-help").addEventListener("click", function () {
    document.getElementById("onboard").classList.add("show");
    document.getElementById("onboard").showModal();
  });
  document.getElementById("b-reset").addEventListener("click", function () {
    goOverview();
  });
  document.getElementById("b-release").addEventListener("click", function () {
    releaseFocus();
  });
  document.getElementById("b-overview").addEventListener("click", function () {
    goOverview();
  });
  document.getElementById("b-dive").addEventListener("click", function () {
    diveEarth();
  });
  document.getElementById("b-prev").addEventListener("click", function () {
    if (tour.active) stopTour();
    stepFocus(-1);
  });
  document.getElementById("b-next").addEventListener("click", function () {
    if (tour.active) stopTour();
    stepFocus(1);
  });
  var panel = document.getElementById("panel");
  document.getElementById("panelToggle").addEventListener("click", function () {
    panel.showModal();
  });

  var _loV = new THREE.Vector3();
  function layoutOrbits() {
    belt.scale.setScalar(distSpread);
    bodies.forEach(function (b) {
      var attr = b.orbitLine.geometry.attributes.position;
      var R = b.distBase * distSpread;
      for (var s = 0; s <= 128; s++) {
        var a = (s / 128) * Math.PI * 2;
        orbitPos(b.data, a, R, _loV);
        attr.setXYZ(s, _loV.x, _loV.y, _loV.z);
      }
      attr.needsUpdate = true;
    });
  }

  /* ---------- loop ---------- */
  var animationFrame = null;
  var clock = new THREE.Clock(),
    fpsEl = document.getElementById("fps");
  var introSweep = 0;
  var frames = 0,
    fpsT = 0,
    first = true;
  var projV = new THREE.Vector3();
  var labelRects = [];
  function placeLabel(el, obj, off) {
    projV.copy(obj).project(camera);
    var x = (projV.x * 0.5 + 0.5) * innerWidth,
      y = (-projV.y * 0.5 + 0.5) * innerHeight - (off || 0);
    var w =
        el._width ||
        (el._width =
          el.getBoundingClientRect().width || el.textContent.length * 8 + 28),
      h = 44;
    var rect = { l: x - w / 2, r: x + w / 2, t: y - h * 1.3, b: y - h * 0.3 };
    var blocked =
      projV.z > 1 ||
      !showLabels ||
      rect.l < 10 ||
      rect.r > innerWidth - 10 ||
      rect.t < (innerWidth <= 720 && innerHeight <= 650 ? 154 : 112) ||
      rect.b > innerHeight - 105;
    if (!blocked)
      blocked = labelRects.some(function (r) {
        return (
          rect.l < r.r + 6 &&
          rect.r > r.l - 6 &&
          rect.t < r.b + 6 &&
          rect.b > r.t - 6
        );
      });
    if (blocked) {
      el.tabIndex = -1;
      el.style.display = "none";
      return;
    }
    labelRects.push(rect);
    if (el.style.pointerEvents !== "none") el.tabIndex = 0;
    el.style.display = "block";
    el.style.left = "0";
    el.style.top = "0";
    el.style.transform =
      "translate3d(" +
      x.toFixed(1) +
      "px," +
      y.toFixed(1) +
      "px,0) translate(-50%,-130%)";
  }

  function animate() {
    animationFrame = null;
    if (document.hidden || contextLost) return;
    animationFrame = requestAnimationFrame(animate);
    var rawDt = Math.min(clock.getDelta(), 0.05),
      t = simT;
    var dt = paused ? 0 : rawDt;
    simT += dt * warp;

    if (introSweep < 1) {
      introSweep = Math.min(1, introSweep + rawDt * 0.32);
      var ie = 1 - Math.pow(1 - introSweep, 3);
      tRadius = 70 + (HOME.radius - 70) * ie;
    }
    if (autoOrbit && !dragging && !paused) tYaw += rawDt * orbitSpeed;
    /* flick inertia */
    if (
      !reduceMotion &&
      !dragging &&
      (Math.abs(velYaw) > 0.00004 || Math.abs(velPitch) > 0.00004)
    ) {
      tYaw += velYaw * rawDt * 60 * 0.5;
      tPitch = clamp(tPitch + velPitch * rawDt * 60 * 0.5, 0.06, 1.45);
      var idec = Math.pow(0.94, rawDt * 60);
      velYaw *= idec;
      velPitch *= idec;
    } else if (!dragging) {
      velYaw = 0;
      velPitch = 0;
    }
    /* gentle idle drift when untouched on overview */
    if (
      !reduceMotion &&
      !dragging &&
      !focusName &&
      !tour.active &&
      !paused &&
      Date.now() - lastInteract > 25000
    )
      tYaw += rawDt * 0.02;

    bodies.forEach(function (b) {
      var R = b.distBase * distSpread;
      if (!compareMode) {
        var T = orbitTime(b.data);
        var w = ((Math.PI * 2) / T) * warp * dt;
        b.angle += w;
        orbitPos(b.data, b.angle, R, orbV);
        b.mesh.position.copy(orbV);
        b.mesh.scale.setScalar(sizeBoost);
      } else {
        if (b.slot)
          b.mesh.position.lerp(
            b.slot,
            reduceMotion ? 1 : 1 - Math.exp(-8 * rawDt),
          );
        b.mesh.scale.setScalar(b.cmpScale || sizeBoost);
      }
      // Spin around the tilted local axis, so rings stay in the equatorial plane.
      b.mesh.rotateY(dt * warp * b.data.rot * 0.4);
      if (!compareMode && b.moons && showMoons && b.mesh.visible) {
        for (var q2 = 0; q2 < b.moons.length; q2++) {
          var mo = b.moons[q2];
          mo.m.visible = true;
          mo.a += dt * warp * mo.sp;
          mo.m.position.set(
            b.mesh.position.x + Math.cos(mo.a) * mo.r * sizeBoost,
            b.mesh.position.y + Math.sin(mo.a * 1.7) * 0.1,
            b.mesh.position.z + Math.sin(mo.a) * mo.r * sizeBoost,
          );
        }
      } else if (b.moons) {
        for (var q3 = 0; q3 < b.moons.length; q3++)
          b.moons[q3].m.visible = false;
      }
      if (!compareMode && b.moon && showMoons && b.mesh.visible) {
        b.moon.visible = true;
        b.moonAngle += dt * warp * 1.4;
        b.moon.position.set(
          b.mesh.position.x + Math.cos(b.moonAngle) * 0.85 * sizeBoost,
          b.mesh.position.y + 0.15,
          b.mesh.position.z + Math.sin(b.moonAngle) * 0.85 * sizeBoost,
        );
      } else if (b.moon) {
        b.moon.visible = false;
      }
    });
    if (showTrails && !paused && !compareMode)
      bodies.forEach(function (b) {
        b.trail.push(b.mesh.position);
      });
    sun.rotation.y += dt * 0.05;
    sunUniforms.uTime.value = reduceMotion ? 0 : simT;
    coronaUniforms.uTime.value = reduceMotion ? 0 : simT;
    var breathe = 1 + Math.sin(t * 1.3) * 0.004 + Math.sin(t * 4.7) * 0.0015;
    sun.scale.setScalar(breathe);
    coronaShell.scale.setScalar(1 + Math.sin(t * 1.4) * 0.004);
    glareCur += (glareTarget - glareCur) * Math.min(1, rawDt * 3);
    var glareF = 0.3 + 0.7 * glareCur;
    coronaUniforms.glowStrength.value =
      (0.46 + Math.sin(t * 1.9) * 0.025 + Math.sin(t * 3.7) * 0.012) *
      (0.55 + 0.45 * glareCur);
    sunGlow.material.opacity =
      (0.54 + Math.sin(t * 2.1) * 0.018 + Math.sin(t * 1.1) * 0.012) * glareF;
    var gs = 12 + Math.sin(t * 1.3) * 0.18;
    sunGlow.scale.set(gs, gs, 1);
    corona.material.opacity = (0.21 + Math.sin(t * 1.7 + 1.2) * 0.018) * glareF;
    corona.scale.set(
      22 + Math.sin(t * 1.4) * 0.35,
      22 + Math.sin(t * 1.4) * 0.35,
      1,
    );
    if (!reduceMotion && !paused) {
      try {
        rays.material.rotation += rawDt * 0.05;
      } catch (e) {}
    }
    rays.material.opacity =
      (0.07 + Math.sin(t * 1.2) * 0.012 + Math.sin(t * 2.1) * 0.008) * glareF;
    streak.material.opacity = (0.08 + Math.sin(t * 1.5) * 0.012) * glareF;
    sunLight.intensity =
      2.3 + Math.sin(t * 2.1) * 0.018 + Math.sin(t * 3.7) * 0.012;
    if (!reduceMotion && !paused) {
      stars1.rotation.y += rawDt * 0.0025;
      stars2.rotation.y -= rawDt * 0.0018;
      band.rotation.y += rawDt * 0.0012;
      stars1.material.opacity = 0.82 + Math.sin(t * 1.7) * 0.08;
      stars2.material.opacity = 0.55 + Math.sin(t * 2.3) * 0.12;
    }
    belt.rotation.y += dt * 0.02;
    bodies.forEach(function (b) {
      if (b.clouds) b.clouds.rotation.y += dt * warp * 0.45;
      b.orbitLine.material.opacity = b.data.name === focusName ? 0.85 : 0.26;
    });
    /* comet */
    cometAng += dt * warp * ((Math.PI * 2) / 70);
    cometHead.position.set(
      Math.cos(cometAng) * 26,
      2.0 + Math.sin(cometAng * 2) * 4,
      Math.sin(cometAng) * 15,
    );
    var cLen = cometHead.position.length();
    var cProx = clamp(1 - cLen / 32, 0, 1);
    var cAway = cometHead.position.clone().normalize();
    var cTail = 2.5 + cProx * 5;
    tailPos[0] = cometHead.position.x;
    tailPos[1] = cometHead.position.y;
    tailPos[2] = cometHead.position.z;
    tailPos[3] = cometHead.position.x + cAway.x * cTail;
    tailPos[4] = cometHead.position.y + cAway.y * cTail;
    tailPos[5] = cometHead.position.z + cAway.z * cTail;
    tailGeo.attributes.position.needsUpdate = true;
    tailMat.opacity = 0.3 + cProx * 0.55;
    cometHead.material.opacity = 0.65 + cProx * 0.35;
    var cS = 1.1 + cProx * 0.9;
    cometHead.scale.set(cS, cS, 1);
    tailGlow.position
      .copy(cometHead.position)
      .addScaledVector(cAway, cTail * 0.45);
    tailGlow.scale.set(1.4 + cTail * 0.55, 0.9 + cTail * 0.3, 1);
    tailGlow.material.opacity = tailMat.opacity * 0.55;
    tourTick(rawDt);
    countTick(rawDt);
    songTick(rawDt);
    if (celeb.mesh && celeb.t < 1) {
      celeb.t = Math.min(1, celeb.t + rawDt * 1.8);
      celeb.mesh.scale.setScalar(
        sizeBoost * (1 + Math.sin(celeb.t * Math.PI) * 0.55),
      );
      if (celeb.t >= 1) celeb.mesh.scale.setScalar(sizeBoost);
    }

    /* follow focus — soft track so orbit still feels alive (fixed frame in compare) */
    if (!compareMode) {
      var fTrack = reduceMotion ? 1 : 1 - Math.exp(-14 * rawDt);
      if (focusName === "Sun") {
        target.lerp(sun.position, fTrack);
      } else {
        var fr = focusedRec();
        if (fr) target.lerp(fr.mesh.position, fTrack);
      }
    }

    /* hover (mouse only — skip on touch for perf) */
    var wantHover =
      !paused &&
      !dragging &&
      !isCoarse &&
      mouseType !== "touch" &&
      frames % 6 === 0;
    if (wantHover) {
      var hov = pick(mouseX, mouseY);
      clearHover();
      if (hov) {
        hovered = hov;
        document.body.style.cursor = "pointer";
        try {
          if (hov !== sun) hov.material.emissive.setHex(0x2a1c00);
        } catch (e) {}
        tooltip.style.display = "block";
        tooltip.style.left = mouseX + 14 + "px";
        tooltip.style.top = mouseY + 12 + "px";
        tooltip.textContent =
          hov === sun
            ? "☉ SOL — click to track"
            : "◆ " + hov.userData.label + " — click to track";
      } else {
        tooltip.style.display = "none";
        document.body.style.cursor = "default";
      }
    }
    if (dragging || isCoarse) tooltip.style.display = "none";

    /* live distance readout in focusbar */
    if (focusName && frames % 10 === 0) {
      try {
        var fmeta = document.getElementById("focusbarMeta");
        if (fmeta) {
          if (focusName === "Sun") fmeta.textContent = "G2V · Ø 1.39M km";
          else {
            var mfr = focusedRec();
            if (mfr) {
              if (compareMode) fmeta.textContent = "Ø " + mfr.data.diam;
              else {
                var _R0 = mfr.distBase * distSpread,
                  _rl = mfr.mesh.position.length();
                fmeta.textContent =
                  (mfr.data.au * (_rl / _R0)).toFixed(2) +
                  " AU · " +
                  mfr.data.year;
              }
            } else fmeta.textContent = "";
          }
        }
      } catch (e) {}
    }

    applyCam(rawDt);
    renderer.render(scene, camera);

    /* labels */
    if (showLabels) {
      labelRects = [];
      if (sun.visible) placeLabel(sunLabel, sun.position, 34);
      else {
        sunLabel.style.display = "none";
        sunLabel.tabIndex = -1;
      }
      var farView = radius > 48 && !compareMode;
      var sunD = camera.position.distanceTo(sun.position);
      projV.copy(sun.position).project(camera);
      var sunOnScreen = projV.z < 1;
      var sunSX = (projV.x * 0.5 + 0.5) * innerWidth,
        sunSY = (-projV.y * 0.5 + 0.5) * innerHeight;
      var sunRPx = sunOnScreen
        ? ((SUN_R / sunD) * (innerHeight * 0.5)) /
          Math.tan((camera.fov * 0.5 * Math.PI) / 180)
        : 0;
      bodies.forEach(function (b) {
        if (!b.mesh.visible) {
          b.label.style.display = "none";
          b.label.tabIndex = -1;
          return;
        }
        placeLabel(
          b.label,
          b.mesh.position,
          14 + b.mesh.scale.x * b.data.radius * 22,
        );
        b.label.style.opacity =
          farView && b.data.name !== focusName && b.data.radius < 0.5
            ? "0.45"
            : "1";
        if (!compareMode && sunOnScreen && b.data.name !== focusName) {
          tmpV.copy(b.mesh.position).project(camera);
          if (
            tmpV.z < 1 &&
            camera.position.distanceTo(b.mesh.position) > sunD
          ) {
            var ldx = (tmpV.x * 0.5 + 0.5) * innerWidth - sunSX,
              ldy = (-tmpV.y * 0.5 + 0.5) * innerHeight - sunSY;
            if (ldx * ldx + ldy * ldy < sunRPx * sunRPx * 1.32)
              b.label.style.display = "none";
          }
        }
      });
      if (!compareMode && !focusName) {
        cometHead.getWorldPosition(tmpV);
        placeLabel(cometLabel, tmpV, 24);
      } else cometLabel.style.display = "none";
    } else {
      cometLabel.style.display = "none";
    }

    if (first) {
      first = false;
      document.getElementById("loader").classList.add("done");
    }
    frames++;
    fpsT += rawDt;
    if (fpsT >= 0.5) {
      var fps = Math.round(frames / fpsT);
      fpsEl.textContent = paused ? "II" : String(fps);
      frames = 0;
      fpsT = 0;
      autoQuality(fps);
    }
  }
  var lowT = 0;
  function autoQuality(fps) {
    if (paused) return;
    if (fps < 27 && !lowQ) {
      lowT++;
      if (lowT >= 4) {
        lowQ = true;
        renderer.setPixelRatio(1);
      }
    } else if (fps > 50 && lowQ) {
      lowT = 0;
    } else lowT = 0;
  }
  var lowQ = false;

  window.addEventListener("resize", function () {
    camera.clearViewOffset();
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stopActivities();
      if (animationFrame) cancelAnimationFrame(animationFrame);
      animationFrame = null;
    } else {
      lastInteract = Date.now();
      clock.getDelta();
      if (!animationFrame) animate();
    }
  });
  window.addEventListener("pagehide", stopActivities);
  window.addEventListener("adventurenavigationopen", function () {
    stopTour();
    stopCount();
    stopSong();
  });
  function stopActivities() {
    stopQuiz();
    stopTour();
    stopCount();
    stopSong();
    celeb.t = 1;
    window.SpaceSpeech.stop();
  }
  document.getElementById("b-quiznext").addEventListener("click", function () {
    if (!quiz.active || !quiz.waiting) return;
    if (quiz.round >= 3) {
      stopQuiz();
      showToast("⭐ Mission complete! Three worlds found.");
      return;
    }
    quiz.waiting = false;
    this.hidden = true;
    if (quiz.kind === "color") nextColorQ();
    else if (quiz.kind === "size") nextSizeQ();
    else nextQuestion();
  });
  window.SPACE = {
    kind: "solar",
    items: TOURORDER.map(function (n) {
      return {
        id: n,
        name: n,
        type: SpaceGuides[n].type,
        color: SpaceGuides[n].color,
      };
    }),
    select: function (n) {
      stopTour();
      stopCount();
      stopSong();
      focusBody(n);
    },
    stop: stopActivities,
    zoom: function (f) {
      introSweep = 1;
      tRadius = clampZoom(tRadius * f);
      lastInteract = Date.now();
    },
    home: goOverview,
    pause: function () {
      togglePause();
      window.SpaceSpeech.stop();
    },
    state: function () {
      return {
        focus: focusName,
        paused: paused,
        zoom: tRadius,
        position: camera.position.toArray(),
        target: target.toArray(),
        activity: quiz.active
          ? "find"
          : tour.active
            ? "tour"
            : count.active
              ? "count"
              : song.active
                ? "song"
                : null,
        progress: tour.active
          ? tour.idx + 1 + " / " + TOURORDER.length
          : count.active
            ? count.idx + 1 + " / 8"
            : song.active
              ? song.idx + 1 + " / 8"
              : "",
        question: quiz.ask,
        waiting: quiz.waiting,
      };
    },
  };

  var contextLost = false,
    contextPaused = false;
  canvas.addEventListener("webglcontextlost", function (e) {
    e.preventDefault();
    contextLost = true;
    contextPaused = paused;
    paused = true;
    stopActivities();
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = null;
    fail("The 3D view paused. Reload to restart, or wait for it to recover.");
    window.dispatchEvent(new Event("spacechange"));
  });
  canvas.addEventListener("webglcontextrestored", function () {
    contextLost = false;
    paused = contextPaused;
    errBox.style.display = "none";
    errBox.textContent = "";
    clock.getDelta();
    if (!animationFrame && !document.hidden) animate();
    window.dispatchEvent(new Event("spacechange"));
  });
  layoutOrbits();
  tRadius = 70;
  radius = 70;
  if (reduceMotion) {
    introSweep = 1;
    tRadius = HOME.radius;
    radius = HOME.radius;
  }
  applyCam();
  setKid(true);
  setBtn("b-voice", false);
  if (reduceMotion) {
    paused = true;
    setBtn("b-pause", true);
  }

  animate();

  // After five quiet seconds the hand shows one thing to do, once: the button that brings up every world. Never while something is being asked or shown.
  window.Hand.once(() => (document.querySelector("dialog[open], #quizbar.show, #comparebar.show") || tour.active || count.active || song.active ? null : window.Hand.seen("#dock-explore")));
})();
