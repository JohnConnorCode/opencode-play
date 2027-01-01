/* The world in real 3D. Every picture is blown up into a solid toy: the outline comes from the
   picture's edge and the thickness from how far each point is from that edge. learn-stage.js
   keeps the rules (who walks, falls, eats); this file only knows how to build, light and film. */
(function () {
  "use strict";
  const T = window.THREE;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const col = (c) => new T.Color(c).convertSRGBToLinear();
  const FOV = 30, TAU = Math.PI * 2;

  // ---------- picture to toy ----------
  const shapes = new Map(), skins = new Map();
  function shape(key, im) {
    if (shapes.has(key)) return shapes.get(key);
    const G = key[0] === "@" ? 72 : 46, a = im.width / im.height;
    const nx = a >= 1 ? G : Math.max(8, Math.round(G * a)), ny = a >= 1 ? Math.max(8, Math.round(G / a)) : G;
    const w = nx + 1, h = ny + 1, c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x2 = c.getContext("2d", { willReadFrequently: true });
    x2.drawImage(im, 0, 0, w, h);
    const px = x2.getImageData(0, 0, w, h).data;
    const inside = (i, j) => i >= 0 && j >= 0 && i < w && j < h && px[(j * w + i) * 4 + 3] > 70;
    // How far is each point from the edge? Two sweeps are enough.
    const d = new Float32Array(w * h);
    const at = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : d[j * w + i]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = inside(i, j) ? 1 + Math.min(at(i - 1, j), at(i, j - 1), at(i - 1, j - 1) + 0.41, at(i + 1, j - 1) + 0.41) : 0;
    for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) if (d[j * w + i]) d[j * w + i] = Math.min(d[j * w + i], 1 + Math.min(at(i + 1, j), at(i, j + 1), at(i + 1, j + 1) + 0.41, at(i - 1, j + 1) + 0.41));
    const R = G * (key[0] === "@" ? 0.11 : 0.19);
    let z = d.map((v) => { const t = Math.min(1, Math.max(0, v - 1) / R); return (Math.sqrt(1 - (1 - t) ** 2) * R) / G; });
    for (let pass = 0; pass < 2; pass++) {
      const from = z.slice(), g = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : from[j * w + i]);
      z = z.map((v, k) => { const i = k % w, j = (k / w) | 0; return v ? (v * 4 + g(i - 1, j) + g(i + 1, j) + g(i, j - 1) + g(i, j + 1)) / 8 : 0; });
    }
    const big = Math.max(nx, ny), pos = [], uv = [], idx = [];
    for (const side of [1, -1]) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      pos.push((i - nx / 2) / big, (ny - j) / big, side * z[j * w + i]);
      uv.push(i / nx, 1 - j / ny);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (!inside(i, j) && !inside(i + 1, j) && !inside(i, j + 1) && !inside(i + 1, j + 1)) continue;
      const p = j * w + i, q = p + w, o = w * h;
      idx.push(p, q, p + 1, q, q + 1, p + 1, p + o, p + 1 + o, q + o, q + o, p + 1 + o, q + 1 + o);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.size = { w: nx / big, h: ny / big };
    shapes.set(key, g);
    return g;
  }
  function skin(key, im) {
    if (!skins.has(key)) {
      // Colour runs on past the edge of the picture, and a second map cuts the outline: no pale rim.
      const make = (paint) => {
        const c = document.createElement("canvas");
        c.width = im.width;
        c.height = im.height;
        const x = c.getContext("2d");
        paint(x);
        const t = new T.CanvasTexture(c);
        t.anisotropy = 4;
        return t;
      };
      const map = make((x) => {
        for (const r of [9, 5, 2]) for (let a = 0; a < 6.28; a += 0.523) x.drawImage(im, Math.cos(a) * r, Math.sin(a) * r);
        x.drawImage(im, 0, 0);
      });
      map.encoding = T.sRGBEncoding;
      const alphaMap = make((x) => {
        x.drawImage(im, 0, 0);
        x.globalCompositeOperation = "source-in";
        x.fillStyle = "#fff";
        x.fillRect(0, 0, im.width, im.height);
        x.globalCompositeOperation = "destination-over";
        x.fillStyle = "#000";
        x.fillRect(0, 0, im.width, im.height);
      });
      skins.set(key, new T.MeshStandardMaterial({ map, alphaMap, alphaTest: 0.6, roughness: 0.42, metalness: 0.02, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.24 }));
    }
    return skins.get(key);
  }
  function toy(key, im) {
    const m = new T.Mesh(shape(key, im), skin(key, im));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // ---------- water and grass move on the graphics chip ----------
  const WATER_V = `varying vec3 vW; varying vec2 vU; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const WATER_F = `uniform float t, shore, round, fogN, fogF; uniform vec3 deep, light, fog, lamp; uniform vec3 eye; varying vec3 vW; varying vec2 vU;
float web(vec2 p){ float v = 0.; for (int i = 0; i < 3; i++) { float k = float(i); p += vec2(sin(p.y * 1.3 + t * .6 + k), cos(p.x * 1.1 - t * .5 + k * 2.)) * .55; v += 1. - abs(sin(p.x * 1.4 + p.y * .7 + k)); } return pow(v / 3., 5.); }
void main(){ vec2 p = vW.xz; float near = smoothstep(-6., 3., vW.z);
  vec3 c = mix(deep, light, near * .75 + .12 * sin(p.x * .7 + t * .4));
  vec3 n = normalize(vec3(sin(p.x * 3.1 + t * 1.3) * .10 + sin(p.y * 5.3 - t) * .07, 1., cos(p.y * 3.7 + t * 1.1) * .12));
  vec3 e = normalize(eye - vW); float s = pow(max(0., dot(reflect(-normalize(vec3(.5, .8, -.5)), n), e)), 60.);
  c += web(p * 1.25) * .33 + s * .9; float edge = round > .5 ? smoothstep(.88, .99, length(vU - .5) * 2.) : smoothstep(.22, 0., abs(shore + sin(p.x * 1.7 + t * .9) * .07 + sin(p.x * .6 - t * .5) * .09 - vW.z));
  c = mix(c, vec3(1.), edge * (shore > 90. ? 0. : .85)) * lamp;
  c = mix(c, fog, smoothstep(fogN, fogF, distance(eye, vW)) * .8); c = pow(c, vec3(.4545));
  if (round < .5 && shore < 90. && vW.z > shore + .16 + sin(p.x * 1.7 + t * .9) * .07) discard;
  gl_FragColor = vec4(c, .94); }`;
  const GRASS_V = `uniform float t, gust; uniform vec4 finger, pond; varying float vY; varying float vR;
void main(){ vec4 p = instanceMatrix * vec4(position, 1.); vec4 root = instanceMatrix * vec4(0., 0., 0., 1.); vY = uv.y; vR = fract(root.x * 7.13 + root.z * 3.7);
  float k = uv.y * uv.y; vec2 push = vec2(sin(t * 1.8 + root.x * .9 + root.z * .6) * .09 + sin(t * 3.1 + root.x * 2.) * .03, 0.) * gust;
  vec2 d = root.xz - finger.xy; float l = length(d); push += d / max(l, .05) * smoothstep(1.1, 0., l) * .42 * finger.z;
  p.xz += push * k; p.y -= length(push) * k * .5;
  if (pond.z > 0. && length((root.xz - pond.xy) / pond.zw) < 1.08) p.y -= 9.;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * p; }`;
  const GRASS_F = `uniform vec3 low, high, lamp; varying float vY; varying float vR; void main(){ vec3 c = mix(low, high, vY * (.7 + .5 * vR)) * lamp; gl_FragColor = vec4(pow(c, vec3(.4545)), 1.); }`;

  function create(land, decor, load) {
    if (!T) return null;
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) return null;
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    let gl;
    try {
      gl = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch (_) {
      return null;
    }
    const coarse = matchMedia("(pointer: coarse)").matches;
    gl.outputEncoding = T.sRGBEncoding;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.PCFSoftShadowMap;
    gl.setClearColor(0, 0);
    gl.autoClear = false;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 1, 90);
    const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 0.75), sun = new T.DirectionalLight(0xffffff, 0.95), glow = new T.PointLight(0xffa54a, 0, 5, 1.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    scene.add(hemi, sun, sun.target, glow);
    scene.fog = new T.Fog(0xffffff, 14, 34);
    const setting = new T.Group(), actors = new T.Group(), props = new T.Group();
    scene.add(setting, actors, props);
    // The wish bubble and the fact card film one toy in a small studio of their own.
    const studio = new T.Scene(), lens = new T.PerspectiveCamera(26, 1, 0.1, 20), key = new T.DirectionalLight(0xffffff, 1.05);
    key.position.set(-1.5, 2.5, 3);
    studio.add(new T.HemisphereLight(0xffffff, 0xbfd4ff, 0.8), key);
    lens.position.set(0, 0, 3);

    const uni = { t: { value: 0 }, lamp: { value: new T.Color(1, 1, 1) }, eye: { value: new T.Vector3() }, finger: { value: new T.Vector4() }, pond: { value: new T.Vector4() }, gust: { value: 1 } };
    let W = 1, H = 1, U = 100, S = 7, D = 4.4, dist = 14, ty = 1.3, world = "farm", plain = false, horizon = 1, ok = true, sharp = 1, top = 0, cy = 0;
    let facing = 0, yaw = 0, pitch = 0.4, yawTo = 0, pitchTo = 0.4, zoom = 1, still = 0;
    const eye = { x: 0, y: 0, z: 0 }, look = { it: null, left: 0 }, calm = matchMedia("(prefers-reduced-motion: reduce)");
    let intro = 0, swirl = 0, tour = 0; // Camera moves: flying in, a turn of joy, and the slow look round behind menus.
    let clouds = [], floaters = [], pondMesh = null, dots = null;
    const v = new T.Vector3(), ray = new T.Raycaster(), flat = new T.Plane(new T.Vector3(0, 1, 0), 0);
    const X = (x) => (x - 0.5) * S, Z = (z) => (z - 0.5) * D;

    // ---------- land ----------
    function height(x, z) {
      const back = Math.max(0, -z - D / 2 - 0.3), side = Math.max(0, Math.abs(x) - S / 2 - 0.4), front = Math.max(0, z - D / 2 - 0.4);
      const fall = -0.055 * back * back - 0.02 * front * front, far = smooth(0.4, 4.5, back);
      const roll = Math.sin(x * 0.55 + 1.2) * 0.5 + Math.sin(x * 0.23 + z * 0.4) * 0.6 + Math.sin(x * 1.1 + z * 0.8 + 2) * 0.18;
      let y = fall + side * 0.05 * (1 + roll);
      if (world === "ocean") return y + (z < Z(0.46) ? -Math.min(0.9, (Z(0.46) - z) * 0.5) : 0.05);
      if (world === "canyon") {
        const gap = Math.abs(x + Math.sin(back * 0.35) * back * 0.12) - 0.3 * S * (1 - 0.86 * smooth(1, 9, back)); // The river winds off and narrows.
        const mesa = smooth(0.15, 0.45, roll * 0.6 + 0.2) * 1.4 + smooth(0.55, 0.8, roll * 0.6 + 0.2) * 1.1;
        return gap < 0 ? fall - 2.3 + 0.12 * Math.sin(z * 3) : y + mesa * smooth(1.2, 3, back) + 0.4 * far;
      }
      if (world === "city") return y;
      if (world === "space") {
        y += far * (0.5 + roll * 0.5);
        for (let i = 0; i < 11; i++) {
          const cx = Math.sin(i * 47.1) * S * 0.75, cz = Math.sin(i * 17.7) * D * 0.7 - 0.6, r = 0.28 + (Math.sin(i * 9.3) + 1) * 0.28, q = Math.hypot(x - cx, z - cz) / r;
          if (q < 1.5) y += q < 1 ? -0.13 * r * (1 - q * q) * 2 : 0.1 * r * Math.sin((q - 1) * 2 * Math.PI);
        }
        return y;
      }
      const amp = world === "snow" ? 1.9 : world === "magic" ? 1.7 : world === "jungle" ? 1.5 : 1.15;
      y += far * (0.55 + roll) * amp;
      if (world === "snow") y += far * Math.abs(Math.sin(x * 0.9 + 0.5) * Math.sin(x * 0.37 + 1)) * 1.5;
      return y;
    }
    const water = (deep, light, shore, round) => new T.ShaderMaterial({
      vertexShader: WATER_V, fragmentShader: WATER_F, transparent: true,
      uniforms: { t: uni.t, eye: uni.eye, lamp: uni.lamp, deep: { value: col(deep) }, light: { value: col(light) }, fog: { value: scene.fog.color }, fogN: { value: scene.fog.near }, fogF: { value: scene.fog.far }, shore: { value: shore }, round: { value: round ? 1 : 0 } },
    });
    function build() {
      for (const old of [...setting.children]) {
        setting.remove(old);
        if (!old.isToy) old.traverse((o) => (o.geometry?.dispose(), o.material?.dispose?.()));
      }
      clouds = [];
      floaters = [];
      pondMesh = dots = null;
      const l = land(), sky = col(l.sky[1]);
      scene.fog.color.copy(sky);
      scene.fog.near = dist + 3.5;
      scene.fog.far = dist + (l.dark ? 30 : 19);
      hemi.color.copy(col(l.dark ? "#cfd0ff" : "#ffffff"));
      hemi.groundColor.copy(col(l.ground[1])).lerp(new T.Color(1, 1, 1), 0.35);
      const wide = Math.max(34, S * 3.2), deepG = 26, geo = new T.PlaneGeometry(wide, deepG, 170, 120);
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, 0, -5);
      const p = geo.attributes.position, tint = new Float32Array(p.count * 3), near = col(l.ground[0]), low = col(l.ground[1]), hills = l.hills.map(col), c = new T.Color(), white = col("#ffffff"), cliff = [col("#c96b45"), col("#e59a68"), col("#8d3f3a")];
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = height(x, z), back = Math.max(0, -z - D / 2);
        p.setY(i, y);
        const speck = Math.sin(x * 5.1 + z * 3.3) * Math.sin(z * 4.7 - x * 1.9) * 0.5 + 0.5;
        c.copy(near).lerp(low, clamp(0.12 + (z + D / 2) / D * 0.42 + speck * 0.16, 0, 1));
        if (back > 0.5) c.lerp(hills[Math.min(hills.length - 1, Math.floor(back / 3))], smooth(0.5, 3, back) * 0.75);
        if (world === "snow" && y > 1.2) c.lerp(white, smooth(1.2, 1.9, y));
        if (world === "canyon" && (y < -0.25 && back < 1 || Math.abs(Math.abs(x) - 0.3 * S) < 0.12)) c.copy(cliff[Math.abs(Math.floor(y * 3.4)) % 3]);
        else if (world === "canyon" && back > 1) c.copy(cliff[1]).lerp(cliff[Math.abs(Math.floor(y * 2.6)) % 3], 0.45);
        else if (world === "canyon") c.copy(col("#79c553")).lerp(col("#4f9c45"), speck * 0.6);
        tint.set([c.r, c.g, c.b], i * 3);
      }
      geo.setAttribute("color", new T.BufferAttribute(tint, 3));
      geo.computeVertexNormals();
      const ground = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: world === "snow" ? 0.55 : 0.95 }));
      ground.receiveShadow = true;
      setting.add(ground);

      if (world === "ocean") {
        const g = new T.PlaneGeometry(wide, 16, 60, 40);
        g.rotateX(-Math.PI / 2);
        g.translate(0, 0, Z(0.46) - 7.6);
        const q = g.attributes.position;
        for (let i = 0; i < q.count; i++) q.setY(i, -0.055 * Math.max(0, -q.getZ(i) - D / 2 - 0.3) ** 2);
        setting.add(new T.Mesh(g, water("#0b7fc4", "#3fd6dc", Z(0.46))));
      } else if (world === "canyon") {
        const g = new T.PlaneGeometry(S * 1.2, 24, 1, 48);
        g.rotateX(-Math.PI / 2);
        const q = g.attributes.position;
        for (let i = 0; i < q.count; i++) q.setY(i, -0.055 * Math.max(0, 5 - q.getZ(i) - D / 2 - 0.3) ** 2);
        const m = new T.Mesh(g, water("#1479b8", "#49cbe8", 99));
        m.position.set(0, -1.5, -5);
        setting.add(m);
      } else if (world === "city") {
        const road = new T.Mesh(new T.PlaneGeometry(wide, D * 0.3), new T.MeshStandardMaterial({ color: col("#59616f"), roughness: 0.9 }));
        road.rotation.x = -Math.PI / 2;
        road.position.set(0, 0.012, Z(0.57));
        road.receiveShadow = true;
        const walk = road.clone();
        walk.material = new T.MeshStandardMaterial({ color: col("#e9e4da"), roughness: 0.9 });
        walk.scale.y = 1.22;
        walk.position.y = 0.006;
        setting.add(road, walk);
        const dash = new T.InstancedMesh(new T.BoxGeometry(0.42, 0.01, 0.06), new T.MeshStandardMaterial({ color: col("#ffe066") }), 40);
        const m4 = new T.Matrix4();
        for (let i = 0; i < 40; i++) dash.setMatrixAt(i, m4.makeTranslation((i - 20) * 0.85, 0.018, Z(0.57)));
        setting.add(dash);
        const lit = document.createElement("canvas");
        lit.width = 64;
        lit.height = 128;
        const b = lit.getContext("2d");
        b.fillStyle = "#fff";
        b.fillRect(0, 0, 64, 128);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {
          b.fillStyle = (i * 3 + j * 5) % 4 ? "#6f89b8" : "#ffe9a0";
          b.fillRect(8 + i * 13, 8 + j * 15, 8, 9);
        }
        const map = new T.CanvasTexture(lit);
        map.encoding = T.sRGBEncoding;
        const paint = ["#ff9f80", "#8ec5ff", "#ffd37a", "#b7a6f5", "#8fdcc0", "#f4a6c0"].map((k) => new T.MeshStandardMaterial({ map, color: col(k), roughness: 0.8 }));
        for (let row = 0; row < 2; row++) for (let i = 0; i < 17; i++) {
          const w = 0.9 + ((i * 37) % 5) * 0.12, h = 1.1 + ((i * 53 + row * 31) % 7) * 0.3 + row * 0.9, x = (i - 8) * 1.32 + row * 0.6;
          if (!row && Math.abs(x) < 1.2) continue;
          const box = new T.Mesh(new T.BoxGeometry(w, h, 0.9), paint[(i * 5 + row * 2) % 6]);
          box.position.set(x, h / 2 - 0.3 - row * 0.5, -D / 2 - 1.1 - row * 1.7);
          box.castShadow = true;
          setting.add(box);
        }
      }
      plant(l, wide);
      // Scenery uses the same toys as everything else, so the whole world is one box of toys.
      for (const [word, x, size, up] of (!plain && decor[world]) || []) {
        const im = load(word);
        im.ready.then(() => {
          if (!im.ok || !setting.children.includes(ground)) return;
          const m = toy(word, im), z = up ? -D / 2 - 5 : -D / 2 - 0.15 - (Math.round(x * 100) % 3) * 0.35, spread = (dist - z) / dist;
          m.isToy = true;
          m.scale.setScalar(size * (up ? 1.5 : 1));
          m.position.set(X(x) * spread * 1.12, up ? 1.5 + (1 - up) * 3.4 : (world === "ocean" ? -0.08 : height(X(x) * spread * 1.12, z) - 0.03), z);
          m.rotation.y = (x - 0.5) * -0.5;
          if (up) floaters.push(m);
          setting.add(m);
        });
      }
      if (world !== "space") {
        const puff = new T.SphereGeometry(1, 18, 14), mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: l.dark ? 0.02 : 0.32, transparent: true, opacity: l.dark ? 0.5 : 1, fog: false });
        for (let i = 0; i < 6; i++) {
          const g = new T.Group();
          [[0, 0, 0.5], [0.55, 0.16, 0.62], [1.15, 0, 0.5], [0.3, -0.1, 0.42], [0.85, -0.12, 0.45]].forEach(([x, y, r], k) => {
            const s = new T.Mesh(puff, mat);
            s.position.set(x, y, Math.sin(k * 2) * 0.15);
            s.scale.set(r, r * 0.78, r * 0.7);
            g.add(s);
          });
          g.scale.setScalar(0.62 + ((i * 7) % 5) * 0.1);
          g.position.set(((i / 6) * 1.6 - 0.8) * S * 1.3, 3.2 + ((i * 5) % 4) * 0.42, -6 - (i % 3));
          g.speed = 0.05 + (i % 3) * 0.03;
          clouds.push(g);
          setting.add(g);
        }
        clouds.mat = mat;
      }
    }
    const GRASS = { farm: ["#2c8a38", "#a6ea62"], jungle: ["#0f5a30", "#86e25f"], city: ["#2f8a45", "#96d873"], magic: ["#12606a", "#86f5d6"], canyon: ["#3f8f3a", "#a4dc62"] };
    function plant(l, wide) {
      const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), at = new T.Vector3(), size = new T.Vector3();
      let seed = 11;
      const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const spot = () => {
        const z = -D / 2 - 1.6 + r() * (D + 3.4), x = (r() - 0.5) * (S * 1.5 + 2);
        if (world === "city" && z > Z(0.39) && z < Z(0.75)) return null;
        if (world === "canyon" && Math.abs(x) < 0.3 * S + 0.12) return null;
        if (world === "ocean" && z < Z(0.52)) return null;
        return [x, height(x, z), z];
      };
      if (GRASS[world]) {
        const blade = new T.PlaneGeometry(0.055, 1, 1, 3);
        blade.translate(0, 0.5, 0);
        const b = blade.attributes.position;
        for (let i = 0; i < b.count; i++) b.setX(i, b.getX(i) * (1.05 - b.getY(i)));
        const n = coarse ? 1500 : 3200;
        const mesh = new T.InstancedMesh(blade, new T.ShaderMaterial({ vertexShader: GRASS_V, fragmentShader: GRASS_F, side: T.DoubleSide, uniforms: { t: uni.t, gust: uni.gust, finger: uni.finger, pond: uni.pond, lamp: uni.lamp, low: { value: col(GRASS[world][0]) }, high: { value: col(GRASS[world][1]) } } }), n);
        for (let i = 0; i < n; i++) {
          const s = spot();
          m4.compose(at.set(...(s || [0, -20, 0])), q.setFromAxisAngle(up, (r() - 0.5) * 1.6), size.set(0.8 + r() * 0.7, 0.1 + r() * r() * 0.3, 1));
          mesh.setMatrixAt(i, m4);
        }
        mesh.frustumCulled = false;
        setting.add(mesh);
      }
      if (l.dots.length) {
        const n = 130, mesh = new T.InstancedMesh(new T.SphereGeometry(0.045, 8, 6), new T.MeshStandardMaterial({ roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.12 }), n);
        const lift = GRASS[world] ? 0.13 : 0.01;
        for (let i = 0; i < n; i++) {
          const s = spot() || [0, -20, 0], k = 0.7 + r() * 0.8;
          mesh.setMatrixAt(i, m4.compose(at.set(s[0], s[1] + lift, s[2]), q.identity(), size.set(k, k * 0.7, k)));
          mesh.setColorAt(i, col(l.dots[i % l.dots.length]));
        }
        dots = mesh;
        setting.add(mesh);
      }
    }

    // ---------- camera ----------
    function aim() {
      const d = dist / zoom, cp = Math.cos(pitch), sp = Math.sin(pitch);
      cam.position.set(eye.x + Math.sin(yaw) * cp * d, ty + eye.y + sp * d, eye.z + Math.cos(yaw) * cp * d);
      cam.lookAt(eye.x, ty + eye.y, eye.z);
      cam.updateMatrixWorld();
      uni.eye.value.copy(cam.position);
    }
    const project = (x, y, z) => {
      v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
      const k = (H / 2 / Math.tan((FOV * Math.PI) / 360)) / Math.max(0.1, -v.z);
      return { x: W / 2 + v.x * k, y: cy - v.y * k, k };
    };
    function resize(w, h, unit, inset, floor) {
      W = w;
      H = h;
      U = unit;
      top = inset.top;
      cy = (inset.top + floor) / 2;
      const half = (floor - inset.top) / 2 / U;
      D = clamp(half * 1.9, 3.4, 7.2);
      S = (W / U) * 0.9;
      pitch = pitchTo = half > 3 ? 0.5 : 0.42;
      dist = H / (2 * Math.tan((FOV * Math.PI) / 360) * U);
      ty = Math.max(0.35, (half - 0.45 - (D / 2) * Math.sin(pitch)) / Math.cos(pitch));
      gl.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2) * sharp);
      gl.setSize(W, H, false);
      cam.aspect = W / H;
      cam.near = Math.max(0.5, dist * 0.25);
      cam.far = dist + 45;
      cam.setViewOffset(W, H, 0, H / 2 - cy, W, H);
      sun.position.set(S * 0.42, 8, 3.6);
      sun.target.position.set(0, 0, 0);
      Object.assign(sun.shadow.camera, { left: -S * 0.85, right: S * 0.85, top: D + 3, bottom: -D - 1, near: 0.5, far: 24 });
      sun.shadow.camera.updateProjectionMatrix();
      aim();
      build();
      // Where the land meets the sky, for the painted sky behind it.
      horizon = 1e9;
      for (let z = -D / 2; z > -D / 2 - 6; z -= 0.4) horizon = Math.min(horizon, project(0, height(0, z), z).y);
      return clamp(horizon, inset.top + 40, floor);
    }

    // ---------- actors ----------
    const cast = new Map();
    const halo = new T.TorusGeometry(0.62, 0.055, 10, 40);
    halo.rotateX(Math.PI / 2);
    const haloSkin = new T.MeshStandardMaterial({ color: col("#ffd23c"), emissive: col("#ffb703"), emissiveIntensity: 0.9 });
    // A pale spot under what he can choose: a dark leaf on dark grass is seen too.
    const disc = new T.CircleGeometry(0.6, 40), discSkin = new T.MeshBasicMaterial({ color: col("#fff8e2"), transparent: true, opacity: 0.42, depthWrite: false });
    disc.rotateX(-Math.PI / 2);
    function pose(it, p) {
      let m = cast.get(it.id);
      if (!m) {
        m = new T.Group();
        m.body = toy(it.w, it.img);
        m.add(m.body);
        m.turn = it.face < 0 ? Math.PI : 0;
        m.whirl = 0;
        actors.add(m);
        cast.set(it.id, m);
      }
      const s = p.size;
      m.seen = true;
      m.position.set(X(it.x), it.y + (p.wet ? -0.24 * s : 0) + p.bob * s, Z(it.z));
      // Turning round is a real turn: the toy swings about to face the other way.
      const want = it.face < 0 ? Math.PI : 0;
      m.turn += (want - m.turn) * Math.min(1, p.dt * 9);
      m.whirl += (it.whirl || 0) * p.dt;
      it.whirl = (it.whirl || 0) * (1 - Math.min(1, p.dt * 1.5));
      if (Math.abs(it.whirl) < 1.2) m.whirl -= Math.atan2(Math.sin(m.whirl), Math.cos(m.whirl)) * Math.min(1, p.dt * 3);
      m.body.rotation.set(0, 0, 0);
      m.rotation.set(0, m.turn + m.whirl + facing * 0.75 + (p.sway || 0), 0);
      m.body.rotation.z = (Math.cos(m.turn) < 0 ? 1 : -1) * p.tilt;
      m.body.scale.set(s * (1 + it.sq * 0.7), s * (1 - it.sq + p.breathe), s * (1 + it.sq * 0.7));
      if (it.glow && !m.halo) {
        m.halo = new T.Mesh(halo, haloSkin);
        m.add(m.halo);
      }
      if (it.pad && !m.disc) m.add((m.disc = new T.Mesh(disc, discSkin)));
      if (m.disc) {
        m.disc.visible = !!it.pad;
        m.disc.scale.setScalar(s);
        m.disc.position.y = 0.05 - it.y;
      }
      if (m.halo) {
        m.halo.visible = !!it.glow;
        m.halo.scale.setScalar(s * (0.95 + 0.07 * Math.sin(uni.t.value * 5)));
        m.halo.position.y = 0.06 - it.y;
      }
      return shape(it.w, it.img).size;
    }

    function draw(o) {
      if (!ok) return;
      uni.t.value = o.time % 1000;
      const dt = o.dt;
      // The view drifts home after he stops turning it.
      still += dt;
      if (still > 3.5 && !look.it) {
        yawTo *= 1 - dt * 0.8;
        pitchTo += ((H > W && D > 5.8 ? 0.5 : 0.42) - pitchTo) * dt * 0.8;
      }
      let ex = 0, ey = 0, ez = 0, zm = 1;
      if (look.it && (look.left -= dt) > 0 && o.items.includes(look.it)) {
        ex = clamp(X(look.it.x) * 0.85, -0.36 * S, 0.36 * S);
        ez = Z(look.it.z) * 0.7;
        ey = look.it.y + look.it.size * 0.45 - ty * 0.75;
        zm = clamp(1.9 / Math.max(0.8, look.it.size), 1.15, 1.75);
      } else look.it = null;
      const ease = Math.min(1, dt * 3.2);
      eye.x += (ex - eye.x) * ease;
      eye.y += (ey - eye.y) * ease;
      eye.z += (ez - eye.z) * ease;
      zoom += (zm - zoom) * ease;
      yaw += (yawTo + o.lean * 0.05 - yaw) * Math.min(1, dt * 6);
      pitch += (pitchTo - pitch) * Math.min(1, dt * 6);
      intro = Math.max(0, intro - dt / 1.15);
      swirl = Math.max(0, swirl - dt / 2.1);
      tour += ((o.tour ? 1 : 0) - tour) * Math.min(1, dt * 1.5);
      const own = [yaw, pitch, zoom], fly = intro * intro * intro;
      if (!calm.matches) {
        yaw += fly * -0.6 + Math.sin(swirl * TAU) * 0.3 * Math.sin(swirl * Math.PI) + Math.sin(o.time * 0.32) * 0.3 * tour;
        pitch += fly * 0.35 + Math.sin(o.time * 0.21) * 0.06 * tour;
        zoom *= 1 - fly * 0.32 + Math.sin(swirl * Math.PI) * 0.08;
      }
      aim();
      const seen = yaw;
      [yaw, pitch, zoom] = own;
      facing = seen;
      const l = land(), dark = Math.max(o.night, l.dark ? 0.45 : 0), wet = o.gloom;
      sun.intensity = (0.86 - 0.58 * dark) * (1 - 0.45 * wet);
      sun.color.setRGB(1, 0.95 - 0.12 * dark, 0.84 + 0.16 * dark);
      hemi.intensity = 0.66 - 0.24 * dark - 0.1 * wet;
      const lamp = clamp(1 - 0.55 * o.night - (l.dark ? 0.12 : 0) - 0.2 * wet, 0.3, 1);
      uni.lamp.value.setRGB(lamp * (1 - o.night * 0.25), lamp * (1 - o.night * 0.1), lamp);
      scene.fog.color.copy(col(l.sky[1])).lerp(col("#2c2766"), o.night * 0.9);
      skins.forEach((s) => (s.emissiveIntensity = 0.24 - 0.1 * o.night));
      const flame = o.items.find((i) => ["fire", "candle", "lamp", "volcano", "sun"].includes(i.w));
      glow.intensity = flame ? (0.5 + 1.6 * dark) * (0.88 + 0.12 * Math.sin(o.time * 17)) : 0;
      if (flame) glow.position.set(X(flame.x), flame.y + flame.size * 0.7, Z(flame.z) + 0.6);
      uni.gust.value = o.gust;
      const f = o.finger, g = f.on && pick(f.x, f.y);
      uni.finger.value.set(g ? X(g.x) : 0, g ? Z(g.z) : 0, g ? 1 : 0, 0);
      const w = o.water;
      if (o.pond > 0.02 && world !== "ocean" && world !== "canyon") {
        if (!pondMesh) {
          const disc = new T.CircleGeometry(0.5, 48);
          disc.rotateX(-Math.PI / 2);
          pondMesh = new T.Group();
          const bank = new T.Mesh(disc, new T.MeshStandardMaterial({ color: col("#f0dda6"), roughness: 1 }));
          bank.scale.set(1.09, 1, 1.12);
          bank.receiveShadow = true;
          const pool = new T.Mesh(disc, water("#1a8fd6", "#5fe0e6", 50, true));
          pool.position.y = 0.012;
          pondMesh.add(bank, pool);
          pondMesh.position.y = 0.012;
          setting.add(pondMesh);
        }
        const wx = (w.x1 - w.x0) * S * 1.3 * o.pond, wz = (w.z1 - w.z0) * D * 1.75 * o.pond;
        pondMesh.position.x = X((w.x0 + w.x1) / 2);
        pondMesh.position.z = Z((w.z0 + w.z1) / 2);
        pondMesh.scale.set(wx, 1, wz);
        uni.pond.value.set(pondMesh.position.x, pondMesh.position.z, wx * 0.55, wz * 0.56);
      } else {
        if (pondMesh) pondMesh.scale.set(0.001, 1, 0.001);
        uni.pond.value.set(0, 0, 0, 0);
      }
      // A river runs right across: no grass or flowers may grow in it.
      if (o.river) uni.pond.value.set(0, 0, 1e4, o.river);
      if (dots) dots.visible = !o.river;
      for (const c of clouds) {
        c.position.x += c.speed * dt * (1 + 4 * wet);
        if (c.position.x > S * 1.3) c.position.x = -S * 1.4;
      }
      if (clouds.mat) clouds.mat.color.setRGB(1 - 0.55 * wet - 0.5 * o.night, 1 - 0.5 * wet - 0.5 * o.night, 1 - 0.38 * wet - 0.25 * o.night), (clouds.mat.emissiveIntensity = (l.dark ? 0.02 : 0.32) * (1 - wet) * (1 - o.night));
      floaters.forEach((m, i) => ((m.rotation.y = Math.sin(o.time * 0.3 + i) * 0.5), (m.position.y += Math.sin(o.time * 0.7 + i * 2) * 0.0015)));
      for (const [id, m] of cast) {
        if (m.seen) m.seen = false;
        else {
          actors.remove(m);
          cast.delete(id);
        }
      }
      gl.setScissorTest(false);
      gl.setViewport(0, 0, W, H);
      gl.clear();
      gl.render(scene, cam);
      o.ctx.drawImage(gl.domElement, 0, 0, W, H);
    }
    // One toy on its own, turning: for the bubble and the fact card.
    let model = null;
    function portrait(ctx, word, x, y, size, turn, tilt = 0) {
      const im = load(word);
      if (!ok || !im.ok || size < 8) return false;
      if (model?.key !== word) {
        if (model) studio.remove(model);
        model = toy(word, im);
        model.key = word;
        model.castShadow = model.receiveShadow = false;
        studio.add(model);
      }
      const n = Math.min(size, W, H), box = shape(word, im).size;
      model.rotation.set(tilt, turn, 0, "XYZ");
      model.position.set(0, 0, 0);
      model.position.sub(new T.Vector3(0, box.h / 2, 0).applyEuler(model.rotation));
      gl.setViewport(0, 0, n, n);
      gl.setScissor(0, 0, n, n);
      gl.setScissorTest(true);
      gl.clear();
      gl.render(studio, lens);
      gl.setScissorTest(false);
      // Whole pixels, one in from the edge: a fraction more would bring in a line of the world behind.
      const c = gl.domElement, px = Math.floor(n * gl.getPixelRatio());
      ctx.drawImage(c, 1, c.height - px + 1, px - 2, px - 2, x - size / 2, y - size / 2, size, size);
      return true;
    }
    function pick(px, py) {
      const f = 1 / Math.tan((FOV * Math.PI) / 360);
      v.set(((px - W / 2) / (H / 2)) / f, -((py - cy) / (H / 2)) / f, -1).applyMatrix4(cam.matrixWorld).sub(cam.position).normalize();
      ray.set(cam.position, v);
      const hit = ray.ray.intersectPlane(flat, new T.Vector3());
      return hit && { x: hit.x / S + 0.5, z: hit.z / D + 0.5 };
    }
    // The spot in the world that shows at this point of the screen, on an upright pane at depth z.
    function at(px, py, z) {
      const f = 1 / Math.tan((FOV * Math.PI) / 360);
      const p = new T.Vector3(((px - W / 2) / (H / 2)) / f, -((py - cy) / (H / 2)) / f, -1).applyMatrix4(cam.matrixWorld).sub(cam.position);
      return p.multiplyScalar((z - cam.position.z) / p.z).add(cam.position);
    }
    // Many small copies of one toy, for food on plates.
    function swarm(word, most) {
      const im = load(word), m = new T.InstancedMesh(shape(word, im), skin(word, im), most);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
      m.put = (x, y, z, size, turn = 0, lie = 0) => {
        if (m.count >= most) return;
        m.setMatrixAt(m.count++, m4.compose(p.set(x, y, z), q.setFromEuler(e.set(lie, turn, 0)), s.setScalar(size)));
        m.instanceMatrix.needsUpdate = true;
      };
      props.add(m);
      return m;
    }
    gl.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      ok = false;
      api.onlost?.();
    });
    const api = {
      T, col, toy, shape, props, at, swarm, draw, pose, portrait, pick, project, resize, water, X, Z,
      get ok() { return ok; }, // False once the graphics chip lets go of the page.
      get S() { return S; },
      get D() { return D; },
      cheer() { swirl = 1; },
      setPlace(name, bare, arrive) { if (arrive) intro = 1; world = name; plain = bare; },
      place(it) {
        const p = project(X(it.x), it.y, Z(it.z));
        return { x: p.x, y: p.y, s: p.k * it.size };
      },
      groundY: (z) => project(0, 0, Z(z)).y,
      unitAt: (it) => project(X(it.x), 0, Z(it.z)).k,
      orbit(dx, dy) {
        still = 0;
        look.it = null;
        yawTo = clamp(yawTo - dx * 0.0052, -0.75, 0.75);
        pitchTo = clamp(pitchTo + dy * 0.003, 0.2, 0.85);
      },
      focus(it, seconds = 6) { Object.assign(look, { it, left: seconds }); },
      // A device that can not keep up first loses sharpness, then shadows.
      ease() {
        if (sharp > 0.7) sharp -= 0.2;
        else if (gl.shadowMap.enabled) {
          gl.shadowMap.enabled = false;
          sun.castShadow = false;
          scene.traverse((o) => o.material && (o.material.needsUpdate = true));
        } else return false;
        gl.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2) * sharp);
        gl.setSize(W, H, false);
        return true;
      },
      clearProps() {
        for (const o of [...props.children]) {
          props.remove(o);
          if (!o.isInstancedMesh) o.traverse((n) => (n.geometry?.dispose(), n.material?.dispose?.()));
        }
      },
      stats: () => ({ triangles: gl.info.render.triangles, calls: gl.info.render.calls, actors: cast.size }),
    };
    return api;
  }
  window.Learn3D = { create, toy, col };
})();
