/* Aury's planet: the start screen is a solid little world he can spin. Each side is one game,
   and the friends he has spelled live on it. The cards below stay plain links. */
(function () {
  "use strict";
  const T = window.THREE, box = document.getElementById("planet"), hub = window.HomeHub;
  if (!T || !box || !window.Learn3D) return;
  const { toy, col } = window.Learn3D;
  const R = 3, TAU = Math.PI * 2;
  // Going round the planet. The three games stand together, so all three show at the start.
  const LANDS = [
    { name: "Spell", href: "spell.html", lon: -34, ground: ["#93e05f", "#43b04e"], big: "castle", toys: [["tree", -10, -6, 0.62], ["volcano", 10, -10, 0.72], ["wand", -8, 13, 0.42], ["sunflower", 8, 15, 0.4]] },
    { name: "Read", href: "read.html", lon: 0, ground: ["#a583ea", "#5a59b8"], big: "dragon", toys: [["mushroom", 10, -7, 0.5], ["tree", -10, -10, 0.62], ["book", 9, 13, 0.46], ["mushroom", -9, 14, 0.34]] },
    { name: "Math", href: "numbers.html", lon: 34, ground: ["#ffcf7a", "#ef9550"], big: "frog", toys: [["cactus", 10, -8, 0.56], ["mountain", -9, -13, 0.8], ["truck", -8, 13, 0.46], ["donut", 8, 15, 0.38]] },
    { name: "Body", href: "body.html", lon: 90, ground: ["#ffb3a8", "#e8717c"], big: "heart", toys: [["hospital", 10, -8, 0.66], ["bone", -9, 12, 0.42], ["apple", 8, 14, 0.36], ["tree", -10, -8, 0.56]] },
    { name: "Rolling Lab", href: "ramps.html", lon: 135, ground: ["#8fe3cf", "#2f9d8f"], big: "car", toys: [["ball", 9, 12, 0.42], ["magnet", -9, 13, 0.4], ["bike", -10, -7, 0.56], ["robot", 10, -8, 0.6]] },
    { name: "Earth", href: "earth.html", lon: 180, ground: ["#eaf6ff", "#a9d3f2"], big: "whale", toys: [["penguin", 9, 12, 0.42], ["palm", -10, -7, 0.62], ["tree", 10, -8, 0.6], ["turtle", -8, 14, 0.38]] },
    { name: "Planets", href: "solar.html", lon: 225, ground: ["#b9bfe6", "#6b70ad"], big: "rocket", toys: [["star", 9, 12, 0.42], ["moon", -9, -8, 0.6], ["alien", -8, 14, 0.42], ["planet", 10, -8, 0.62]] },
  ];
  let gl;
  try {
    gl = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch (_) {
    return; // The cards alone still open everything.
  }
  gl.outputEncoding = T.sRGBEncoding;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.domElement.setAttribute("aria-hidden", "true");
  box.prepend(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 40), ball = new T.Group();
  scene.add(ball);
  const sun = new T.DirectionalLight(0xfff1d6, 0.95), rim = new T.DirectionalLight(0x7a8cff, 0.5);
  sun.position.set(-3.2, R + 5.5, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 0.03;
  sun.target.position.set(0, R, 0);
  Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 2.4, bottom: -3, near: 1, far: 16 });
  rim.position.set(4, 1, -4);
  scene.add(sun, sun.target, rim, new T.HemisphereLight(0xdfe9ff, 0x5a4a9a, 0.62));

  // ---------- the ball ----------
  // lon goes round like a wheel, lat comes forward: whatever is on top stands upright and faces him.
  const RAD = Math.PI / 180;
  const spot = (lon, lat, r = R) => new T.Vector3(Math.sin(lon * RAD) * Math.cos(lat * RAD), Math.cos(lon * RAD) * Math.cos(lat * RAD), Math.sin(lat * RAD)).multiplyScalar(r);
  const wave = (v) => Math.sin(v.x * 7.1 + v.z * 5.3) * 0.5 + Math.sin(v.y * 8.3 - v.z * 6.1) * 0.35 + Math.sin(v.z * 13.7 + v.x * 9.3) * 0.22;
  {
    const g = new T.SphereGeometry(1, 300, 200), p = g.attributes.position, tint = new Float32Array(p.count * 3), v = new T.Vector3(), c = new T.Color();
    const inks = LANDS.map((l) => l.ground.map(col)), sea = [col("#1583d6"), col("#5cdcf0")], sand = col("#ffe9b0");
    const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const lon = Math.atan2(v.x, v.y) / RAD, lat = Math.asin(v.z) / RAD;
      let best = 0, d = 1e9;
      LANDS.forEach((l, k) => {
        const turn = Math.abs(((lon - l.lon + 540) % 360) - 180) * Math.cos(lat * RAD), far = Math.hypot(turn, lat * 0.62) / 16.5;
        if (far < d) (d = far), (best = k);
      });
      d += wave(v) * 0.09;
      c.copy(sea[0]).lerp(sea[1], step(1.55, 1.05, d)).lerp(sand, step(1.06, 1.02, d));
      c.lerp(sea[0].clone().copy(inks[best][0]).lerp(inks[best][1], step(-0.7, 0.9, wave(v))), step(0.97, 0.93, d));
      tint.set([c.r, c.g, c.b], i * 3);
      v.multiplyScalar(R * (0.985 + 0.018 * step(1.08, 0.9, d)));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.setAttribute("color", new T.BufferAttribute(tint, 3));
    g.computeVertexNormals();
    const earth = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
    earth.receiveShadow = true;
    ball.add(earth);
    scene.add(new T.Mesh(new T.SphereGeometry(R * 1.12, 64, 48), new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.BackSide, 
      vertexShader: "varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "varying vec3 n; void main(){ float a = smoothstep(0., .5, -n.z); gl_FragColor = vec4(.45, .72, 1., a * a * .7); }",
    })));
  }

  // ---------- everything that stands on it ----------
  const standing = [], up = new T.Vector3(0, 1, 0);
  function stand(word, lon, lat, size, extra = {}) {
    const im = new Image();
    im.onload = () => {
      const g = new T.Group(), m = toy(word, im), at = spot(lon, lat, R * 1.002);
      m.scale.setScalar(size);
      g.add(m);
      g.position.copy(at);
      g.quaternion.setFromUnitVectors(up, at.clone().normalize());
      Object.assign(m.userData, { word, size, hop: 0, spin: 0, base: 0, ...extra });
      ball.add(g);
      standing.push(m);
      wake();
    };
    im.src = `learn-art/${word}.webp`;
  }
  const saved = () => {
    try {
      const kept = JSON.parse(localStorage.getItem("aury-world"))?.words;
      return [...new Set(Array.isArray(kept) ? kept : [])].filter((w) => /^[a-z]+$/.test(w)).slice(-9);
    } catch (_) {
      return [];
    }
  };
  const mine = saved();
  let friends = mine;
  if (!friends.length) friends = ["cat", "dinosaur", "penguin", "dog", "elephant", "rabbit"];
  LANDS.forEach((l, i) => {
    stand(l.big, l.lon, 1, 1.15, { land: i });
    l.toys.forEach(([w, lon, lat, size]) => stand(w, l.lon + lon, lat, size, { land: i }));
  });
  friends.forEach((w, i) => stand(w, [-34, 0, 34][i % 3] + [2, -15, 14][Math.floor(i / 3)], [21, 5, 4][Math.floor(i / 3)], 0.5, { friend: true }));
  // Clouds drift round.
  const sky = new T.Group();
  ball.add(sky);
  {
    const puff = new T.SphereGeometry(1, 14, 10), white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 });
    for (let i = 0; i < 14; i++) {
      const g = new T.Group();
      for (const [x, r] of [[-0.2, 0.14], [0, 0.2], [0.21, 0.15]]) {
        const m = new T.Mesh(puff, white);
        m.position.x = x;
        m.scale.set(r, r * 0.75, r * 0.7);
        m.castShadow = true;
        g.add(m);
      }
      const at = spot((i * 360) / 14 + 9, [-22, -34, 34][i % 3], R + [1.35, 1.0, 0.55][i % 3]);
      g.position.copy(at);
      g.quaternion.setFromUnitVectors(up, at.clone().normalize());
      sky.add(g);
    }
  }
  const signs = LANDS.map((l) => {
    const a = document.createElement("a");
    a.className = "sign";
    a.href = l.href;
    a.tabIndex = -1; // The cards below are the same links for keyboards and screen readers.
    a.setAttribute("aria-hidden", "true");
    a.textContent = l.name;
    box.append(a);
    return a;
  });

  // ---------- turning ----------
  let visible = true;
  let yaw = 0, tilt = 0.2, spin = 0, drag = null, frame = 0, last = 0, time = 0, W = 1, H = 1, going = null, near = 0, idle = 0;
  function resize() {
    W = box.clientWidth;
    H = box.clientHeight;
    if (!W || !H) return;
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    gl.setSize(W, H, false);
    cam.aspect = W / H;
    cam.fov = 30;
    near = Math.max(1.72, (2.72 * H) / W) / Math.tan(15 * RAD) + 1.2;
    cam.updateProjectionMatrix();
    draw(performance.now());
  }
  function wake() {
    if (!frame && !hub.playing && !document.hidden && visible) frame = requestAnimationFrame(draw);
  }
  const v = new T.Vector3(), v2 = new T.Vector3();
  function draw(now) {
    frame = 0;
    if (hub.playing || !W) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016), still = hub.motionPaused;
    last = now;
    if (!still) time += dt;
    idle += dt;
    if (!drag && !going) {
      yaw += spin * dt;
      spin *= 1 - Math.min(1, dt * 1.8);
      tilt += (0.2 - tilt) * Math.min(1, dt * 1.5);
      // Left alone, it rolls home to the three games and rocks there.
      if (idle > 5) yaw += (Math.round(yaw / TAU) * TAU + (still ? 0 : Math.sin(time * 0.45) * 0.07) - yaw) * Math.min(1, dt * 0.9);
    }
    let z = near;
    if (going) {
      going.t += dt / 0.55;
      const k = Math.min(1, going.t) ** 2, want = going.yaw;
      yaw += (want - yaw) * Math.min(1, dt * 9);
      z = near * (1 - 0.62 * k);
      box.style.opacity = 1 - Math.max(0, k - 0.6) * 1.5;
      if (going.t >= 1 && !going.gone) {
        going.gone = true;
        location.href = going.href;
      }
    }
    const eye = R + 0.45 - 0.35 * (near / z - 1) * 0.2;
    cam.position.set(0, eye + z * 0.12, z);
    cam.lookAt(0, eye - 0.55, 0);
    ball.rotation.set(tilt, 0, -yaw, "XYZ");
    sky.rotation.z = -time * 0.02;
    let busy = false;
    for (const m of standing) {
      const u = m.userData;
      u.hop = Math.max(0, u.hop - dt * 1.7);
      u.spin *= 1 - Math.min(1, dt * 2.4);
      m.rotation.y += u.spin * dt;
      if (Math.abs(u.spin) < 0.6) m.rotation.y += (u.base + Math.round((m.rotation.y - u.base) / TAU) * TAU - m.rotation.y) * Math.min(1, dt * 5);
      const walk = u.friend && !still ? Math.abs(Math.sin(time * 3 + u.size * 9 + u.base * 5)) * 0.035 : 0;
      m.position.y = Math.sin(u.hop * Math.PI) * 0.3 + walk;
      if (u.hop > 0 || Math.abs(u.spin) > 0.05) busy = true;
    }
    gl.render(scene, cam);
    scene.updateMatrixWorld();
    LANDS.forEach((l, i) => {
      v.copy(spot(l.lon, 1, R + 1.42)).applyMatrix4(ball.matrixWorld);
      v2.copy(v);
      v.project(cam);
      const s = signs[i], on = Math.max(0, Math.min(1, (v2.y - 1.35) * 1.4));
      s.style.transform = `translate(-50%, -50%) translate(${Math.max(s.offsetWidth / 2 + 8, Math.min(W - s.offsetWidth / 2 - 8, ((v.x + 1) / 2) * W))}px, ${((1 - v.y) / 2) * H}px) scale(${0.7 + on * 0.3})`;
      s.style.opacity = on;
      s.style.pointerEvents = on > 0.6 ? "" : "none";
    });
    if (!still || drag || going || busy || Math.abs(spin) > 0.02) wake();
  }
  function go(i) {
    const l = LANDS[i], want = -l.lon * RAD;
    if (going) return;
    if (hub.motionPaused) return void (location.href = l.href);
    going = { t: 0, href: l.href, yaw: want + Math.round((yaw - want) / TAU) * TAU };
    wake();
  }
  signs.forEach((s, i) => s.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(i);
  }));
  const ray = new T.Raycaster(), c = gl.domElement;
  c.addEventListener("pointerdown", (e) => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
    spin = 0;
    c.setPointerCapture?.(e.pointerId);
    wake();
  });
  c.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = (near * 2 * Math.tan(15 * RAD)) / H / R;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.far += Math.abs(dx) + Math.abs(dy);
    yaw += dx * k;
    tilt = Math.max(-0.5, Math.min(0.85, tilt + dy * k * 0.6));
    spin = spin * 0.6 + dx * k * 60 * 0.4;
    wake();
  });
  c.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    const tap = drag.far < 9;
    drag = null;
    idle = 0;
    if (!tap) return wake();
    spin = 0;
    const r = c.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / W) * 2 - 1, 1 - ((e.clientY - r.top) / H) * 2), cam);
    const m = ray.intersectObjects(ball.children, true)[0]?.object;
    if (!m?.userData.word) return wake();
    // Friends jump for him. A landmark opens its game.
    m.userData.hop = 1;
    m.userData.spin = hub.motionPaused ? 0 : 11; // A small hop is enough when he wants it calm.
    if (LANDS.some((l) => l.big === m.userData.word) && !m.userData.friend) go(m.userData.land);
    wake();
  });
  c.addEventListener("pointercancel", () => ((drag = null), wake()));
  // A busy device hands over "gone" and "back" in one go: the newest counts, or the planet stands still for good.
  new IntersectionObserver((seen) => ((visible = seen.at(-1).isIntersecting), wake())).observe(box);
  c.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    document.body.classList.remove("has-planet");
    hub.planet = false;
  });
  c.addEventListener("webglcontextrestored", () => (document.body.classList.add("has-planet"), (hub.planet = true), wake()));
  window.addEventListener("homestatechange", wake);
  document.addEventListener("visibilitychange", () => ((last = performance.now()), wake()));
  window.addEventListener("pageshow", (e) => {
    // Coming back with the browser's Back button. New friends need a new planet.
    if (e.persisted && String(saved()) !== String(mine)) return void location.reload();
    going = null;
    box.style.opacity = "";
    wake();
  });
  hub.planet = true;
  document.body.classList.add("has-planet");
  new ResizeObserver(resize).observe(box);
  resize();
  window.HomePlanet = { signs, go, get yaw() { return yaw; }, get toys() { return standing.length; } };
})();
