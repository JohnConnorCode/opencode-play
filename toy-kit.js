/* The box of parts for the big toys (toy-*.js): rounded metal, wheels, and a rig with two shapes, one that drives and one that stands.
   Like the friends of the lessons they can be drawn without a browser (scripts/preview-pup.cjs). */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./lesson-scene.js"), { T, col, mix, clamp, soft } = S;

  // ---------- parts ----------
  const made = (pos, nor, tri) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    g.setIndex(tri);
    return g;
  };
  // A box with round edges: whole width, height and depth.
  function box(w, h, d, r = 0.06, k = 3) {
    r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    const flat = [w / 2 - r, h / 2 - r, d / 2 - r], n = 2 * k + 2, pos = [], nor = [], tri = [], side = (q) => (q > k ? 1 : -1), turn = (q) => Math.tan(((q > k ? (q - k - 1) / k : q / k - 1) * Math.PI) / 4);
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
      const u = (a + 1) % 3, v = (a + 2) % 3, o = pos.length / 3;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const dir = [0, 0, 0], p = [0, 0, 0];
        [dir[a], dir[u], dir[v]] = [s, turn(i), turn(j)];
        [p[a], p[u], p[v]] = [s * flat[a], side(i) * flat[u], side(j) * flat[v]];
        const l = Math.hypot(...dir);
        for (let q = 0; q < 3; q++) { pos.push(p[q] + (dir[q] / l) * r); nor.push(dir[q] / l); }
      }
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const p = o + j * n + i, q = p + n; s > 0 ? tri.push(p, p + 1, q + 1, p, q + 1, q) : tri.push(p, q + 1, p + 1, p, q, q + 1); }
    }
    return made(pos, nor, tri);
  }
  // Pushed into another form: f says where each point goes, and the light follows.
  function bend(g, f) {
    const P = g.attributes.position, N = g.attributes.normal, n = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), e = 0.002;
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)], at = f(...p), go = (v) => { const q = f(p[0] + v.x * e, p[1] + v.y * e, p[2] + v.z * e); return v.set(q[0] - at[0], q[1] - at[1], q[2] - at[2]); };
      n.set(N.getX(i), N.getY(i), N.getZ(i));
      a.set(Math.abs(n.x) > 0.7 ? 0 : 1, Math.abs(n.x) > 0.7 ? 1 : 0, 0).cross(n).normalize();
      b.copy(n).cross(a);
      n.copy(go(a)).cross(go(b)).normalize();
      P.setXYZ(i, ...at);
      N.setXYZ(i, n.x, n.y, n.z);
    }
    return g;
  }
  // Turned on a lathe around the x axis, like a wheel: [radius, x] from one side to the other.
  function turned(points, n = 40) {
    const g = new T.LatheGeometry(points.map(([r, x]) => new T.Vector2(Math.max(0, r), x)), n);
    g.rotateZ(-Math.PI / 2);
    return g;
  }
  // A short round bar with soft ends, along y.
  function bar(r, h, soften = 0.02, n = 24, top = r) {
    const e = Math.min(soften, r * 0.6, h * 0.4), p = [[0, -h / 2], [r - e, -h / 2], [r - e * 0.3, -h / 2 + e * 0.3], [r, -h / 2 + e], [top, h / 2 - e], [top - e * 0.3, h / 2 - e * 0.3], [top - e, h / 2], [0, h / 2]];
    return new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(Math.max(0, x), y)), n);
  }
  // A flat sign cut out of a sheet: points around it, or a T.Shape.
  function sheet(points, deep = 0.03, round = 0.01) {
    const s = points instanceof T.Shape ? points : new T.Shape(points.map((p) => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: deep, bevelEnabled: round > 0, bevelThickness: round, bevelSize: round, bevelSegments: 2, curveSegments: 10 });
    g.translate(0, 0, -deep / 2);
    return g;
  }
  const paint = (color, rough = 0.32, metal = 0.08, glow = 0) => {
    const m = new T.MeshStandardMaterial({ color: col(color), roughness: rough, metalness: metal });
    if (glow) { m.emissive = col(color); m.emissiveIntensity = glow; }
    return m;
  };
  const light = (color) => new T.MeshBasicMaterial({ color: col(color), toneMapped: false });
  // Puts a part in its place; turn it with [x, y, z].
  function part(to, geometry, material, at = [0, 0, 0], turn = [0, 0, 0], size) {
    const m = new T.Mesh(geometry, material);
    m.position.set(...at);
    m.rotation.set(...turn);
    if (size) m.scale.set(...(Array.isArray(size) ? size : [size, size, size]));
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  }
  // All still parts of one group that share a paint become one: a toy of a hundred parts is drawn in thirty strokes.
  function fuse(group) {
    for (const g of [group, ...group.children.filter((c) => !c.isMesh)]) if (g !== group) fuse(g);
    const by = new Map();
    for (const m of group.children) if (m.isMesh && !m.userData.moves) by.set(m.material, [...(by.get(m.material) || []), m]);
    for (const [material, list] of by) {
      if (list.length < 2) continue;
      const pos = [], nor = [], tri = [], tint = [], v = new T.Vector3(), n3 = new T.Matrix3();
      for (const m of list) {
        m.updateMatrix();
        n3.getNormalMatrix(m.matrix);
        const { position: P, normal: N, color: C } = m.geometry.attributes, I = m.geometry.index, o = pos.length / 3;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(m.matrix);
          pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize();
          nor.push(v.x, v.y, v.z);
          if (C) tint.push(C.getX(i), C.getY(i), C.getZ(i));
        }
        if (I) for (let i = 0; i < I.count; i++) tri.push(o + I.getX(i));
        else for (let i = 0; i < P.count; i++) tri.push(o + i);
        group.remove(m);
        m.geometry.dispose();
      }
      const g = made(pos, nor, tri);
      if (tint.length) g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
      part(group, g, material);
    }
    return group;
  }
  // A monster wheel around the x axis, its outer side towards +x: a fat tire with blocks, a deep rim, bolts.
  function wheel(r, w, { tire, rim, ring, dark }, blocks = 14) {
    const g = new T.Group(), h = w / 2;
    part(g, turned([[r * 0.56, -h], [r * 0.8, -h], [r * 0.93, -h * 0.82], [r * 0.965, -h * 0.5], [r * 0.965, h * 0.5], [r * 0.93, h * 0.82], [r * 0.8, h], [r * 0.56, h]], 44), tire);
    for (let i = 0; i < blocks; i++) for (const s of [1, -1]) {
      const a = ((i + (s > 0 ? 0 : 0.5)) / blocks) * Math.PI * 2, b = box(w * 0.5, r * 0.14, ((r * Math.PI * 2) / blocks) * 0.52, 0.02, 1);
      part(g, b, tire, [s * h * 0.52, Math.cos(a) * r * 0.965, Math.sin(a) * r * 0.965], [a, 0, 0]);
    }
    for (const s of [1, -1]) {
      part(g, turned([[r * 0.6, s * h * 0.96], [r * 0.6, s * h * 1.03], [r * 0.53, s * h * 1.05], [r * 0.48, s * h * 0.7], [0, s * h * 0.55]].slice()[s > 0 ? "slice" : "reverse"](), 36), rim);
      part(g, turned([[r * 0.66, s * h * 0.98], [r * 0.645, s * h * 1.035], [r * 0.6, s * h * 1.035], [r * 0.6, s * h * 0.98]][s > 0 ? "slice" : "reverse"](), 40), ring);
      part(g, turned([[r * 0.2, s * h * 0.5], [r * 0.2, s * h * 1.0], [r * 0.15, s * h * 1.1], [0, s * h * 1.12]][s > 0 ? "slice" : "reverse"](), 24), ring);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        part(g, box(h * 0.3, r * 0.13, r * 0.3, 0.02, 1), rim, [s * h * 0.68, Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34], [a + Math.PI / 2, 0, 0]);
        part(g, turned([[r * 0.045, s * h * 0.6], [r * 0.045, s * h * 0.92], [0, s * h * 0.95]][s > 0 ? "slice" : "reverse"](), 8), dark, [0, Math.cos(a + 0.52) * r * 0.34, Math.sin(a + 0.52) * r * 0.34]);
      }
    }
    return fuse(g);
  }
  // Friendly eyes: they blink, look about, and go out.
  function eyes(to, material, { x, y, z, r, tall = 1.15, gap = 0, ink = "#22303c" }) {
    const list = [1, -1].map((s) => {
      const e = new T.Group(), open = new T.Group();
      e.position.set(x * s, y, z);
      e.add(open);
      part(open, new T.SphereGeometry(r, 26, 18), material, [0, 0, 0], [0, 0, 0], [1, tall, 0.22]).castShadow = false;
      const pupil = new T.Group();
      pupil.position.z = r * 0.16;
      open.add(pupil);
      part(pupil, new T.SphereGeometry(r * 0.52, 20, 14), light(ink), [-gap * s, 0, 0], [0, 0, 0], [1, tall, 0.2]).castShadow = false;
      part(pupil, new T.SphereGeometry(r * 0.17, 10, 8), light("#ffffff"), [r * 0.2 - gap * s, r * 0.28, r * 0.09], [0, 0, 0], [1, 1, 0.4]).castShadow = false;
      const shut = part(e, new T.TorusGeometry(r * 0.82, r * 0.13, 8, 20, Math.PI), material, [0, r * 0.15, r * 0.05], [0, 0, Math.PI]);
      shut.castShadow = false;
      to.add(e);
      return { e, open, shut, pupil };
    });
    let blink = 2;
    return { list, step(dt, wide = 1, look = [0, 0]) {
      blink -= dt;
      if (blink < -0.13) blink = 2.2 + Math.random() * 3;
      const w = clamp(wide, 0, 1) * (blink < 0 ? 0.08 : 1);
      for (const { open, shut, pupil } of list) {
        open.visible = w > 0.2;
        open.scale.y = Math.max(0.2, w);
        shut.visible = !open.visible && wide > -0.5;
        pupil.position.x = look[0] * r * 0.4;
        pupil.position.y = look[1] * r * 0.4;
      }
    } };
  }

  // ---------- two shapes ----------
  // joints: { name: { in: the joint it hangs on, car: [x, y, z, turn x, y, z, size], bot: the same, when: [from, to] of the change, via: a swing out on the way } }
  const over = (t) => { const s = 1.4, u = t - 1; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + u * u * ((s + 1) * u + s); }; // Arrives with a small click past the end.
  function rig(joints) {
    const g = new T.Group(), node = {}, fill = (p) => [0, 1, 2, 3, 4, 5].map((i) => p[i] || 0).concat(p[6] ?? 1);
    for (const [name, j] of Object.entries(joints)) {
      node[name] = new T.Group();
      (j.in ? node[j.in] : g).add(node[name]);
      j.a = fill(j.car);
      j.b = fill(j.bot || j.car);
      j.w = j.when || [0, 1];
    }
    const extra = {};
    return {
      group: g, node, joints,
      // On top of its place: [x, y, z, turn x, y, z], until the next step.
      add(name, ...v) { const e = (extra[name] ||= [0, 0, 0, 0, 0, 0]); v.forEach((x, i) => (e[i] += x || 0)); },
      set(m) {
        for (const name in joints) {
          const { a, b, w, via } = joints[name], t = clamp((m - w[0]) / (w[1] - w[0]), 0, 1), k = over(t), k2 = clamp(k, 0, 1), arc = 4 * t * (1 - t), e = extra[name], v = a.map((x, i) => mix(x, b[i], i > 5 ? k2 : k) + (via?.[i] || 0) * arc + (e?.[i] || 0)), n = node[name];
          n.position.set(v[0], v[1], v[2]);
          n.rotation.set(v[3], v[4], v[5]);
          n.scale.setScalar(Math.max(0.001, v[6]));
          n.visible = v[6] > 0.02;
          if (e) e.fill(0);
        }
      },
      // When each joint clicks into place, for the sound.
      clicks: [...new Set(Object.values(joints).filter((j) => j.bot).map((j) => Math.round((j.w || j.when || [0, 1])[1] * 50) / 50))].sort((a, b) => a - b),
    };
  }
  // Numbers that follow a goal like something on springs.
  function springs(first, stiff = 130, damp = 16) {
    const now = [...first], speed = now.map(() => 0);
    return { now, to(goal, dt) { for (let s = 0, n = Math.max(1, Math.ceil(dt / 0.012)); s < n; s++) { const h = dt / n; now.forEach((v, i) => { speed[i] += ((goal[i] - v) * stiff - speed[i] * damp) * h; now[i] += speed[i] * h; }); } return now; }, snap(goal) { goal.forEach((v, i) => ((now[i] = v), (speed[i] = 0))); } };
  }

  // ---------- a robot on two legs ----------
  // l: the left one; the right one is its mirror.
  const both = (name, j) => { const flip = (p) => p && [-p[0], p[1], p[2], p[3] || 0, -(p[4] || 0), -(p[5] || 0), p[6] ?? 1]; return { ["l" + name]: { ...j, in: j.in?.replace("*", "l") }, ["r" + name]: { ...j, in: j.in?.replace("*", "r"), car: flip(j.car), bot: flip(j.bot), via: j.via && flip(j.via).slice(0, 6) } }; };
  // As a robot: how he holds himself. all: up, forward, lean, turn, tilt; how far bent knees let him down comes by itself. body: bend, twist, tilt. head: nod, turn, tilt. arms: up, out, elbow, twist. legs: up, out, knee.
  const STAND = { all: [0, 0, 0, 0, 0], body: [0, 0, 0], head: [0, 0, 0], l: [0.06, 0.06, 0], r: [0.06, 0.06, 0], ll: [0, 0, 0], rl: [0, 0, 0] };
  const POSES = {
    stand: {},
    wave: { body: [0, 0.1, 0.05], head: [0, -0.15, -0.12], r: [-0.3, 2.35, -0.35] },
    hero: { body: [-0.12, 0, 0], head: [-0.14, 0, 0], l: [-0.25, 0.75, -1.75], r: [-0.25, 0.75, -1.75], ll: [0, 0.14, 0], rl: [0, 0.14, 0] }, // Fists on his hips, chest out.
    up: { all: [0, 0, -0.04, 0, 0], body: [-0.1, 0, 0], head: [-0.2, 0, 0], l: [-0.2, 2.65, -0.15], r: [-0.2, 2.65, -0.15], ll: [0, 0.16, 0], rl: [0, 0.16, 0] },
    crouch: { body: [0.35, 0, 0], head: [-0.2, 0, 0], l: [0.7, 0.2, -0.4], r: [0.7, 0.2, -0.4], ll: [-0.75, 0.1, 1.25], rl: [-0.75, 0.1, 1.25] },
    punch: { body: [0.06, 0.5, 0], head: [0, -0.45, 0], l: [0.35, 0.3, -1.6], r: [-1.55, 0.06, 0.12], ll: [0.25, 0.08, 0.1], rl: [-0.35, 0.08, 0.5] },
    shoot: { all: [0, 0, 0.03, 0, 0], body: [0.04, 0, 0], head: [0.04, 0, 0], l: [-1.52, 0.03, -0.04], r: [-1.52, 0.03, -0.04], ll: [0.18, 0.14, 0.1], rl: [-0.2, 0.14, 0.25] },
    lift: { body: [-0.12, 0, 0], head: [-0.35, 0, 0], l: [-2.75, 0.12, -0.3], r: [-2.75, 0.12, -0.3], ll: [0, 0.18, 0], rl: [0, 0.18, 0] },
    // Through a wall (run-drive.js): the flying kick, and both fists first.
    kick: { body: [-0.25, 0, 0], head: [0.15, 0, 0], l: [0.6, 0.6, -0.7], r: [-0.7, 0.7, -0.5], ll: [0.3, 0.1, 0.9], rl: [-1.5, 0.05, 0.1] },
    fists: { body: [0.25, 0, 0], head: [-0.25, 0, 0], l: [-1.6, -0.05, 0], r: [-1.6, -0.05, 0], ll: [0.35, 0.1, 0.3], rl: [-0.45, 0.1, 0.8] },
  };
  const flat = (p) => { const q = { ...STAND, ...p }; return [...q.all, ...q.body, ...q.head, ...q.l, ...q.r, ...q.ll, ...q.rl]; };

  // What he can do standing: [seconds, f(part of it, seconds) → pose, more, up, over].
  const STANDS = {
    wave: [2.2, (f, t) => ["wave", { r: [0, Math.sin(t * 11) * 0.28, 0] }]],
    dance: [3.6, (f, t) => { const b = Math.sin(t * 7), c = Math.sin(t * 14); return ["stand", { all: [0, 0, 0, b * 0.35, b * 0.05], body: [0, -b * 0.4, b * 0.14], head: [c * 0.08, b * 0.3, -b * 0.16], l: [-0.7 + b * 1.1, 0.5, -1.2], r: [-0.7 - b * 1.1, 0.5, -1.2], ll: [-0.25 - 0.22 * Math.max(0, b), 0.1, 0.5 + 0.45 * Math.max(0, b)], rl: [-0.25 - 0.22 * Math.max(0, -b), 0.1, 0.5 + 0.45 * Math.max(0, -b)] }]; }],
    punch: [1.5, (f) => [f < 0.25 ? "crouch" : f < 0.75 ? "punch" : "hero"]],
    jump: [1.3, (f) => [f < 0.24 ? "crouch" : f < 0.72 ? "up" : f < 0.84 ? "crouch" : "hero", null, f > 0.24 && f < 0.76 ? Math.sin((Math.PI * (f - 0.24)) / 0.52) * 1.15 : 0]],
    flip: [1.5, (f) => [f < 0.22 ? "crouch" : f < 0.72 ? "up" : f < 0.84 ? "crouch" : "hero", null, f > 0.22 && f < 0.76 ? Math.sin((Math.PI * (f - 0.22)) / 0.54) * 1.7 : 0, -soft(0.24, 0.72, f) * Math.PI * 2]],
    hero: [1.8, () => ["hero"]],
    lift: [1.8, () => ["lift"]],
  };
  // And on wheels: they move all of him.
  const WHEELS = {
    jump: [1.05, (f) => ({ y: Math.sin(Math.PI * f) * 1.15, nose: -Math.cos(Math.PI * f) * 0.42 * Math.sin(Math.PI * Math.min(1, f * 1.4)) ** 0.5 })],
    wheelie: [1.9, (f) => { const u = soft(0, 0.2, f) * (1 - soft(0.78, 1, f)); return { nose: -0.78 * u + Math.sin(f * 40) * 0.02 * u, back: -0.78, y: 0 }; }],
    spin: [1.3, (f) => ({ turn: soft(0, 1, f) * Math.PI * 4, lean: Math.sin(Math.PI * f) * 0.12, y: Math.sin(Math.PI * f) * 0.1 })],
    flip: [1.35, (f) => { const u = soft(0.08, 0.92, f); return { y: Math.sin(Math.PI * clamp((f - 0.05) / 0.9, 0, 1)) * 2.0, nose: -u * Math.PI * 2 }; }],
    honk: [0.7, (f) => ({ squash: Math.sin(f * Math.PI * 4) * 0.05 * (1 - f) })],
  };
  // How far the change is. While somebody pulls the lever (pull: 0 to 1) it goes as far as his finger, forwards and back; else it runs to the end by itself.
  function shift(me, dt, long) {
    const held = typeof me.pull === "number";
    if (held && Math.abs(me.pull - me.m) > 1e-6) { me.want = me.pull > 0.5 ? 1 : 0; me.trick = null; me.pose = "stand"; }
    const to = held ? me.pull : me.want, by = held ? dt * 2.6 : dt / (me.fast || long); // fast: seconds for this one change.
    me.m = Math.abs(to - me.m) <= by + 1e-6 ? to : me.m + Math.sign(to - me.m) * by;
    if (me.m === to && !held) me.fast = 0;
  }
  // r: his rig, with the joints all, body, head and on each side Leg, Shin, Foot, Arm, Fore, Hand. o: { name, main: his paint, tall: how high he is in each
  // shape, tricks: what he does in the other shape, legs: [thigh, shin], long: seconds for the change, rest: how he stands when it is not upright, poses: his own, stands: more he can do standing (null: not this one), proud: what he does when he has changed, four: his arms are front legs, and he walks on all of them, mid: the height he turns about, wheels, noise, go: his sounds when he shoots and when he sets off, when: { trick: the second in which it hits something }, before, after: what only he moves }
  function robot(r, o) {
    const n = r.node;
    const his = (p) => flat({ ...o.rest, ...p }), HOW = { ...POSES, ...o.poses }, hold = springs(his({})), me = { group: r.group, node: n, name: o.name, bot: 0, want: 0, m: 0, t: 0, clock: 0, roll: 0, speed: 0, steer: 0, air: 0, pose: "stand", look: [0, 0], joy: 0, trick: null, onclick: null, onland: null, tall: o.tall, main: o.main, wheels: !!o.wheels, noise: o.noise || "fire", go: o.go || "engine", proud: o.proud || "hero", when: o.when || {} }, DRIVE = o.tricks, UP = Object.fromEntries(Object.entries({ ...STANDS, ...o.stands }).filter(([, v]) => v)), LONG = o.long || 2.1, [THIGH, SHIN] = o.legs || [0.38, 0.74];
    let bounce = 0, bounceV = 0, clicked = 0;
    // On his back wheels he turns about their axle.
    const axle = new T.Vector3();
    if (o.wheels) { r.set(0); r.group.updateMatrixWorld(true); n.lBack.getWorldPosition(axle); }
    // Changes shape; true when he starts.
    me.change = (to = me.want ? 0 : 1, seconds = 0) => { if (to === me.want) return false; me.want = to; me.fast = seconds; clicked = 0; me.trick = null; me.pose = "stand"; me.held = false; return true; };
    // One pose, held until it is let go (strike()).
    me.strike = (pose) => { me.held = !!pose; me.pose = pose || "stand"; me.trick = null; };
    me.snap = (to) => { me.fast = 0; me.held = false; me.want = me.bot = me.m = to; hold.snap(his(HOW[me.pose])); me.trick = null; bounce = bounceV = 0; me.step(0); };
    me.do = (name) => { me.trick = { name, t: 0, hit: 0 }; };
    me.thump = (v = 1) => (bounceV -= v * 2.2);
    me.tricks = { car: Object.keys(DRIVE), bot: Object.keys(UP) };
    me.step = (dt, calm) => {
      me.clock += dt;
      me.joy = Math.max(0, me.joy - dt);
      const was = me.m, k = calm ? 0.35 : 1, quick = me.fast;
      shift(me, dt, calm ? 1 : LONG);
      const m = me.m, changing = m > 0 && m < 1, bot = soft(0.62, 1, m), car = 1 - soft(0, 0.3, m);
      if (changing && me.onclick) for (const c of r.clicks) if ((was < c) !== (m < c)) me.onclick(c, clicked++);
      if (was !== me.want && m === me.want) { me.thump(1); me.onland?.(m); if (m && !quick) me.do(me.proud); }
      // Up he goes while everything folds, and down with a thud.
      const leap = changing ? Math.sin(Math.PI * clamp((m - 0.06) / 0.88, 0, 1)) * 0.75 * k : 0;
      let trick = null, more = null, up = 0, over = 0;
      if (me.trick) {
        const { name } = me.trick, set = m === 1 ? UP : m === 0 ? DRIVE : null, [long, f] = set?.[name] || [0];
        me.trick.t += dt;
        if (!long || me.trick.t >= long) { if (long && ["jump", "flip"].includes(name)) me.thump(1.3); me.trick = null; }
        else if (m === 1) [me.pose, more, up = 0, over = 0] = f(me.trick.t / long, me.trick.t);
        else trick = f(me.trick.t / long);
      }
      if (!me.trick && m === 1 && me.pose !== "stand" && !me.held) me.pose = "stand";
      // The springs of the truck.
      bounceV += (-bounce * 190 - bounceV * 9) * dt;
      bounce = clamp(bounce + bounceV * dt, -0.2, 0.16);
      const goal = his(HOW[me.pose] || {}), plus = more && flat({ ...Object.fromEntries(Object.keys(STAND).map((q) => [q, STAND[q].map(() => 0)])), ...more });
      if (plus) goal.forEach((_, i) => (goal[i] += plus[i]));
      const h = [...hold.to(goal, dt)], idle = Math.sin(me.clock * 2.1) * bot, rumble = car * Math.sin(me.clock * 38) * 0.004 * k, H = (i) => h[i] * bot;
      // He walks, the faster the longer his steps: one leg swings forward with a bent knee, the arms go the other way.
      const stride = m === 1 && !me.trick && !me.held ? soft(0.2, 3, Math.abs(me.speed)) : 0; // Not while he flies through a wall.
      if (stride) { me.walk = (me.walk || 0) + me.speed * dt * 1.4; const a = Math.sin(me.walk), c = Math.cos(me.walk); (o.four ? [[4, 0.035 * a], [11, 0.5 * a], [13, 0.75 * Math.max(0, -c)], [14, -0.5 * a], [16, 0.75 * Math.max(0, c)], [17, -0.5 * a], [19, 0.75 * Math.max(0, c)], [20, 0.5 * a], [22, 0.75 * Math.max(0, -c)]] : [[2, 0.13], [3, 0.1 * a], [6, -0.16 * a], [11, 0.75 * a], [13, -0.95], [14, -0.75 * a], [16, -0.95], [17, -0.16 - 0.62 * a], [19, 0.22 + 0.85 * Math.max(0, c)], [20, -0.16 + 0.62 * a], [22, 0.22 + 0.85 * Math.max(0, -c)]]).forEach(([i, x]) => (h[i] += x * stride)); }
      const back = trick?.back !== undefined, nose = trick?.nose || 0, long = (a) => (THIGH * Math.cos(h[a]) + SHIN * Math.cos(h[a] + h[a + 2])) * Math.cos(h[a + 1]), knees = Math.max(long(17), long(20)) - (THIGH + SHIN);
      r.add("all", 0, leap + me.air + up + (trick?.y || 0) + H(0) + (knees - 0.05) * bot + 0.03 * car + (back ? axle.y * (1 - Math.cos(nose)) + axle.z * Math.sin(nose) : 0), H(1) + (back ? axle.z * (1 - Math.cos(nose)) - axle.y * Math.sin(nose) : 0), nose + H(2) + over, (trick?.turn || 0) + H(3) + me.steer * car * 0.35, H(4) + (trick?.lean || 0));
      if (over) { const c = 1.5; r.add("all", 0, c - Math.cos(over) * c, -Math.sin(over) * c); } // Turns about his middle, not about his feet.
      if (trick && !back && nose && Math.abs(nose) > 0.6) { const c = o.mid || 0.9; r.add("all", 0, c - Math.cos(nose) * c, -Math.sin(nose) * c); }
      r.add("body", 0, bounce * car + rumble + idle * 0.012 * k + bounce * bot * 0.4, 0, H(5) + bounceV * 0.012 * car, H(6), H(7) + me.steer * car * -0.12);
      r.add("head", 0, idle * 0.008, 0, H(8), H(9) + me.look[0] * 0.5 * bot, H(10) + (me.joy ? Math.sin(me.clock * 9) * 0.08 * bot * k : 0));
      for (const [q, s, a] of [["l", 1, 11], ["r", -1, 14]]) { r.add(q + "Arm", 0, 0, 0, H(a), 0, s * H(a + 1)); r.add(q + "Fore", 0, 0, 0, H(a + 2) + (o.four ? 0 : Math.min(0, -0.02 + idle * 0.02)), 0, 0); if (o.four) r.add(q + "Hand", 0, 0, 0, -H(a) - H(a + 2), 0, -s * H(a + 1)); }
      for (const [q, s, a] of [["l", 1, 17], ["r", -1, 20]]) { r.add(q + "Leg", 0, 0, 0, H(a), 0, s * H(a + 1)); r.add(q + "Shin", 0, 0, 0, H(a + 2)); r.add(q + "Foot", 0, 0, 0, -H(a) - H(a + 2), 0, -s * H(a + 1)); }
      const now = { dt, m, bot, car, k, trick, bounce };
      o.before?.(me, now);
      r.set(m);
      if (trick?.squash) n.all.scale.set(1 + trick.squash, 1 - trick.squash, 1 + trick.squash);
      o.after?.(me, now);
    };
    me.step(0);
    return me;
  }
  S.kit = { box, bend, turned, bar, sheet, paint, light, part, fuse, wheel, eyes, rig, springs, over, soft, both, shift, robot, WHEELS };
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
