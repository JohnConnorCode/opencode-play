/* The play field of the toys (garage.js): towers of soft blocks that fall and build themselves again, ramps, cars to squash, big balls,
   and ten stars at a time. No page and no sound here, so tests/garage.cjs can play a whole round without a browser. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./run-drive.js"), { T, col, mix, clamp, soft } = S, { box, bar, paint, part, fuse } = S.kit, R = S.road, Q = Math.PI / 2;
  const SIZE = 24, SIDE = 1.02, LONG = 4.5, WIDE = 2.2, HIGH = 1.15; // The field from its middle to the tires; one block; half a ramp across.
  const turned = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)], near = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
  // Blocks: how many in each layer, from the ground up.
  const TOWERS = [{ x: 0, z: -14.5, a: 0, plan: [5, 4, 3, 2, 1] }, { x: -13.5, z: -8, a: 0.6, plan: [4, 3, 2, 1] }, { x: 13.5, z: -8, a: -0.6, plan: [3, 3, 3] }];
  // He goes up in the direction (sin a, cos a): a = π is away from us.
  const RAMPS = [{ x: 0, z: 8, a: Math.PI }, { x: -13, z: 5.5, a: Math.PI * 0.94 }, { x: 13, z: 0.5, a: 0.12 }];
  const CARS = [...[0, 1, 2, 3, 4].map((i) => [((i * 7) % 3 - 1) * 0.12, 1.7 - i * 1.3, i % 2 ? Q : -Q]), [12.6, 9.4, Q], [12.9, 11.6, -Q], [-7.5, -12.5, 0.4], [6.8, -11.4, 2.2]];
  const BALLS = [[-6, 9, 1], [6.5, 5, 3], [-7, -2, 0]];

  function yard(name, toy, on = {}, rnd = Math.random) {
    const P = R.PLACES[name], g = new T.Group(), fix = R.seeded(name.length * 131 + 7), paints = {}, m = (c, rough) => (paints[c + rough] ||= paint(c === "rock" ? P.far : c === "far" ? P.sand : c, rough, 0)), tell = (what, ...a) => on[what]?.(...a), dummy = new T.Object3D(), tone = new T.Color(), v = new T.Vector3();
    // ---------- the field, hills around it, the sky ----------
    const pos = [], tri = [], tint = [], low = col(P.sand), high = col(P.far), floor = low.clone().lerp(col("#ffffff"), 0.2), line = col(P.kerb[1]), rings = [0, 3, 3.02, 3.4, 3.42, 9, 15, 20, SIZE + 2, 30, 36, 44, 54, 66, 80], N = 60;
    const land = (r, a) => (r < SIZE + 1 ? 0 : soft(SIZE + 1, 58, r) * P.hill * 2.1 * (0.6 + 0.4 * Math.sin(a * 5 + r * 0.09) * Math.cos(a * 3 - r * 0.05)));
    rings.forEach((r, j) => { for (let i = 0; i <= N; i++) {
      const a = ((i % N) / N) * Math.PI * 2, y = land(r, a), white = r > 3.01 && r < 3.41, c = white ? line : r < SIZE ? floor : low.clone().lerp(high, clamp(y / (P.hill * 1.6), 0, 1) ** 1.5);
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r); tint.push(c.r, c.g, c.b);
      if (i < N && j < rings.length - 1) { const o = j * (N + 1) + i; tri.push(o, o + N + 1, o + N + 2, o, o + N + 2, o + 1); }
    } });
    const soil = new T.BufferGeometry();
    soil.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); soil.setAttribute("color", new T.Float32BufferAttribute(tint, 3)); soil.setIndex(tri); soil.computeVertexNormals();
    part(g, soil, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })).castShadow = false;
    // Like a play rug: a road all around, with a line in its middle, and a way from there to the big jump.
    const rug = new T.Group(), flat = (geometry, paint, y, z = 0) => (part(rug, geometry, paint, [0, y, z], [-Q, 0, 0]).castShadow = false), tar = m(P.road, 0.92), white = m("#fff6e2", 0.8);
    flat(new T.RingGeometry(18, 22, 72, 1), tar, 0.014);
    flat(new T.PlaneGeometry(4.4, 11), tar, 0.012, 13.3);
    for (const [r1, r2] of [[17.72, 18], [22, 22.28]]) flat(new T.RingGeometry(r1, r2, 72, 1), white, 0.016);
    for (let i = 0; i < 34; i++) flat(new T.RingGeometry(19.88, 20.12, 3, 1, (i / 34) * Math.PI * 2, 0.095), white, 0.022);
    for (let i = 0; i < 5; i++) flat(new T.PlaneGeometry(0.24, 0.95), white, 0.022, 9.6 + i * 1.75);
    g.add(fuse(rug));
    const { sky, clouds } = R.heaven(P, fix);
    g.add(sky);
    P.things.forEach((kind, q) => {
      const made = new T.Group(), one = new T.Group(), spots = [];
      R.THINGS[kind](made, m);
      one.add(R.bake(made)); // Leaves hang in groups of their own: baked, all of it comes along.
      for (let i = 0; i < (kind === "mesa" ? 7 : 26); i++) { const a = fix() * Math.PI * 2, r = kind === "mesa" ? 48 + fix() * 14 : SIZE + 4 + fix() * 22, k = kind === "mesa" ? 1.3 + fix() * 1.1 : 0.9 + fix() * 0.9; if (Math.cos(a) * r < 34 || Math.abs(Math.sin(a) * r) > 12) spots.push([Math.sin(a) * r, land(r, a) - 0.05, Math.cos(a) * r, fix() * 6.28, k]); }
      R.crowd(g, one, spots, kind !== "mesa");
    });
    // A ring of old tires, red and white: soft to bump into.
    const tire = new T.Group(), many = 74;
    part(tire, new T.TorusGeometry(0.62, 0.34, 8, 18), paint("#ffffff", 0.75), [0, 0.3, 0], [Q, 0, 0]).userData.tint = true;
    R.crowd(g, tire, Array.from({ length: many }, (_, i) => { const a = (i / many) * Math.PI * 2; return [Math.sin(a) * (SIZE + 0.7), 0, Math.cos(a) * (SIZE + 0.7), 0, 1]; }), true, (i) => col(P.kerb[Math.floor(i / 2) % 2]));
    for (const r of RAMPS) { const h = R.rampOf(HIGH, m); h.position.set(r.x, 0, r.z); h.rotation.y = r.a - Math.PI; g.add(h); }

    // ---------- how high the ground is ----------
    const flying = () => !toy.wheels && toy.m < 0.5;
    const ramp = (x, z) => { let y = 0; for (const r of RAMPS) { const [w, u] = turned(x - r.x, z - r.z, -r.a); if (u >= 0 && u <= LONG && Math.abs(w) < WIDE) y = Math.max(y, HIGH * soft(0, 1, (u / LONG) * 0.5) * 2); } return y; };
    const over = (x, z) => (flying() ? 0 : cars.reduce((y, c) => Math.max(y, soft(1.75, 0.6, Math.hypot(x - c.x, z - c.z)) * (0.95 - 0.55 * c.flat)), 0));

    // ---------- cars that spring up again ----------
    const cars = CARS.map(([x, z, a]) => ({ x, z, a, flat: 0, v: 0, wait: 0 })), parts = R.crowd(g, R.carOf(), cars.map((c) => [c.x, 0, c.z, c.a, 1]), true, (i) => col(R.CARS[(i * 3 + 1) % 5]));
    function squash(dt) {
      let some = false;
      cars.forEach((c, i) => {
        const on = !flying() && Math.hypot(me.x - c.x, me.z - c.z) < 1.5 && me.y < 1.15;
        if (on) { if (c.flat < 0.5 && !c.wait) tell("squash", c.x, c.z); c.wait = 2.6; }
        c.wait = Math.max(0, c.wait - dt);
        const to = c.wait ? 1 : 0, was = c.flat;
        c.v += ((to - c.flat) * (to ? 260 : 120) - c.v * (to ? 24 : 9)) * dt;
        c.flat = clamp(c.flat + c.v * dt, -0.25, 1.05);
        if (Math.abs(c.flat - was) < 1e-5) return;
        some = true;
        dummy.position.set(c.x, 0, c.z); dummy.rotation.set(0, c.a, 0); dummy.scale.set(1 + 0.16 * c.flat, 1 - 0.62 * c.flat, 1 + 0.1 * c.flat); dummy.updateMatrix();
        for (const q of parts) q.many.setMatrixAt(i, dummy.matrix.clone().multiply(q.base));
      });
      if (some) for (const q of parts) q.many.instanceMatrix.needsUpdate = true;
    }

    // ---------- towers ----------
    const stones = [];
    const towers = TOWERS.map((t, k) => ({ ...t, hit: 0, list: t.plan.flatMap((n, j) => Array.from({ length: n }, (_, i) => { const [dx, dz] = turned((i - (n - 1) / 2) * (SIDE + 0.03), 0, t.a), s = { id: 0, k, j, i: i - (n - 1) / 2, home: new T.Vector3(t.x + dx, SIDE / 2 + j * SIDE, t.z + dz), a: t.a, p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(0, t.a, 0), w: new T.Vector3(), loose: false, fall: 0, back: 0 }; s.p.copy(s.home); s.id = stones.push(s) - 1; return s; })) }));
    const bricks = new T.InstancedMesh(box(SIDE, SIDE, SIDE, 0.12, 2), paint("#ffffff", 0.55, 0), stones.length);
    bricks.castShadow = bricks.receiveShadow = true;
    bricks.frustumCulled = false;
    g.add(bricks);
    const show = (s) => { dummy.position.copy(s.p); dummy.rotation.copy(s.r); dummy.scale.setScalar(1); dummy.updateMatrix(); bricks.setMatrixAt(s.id, dummy.matrix); };
    stones.forEach((s) => { show(s); bricks.setColorAt(s.id, tone.copy(col(R.COLORS[(s.j + s.k * 2) % 5]))); });
    function push(s, x, y, z) {
      const t = towers[s.k];
      if (!s.loose) { if (!t.hit) tell("crash", t.x, t.z); s.loose = true; s.back = s.fall = 0; for (const o of t.list) if (!o.loose && !o.fall && o.j === s.j + 1 && Math.abs(o.i - s.i) < 0.7) o.fall = 0.06 + rnd() * 0.05; }
      t.hit = me.clock + 0.001;
      s.v.set(x, Math.max(s.v.y, y), z);
      s.w.set((rnd() - 0.5) * 9, (rnd() - 0.5) * 6, (rnd() - 0.5) * 9);
    }
    // Everything soft within reach flies away from a point: where he runs into it, punches, or breathes fire.
    function hit(x, z, reach, force, low = 0, tall = 2.9, dir = null) {
      for (const s of stones) {
        const dx = s.p.x - x, dz = s.p.z - z, d = Math.hypot(dx, dz);
        if (d > reach + SIDE * 0.55 || s.p.y + SIDE / 2 < low || s.p.y - SIDE / 2 > tall || (dir && (dx * dir[0] + dz * dir[1]) / (d + 0.01) < 0.86)) continue;
        const k = force * (0.75 + rnd() * 0.5), n = Math.max(0.3, d);
        push(s, (dx / n) * k + (dir ? dir[0] * k * 0.5 : 0), 2 + force * 0.32 + rnd() * 2.5, (dz / n) * k + (dir ? dir[1] * k * 0.5 : 0));
      }
      for (const b of balls) {
        const dx = b.p.x - x, dz = b.p.z - z, d = Math.hypot(dx, dz);
        if (d > reach + 1 || b.p.y - 1 > tall || (dir && (dx * dir[0] + dz * dir[1]) / (d + 0.01) < 0.8)) continue;
        const k = Math.max(force * 1.25, 3), n = Math.max(0.2, d);
        if (b.v.length() < k * 0.6) { b.v.set((dx / n) * k, 2.4 + force * 0.25, (dz / n) * k); tell("ball", force); }
      }
    }
    function tumble(dt) {
      let some = false;
      for (const t of towers) if (t.hit && me.clock - t.hit > 5.5 && Math.hypot(me.x - t.x, me.z - t.z) > 6.5) { t.hit = 0; t.list.forEach((s, n) => { if (s.loose) { s.loose = false; s.back = 0.001 - n * 0.09; s.from = s.p.clone(); s.r0 = s.r.clone(); } }); tell("build"); }
      for (const s of stones) {
        if (s.fall && (s.fall -= dt) <= 0) { s.fall = 0; push(s, (rnd() - 0.5) * 2.4, 0.4, (rnd() - 0.5) * 2.4); }
        if (s.back) {
          some = true;
          s.back += dt / 0.55;
          const f = soft(0, 1, clamp(s.back, 0, 1));
          s.p.lerpVectors(s.from, s.home, f);
          s.p.y += Math.sin(Math.PI * f) * (1.2 + s.j * 0.5);
          s.r.set(mix(near(s.r0.x), 0, f), mix(s.r0.y, s.a, f), mix(near(s.r0.z), 0, f));
          if (s.back >= 1) { s.back = 0; s.p.copy(s.home); s.r.set(0, s.a, 0); s.v.set(0, 0, 0); }
          show(s);
        } else if (s.loose) {
          const down = s.p.y <= SIDE / 2 + 0.01, still = down && s.v.lengthSq() < 0.02;
          if (still && s.calm) continue;
          some = true;
          s.v.y -= 20 * dt;
          s.p.addScaledVector(s.v, dt);
          if (s.p.y < SIDE / 2) { s.p.y = SIDE / 2; s.v.y *= s.v.y < -2 ? -0.32 : 0; }
          const far = Math.hypot(s.p.x, s.p.z);
          if (far > SIZE - 0.7) { const nx = s.p.x / far, nz = s.p.z / far, out = s.v.x * nx + s.v.z * nz; s.p.x = nx * (SIZE - 0.7); s.p.z = nz * (SIZE - 0.7); if (out > 0) { s.v.x -= 1.5 * out * nx; s.v.z -= 1.5 * out * nz; } }
          if (down) { const f = Math.exp(-3.2 * dt); s.v.x *= f; s.v.z *= f; s.w.multiplyScalar(Math.exp(-7 * dt)); const k = 1 - Math.exp(-9 * dt); s.r.x = mix(s.r.x, Math.round(s.r.x / Q) * Q, k); s.r.z = mix(s.r.z, Math.round(s.r.z / Q) * Q, k); }
          s.r.set(s.r.x + s.w.x * dt, s.r.y + s.w.y * dt, s.r.z + s.w.z * dt);
          s.calm = still && Math.abs(s.r.x - Math.round(s.r.x / Q) * Q) < 0.01 && Math.abs(s.r.z - Math.round(s.r.z / Q) * Q) < 0.01;
          show(s);
        }
      }
      if (some) bricks.instanceMatrix.needsUpdate = true;
    }

    // ---------- balls ----------
    const balls = BALLS.map(([x, z, c]) => { const h = new T.Group(), b = R.good("ball", R.COLORS[c]); b.scale.setScalar(1 / 0.36); h.add(b); h.position.set(x, 1, z); g.add(h); return { h, p: h.position, v: new T.Vector3(), turn: new T.Quaternion() }; });
    function roll(dt) {
      for (const b of balls) {
        if (b.v.lengthSq() < 0.0004 && b.p.y <= 1.001) continue;
        b.v.y -= 16 * dt;
        b.p.addScaledVector(b.v, dt);
        if (b.p.y < 1) { b.p.y = 1; b.v.y *= b.v.y < -1.2 ? -0.62 : 0; }
        const f = Math.exp(-0.55 * dt), far = Math.hypot(b.p.x, b.p.z), top = SIZE - 1.1;
        b.v.x *= f; b.v.z *= f;
        if (Math.hypot(b.v.x, b.v.z) < 0.06 && b.p.y <= 1.001) b.v.set(0, 0, 0);
        if (far > top) { const nx = b.p.x / far, nz = b.p.z / far, out = b.v.x * nx + b.v.z * nz; b.p.x = nx * top; b.p.z = nz * top; if (out > 0) { b.v.x -= 1.8 * out * nx; b.v.z -= 1.8 * out * nz; if (out > 2) tell("ball", out); } }
        for (const o of balls) if (o !== b) { v.subVectors(b.p, o.p); const d = v.length(); if (d < 2 && d > 0.01) { v.divideScalar(d); b.p.addScaledVector(v, 2 - d); const k = b.v.dot(v) - o.v.dot(v); if (k < 0) { b.v.addScaledVector(v, -k); o.v.addScaledVector(v, k); } } }
        const fast = Math.hypot(b.v.x, b.v.z);
        if (fast > 2) for (const s of stones) if (!s.back && Math.hypot(s.p.x - b.p.x, s.p.z - b.p.z) < 1.5 && Math.abs(s.p.y - b.p.y) < 1.4 && !(s.loose && s.v.lengthSq() > 4)) { push(s, b.v.x * 0.7 + (rnd() - 0.5), 1.5 + rnd() * 2, b.v.z * 0.7 + (rnd() - 0.5)); b.v.multiplyScalar(0.86); }
        if (fast > 0.02) b.h.quaternion.premultiply(b.turn.setFromAxisAngle(v.set(b.v.z / fast, 0, -b.v.x / fast), fast * dt));
      }
    }

    // ---------- ten stars at a time ----------
    const gold = R.good("star", "#ffc21f"), shine = gold.children[0], stars = [], lamp = new T.InstancedMesh(shine.geometry, shine.material, 10);
    shine.material.emissive = col("#ff9d00"); shine.material.emissiveIntensity = 0.3;
    lamp.castShadow = true; lamp.frustumCulled = false;
    g.add(lamp);
    // Two hang over the cars, where only a jump gets him; the others lie all over the field, in places he can drive to.
    function strew() {
      stars.length = 0;
      stars.push({ x: 0, y: 3.1, z: 1.4 }, { x: 0, y: 3.0, z: -3.2 });
      for (let n = 0; stars.length < 10 && n < 4000; n++) {
        const a = rnd() * Math.PI * 2, r = 4 + Math.sqrt(rnd()) * (SIZE - 8), x = Math.sin(a) * r, z = Math.cos(a) * r, gap = n < 2500 ? 6 : 4;
        if (stars.some((s) => Math.hypot(s.x - x, s.z - z) < gap) || TOWERS.some((t) => Math.hypot(t.x - x, t.z - z) < 4.6) || RAMPS.some((q) => Math.hypot(q.x - x, q.z - z) < 5.6) || cars.some((c) => Math.hypot(c.x - x, c.z - z) < 2.4) || Math.hypot(x - me.x, z - me.z) < 4) continue;
        stars.push({ x, y: 1.35, z });
      }
      stars.forEach((s) => Object.assign(s, { t: 0, gone: 0 }));
    }
    let pause = 0;
    function shineOn(dt) {
      if (pause && (pause -= dt) <= 0) { pause = 0; strew(); tell("fresh"); }
      stars.forEach((s, i) => {
        s.t += dt;
        if (!s.gone && s.t > 0.5 && Math.hypot(me.x - s.x, me.z - s.z) < 1.95 && Math.abs(me.y + 1.1 - s.y) < 2.1) { s.gone = 0.001; const left = stars.filter((q) => !q.gone).length; tell("star", s, left); if (!left) { pause = 2.2; tell("ten"); } }
        if (s.gone) s.gone += dt / 0.35;
        const k = s.gone ? Math.max(0.001, 1 + s.gone * 1.2 - s.gone * s.gone * 2.3) : soft(0, 0.45, s.t - i * 0.05);
        dummy.position.set(s.x, s.y + Math.sin(me.clock * 2 + i) * 0.12 + (s.gone || 0) * 0.8, s.z);
        dummy.rotation.set(0, me.clock * 1.6 + i, 0);
        dummy.scale.setScalar(Math.max(0.001, s.gone > 1 ? 0.001 : k * 1.65));
        dummy.updateMatrix();
        lamp.setMatrixAt(i, dummy.matrix);
      });
      lamp.instanceMatrix.needsUpdate = true;
    }

    // ---------- the toy ----------
    const sit = new T.Group(), dust = S.bits(150), cloud = S.smoke(90), tan = S.pale(P), me = { x: 0, z: 17, y: 0, vy: 0, a: Math.PI, v: 0, clock: 0, still: 0, air: 0, goal: null, hand: null, vx: 0, vz: 0, shake: 0, sit, dust, group: g, stars, cars, towers, stones, balls, sky, place: P, ramp };
    sit.add(toy.group);
    g.add(sit, dust.mesh, cloud.mesh);
    const spray = (n, x, z, make, of = dust) => of.throw(n, (b, i) => { b.p.set(x, me.y + 0.3, z); b.floor = 0; return make(b, i); });
    const puff = (n, x = me.x, z = me.z) => spray(n, x, z, (b, i) => { const a = (i / n) * Math.PI * 2; b.p.x += Math.cos(a) * 0.9; b.p.z += Math.sin(a) * 1.1; b.v.set(Math.cos(a) * 3, 1.2 + rnd() * 1.6, Math.sin(a) * 3); b.long = 0.55 + rnd() * 0.4; b.size = 1.6 + rnd() * 1.4; b.heavy = 3; return tan; }, cloud);
    // A shovel of earth flies up out of the ground.
    const earth = (x, z) => spray(34, x, z, (b, i) => { b.p.x += (rnd() - 0.5) * 0.9; b.p.y -= 0.2; b.p.z += (rnd() - 0.5) * 0.9; b.v.set((rnd() - 0.5) * 3.2, 3 + rnd() * 4.4, (rnd() - 0.5) * 3.2); b.long = 0.8 + rnd() * 0.5; b.size = 0.5 + rnd() * 1.1; b.heavy = 10; return ["#a8713d", "#c98f52", "#8f5c30"][i % 3]; });
    const party = (n = 70) => spray(globalThis.Cheer?.some(n) ?? n, me.x, me.z, (b, i) => { b.p.x += (rnd() - 0.5) * 5; b.p.y += 3 + rnd() * 2.5; b.p.z += (rnd() - 0.5) * 3; b.v.set((rnd() - 0.5) * 5, 2 + rnd() * 4, (rnd() - 0.5) * 5); b.long = 1.6 + rnd() * 1.2; b.size = 0.8 + rnd() * 0.7; b.heavy = 4.5; return R.COLORS[i % 5]; });
    let pitch = 0, tilt = 0, up = 0, leap = 0, did = "";
    function drive(dt) {
      // Pulled (next/engine/pull.js): that way at once, the nose coming round after it.
      const hand = me.hand, robot = toy.m > 0.5, fast = robot ? 6.6 : 13, [dx, dz] = hand ? [hand.x * 8, hand.z * 8] : me.goal ? [me.goal.x - me.x, me.goal.z - me.z] : [0, 0], far = Math.hypot(dx, dz), there = !hand && (!me.goal || far < 0.7), turn = there ? 0 : near(Math.atan2(dx, dz) - me.a), changing = toy.m > 0 && toy.m < 1;
      if (hand) return pulled(dt, hand, dx, dz, turn, robot, changing);
      const want = there || changing ? 0 : Math.min(fast, far * 2.4 + 0.8) * Math.max(0.22, Math.cos(turn));
      if (!me.air) me.v += clamp(want - me.v, -(there ? 30 : 24) * dt, (robot ? 16 : 18) * dt);
      const rate = me.air ? 0.8 : robot ? 5.5 : 3.6;
      if (!there && !changing) me.a += clamp(turn * 6, -rate, rate) * dt;
      // Nobody steers: he turns round to look at whoever plays with him.
      me.still = there && Math.abs(me.v) < 0.3 && !me.air ? me.still + dt : 0;
      if (me.still > 1.1 && !me.held) me.a += clamp(near(-0.35 - me.a) * 3, -2.6, 2.6) * dt * soft(1.1, 1.6, me.still);
      roll_on(dt, me.x + Math.sin(me.a) * me.v * dt, me.z + Math.cos(me.a) * me.v * dt, dx, dz, there, turn, robot);
    }
    function pulled(dt, hand, dx, dz, turn, robot, changing) {
      const top = SIZE - 1.5, r = Math.hypot(me.x, me.z), speed = changing ? 0 : (robot ? 6 : 9) * hand.go * hand.go;
      let hx = hand.x, hz = hand.z;
      // At the edge of the field it glides along it.
      if (r > top - 0.2 && hx * me.x + hz * me.z > 0) { let tx = -me.z / r, tz = me.x / r; const s = hx * tx + hz * tz; if (s * (me.edge || 1) < -0.5 || !me.edge) me.edge = Math.sign(s) || 1; hx = tx * me.edge; hz = tz * me.edge; }
      if (!me.air) { const k = 1 - Math.exp(-dt * 9); me.vx += (hx * speed - me.vx) * k; me.vz += (hz * speed - me.vz) * k; }
      me.a += clamp(near(Math.atan2(hx, hz) - me.a) * 14, -12, 12) * dt;
      me.v = me.vx * Math.sin(me.a) + me.vz * Math.cos(me.a);
      me.still = 0;
      roll_on(dt, me.x + me.vx * dt, me.z + me.vz * dt, dx, dz, false, turn, robot);
    }
    // The rest of the way: the edge, ramps, jumps, and what he runs into.
    function roll_on(dt, x, z, dx, dz, there, turn, robot) {
      const r = Math.hypot(x, z), top = SIZE - 1.5;
      if (r > top) { x *= top / r; z *= top / r; if (me.v > 7) { tell("bump"); me.v *= 0.3; toy.thump(0.8); } else me.v *= 0.9; }
      let y = ramp(x, z);
      // The high end of a ramp is a wall: he bumps into it, and then goes round it on the shorter side.
      const wall = (px, pz) => !flying() && ramp(px, pz) - me.y > 0.55;
      if (wall(x, z)) {
        const go = there ? 0 : clamp(me.v, 2.5, 3.5), to = me.goal || me.hand ? Math.atan2(dx, dz) : me.a, way = (s) => { for (let k = 1; k < 12; k++) if ([go * dt, 0.15, 0.6].every((q) => !wall(me.x + Math.sin(to + s * k * 0.27) * q, me.z + Math.cos(to + s * k * 0.27) * q))) return k; return 6; };
        if (me.v > 4) { tell("bump"); toy.thump(1); }
        me.round ||= way(1) <= way(-1) ? 1 : -1;
        me.rounding = 0.7;
        const a = to + me.round * way(me.round) * 0.27;
        me.v = go;
        me.a += clamp(near(a - me.a), -7 * dt, 7 * dt);
        x = me.x + Math.sin(a) * me.v * dt; z = me.z + Math.cos(a) * me.v * dt;
        if (wall(x, z)) { x = me.x; z = me.z; }
        me.vx = (x - me.x) / dt; me.vz = (z - me.z) / dt;
        y = ramp(x, z);
      } else if (me.round && (me.rounding -= dt) <= 0) me.round = 0;
      if (x !== me.x || z !== me.z) { if (me.hand && r > top) { me.vx = (x - me.x) / dt; me.vz = (z - me.z) / dt; } }
      const rise = (y - ramp(me.x, me.z)) / Math.max(dt, 0.001);
      me.x = x; me.z = z;
      if (flying()) { me.y = mix(me.y, y, 1 - Math.exp(-8 * dt)); me.air = 0; me.vy = 0; } else if (me.air) {
        me.air += dt;
        me.vy -= 12 * dt;
        me.y += me.vy * dt;
        if (toy.trick && leap) toy.trick.t += dt * leap;
        if (me.y <= y + over(x, z) * 0.6) { const drop = me.vy; me.y = Math.max(y, 0); me.air = 0; me.vy = 0; leap = 0; if (drop < -3) { toy.thump(1.6); puff(22); me.shake = 0.35; hit(me.x, me.z, 1.6, 4, 0, 1); tell("land"); } }
      } else if (y < me.y - 0.12 && me.v > 4) {
        // Over the edge: the faster, the further. One turn in the air fits in exactly.
        me.vy = clamp(up, 1, 6);
        me.air = 0.001;
        const long = (me.vy + Math.sqrt(me.vy * me.vy + 24 * me.y)) / 12;
        if (long > 0.75) { toy.do("flip"); leap = Math.max(0, (toy.m > 0.5 ? 1.5 : 1.35) / long - 1); }
        tell("jump");
      } else { up = rise > 0.2 ? Math.max(mix(up, rise * 1.25, 0.3), me.v * (robot ? 0.85 : 0.36)) : up * Math.exp(-8 * dt); me.y = y; }
      // What he runs into.
      const speed = Math.abs(me.v);
      if (speed > 0.8 || me.air) { const low = me.y + (flying() ? 0.6 : 0), n = me.v < 0 ? -1 : 1; hit(me.x + Math.sin(me.a) * 0.55 * n, me.z + Math.cos(me.a) * 0.55 * n, 1.25, Math.min(9, 1.5 + speed * 0.62), low, me.y + (robot ? 2.9 : 2.2)); }
      // His own strength: a punch, a bite, or fire.
      const t = toy.trick, dir = [Math.sin(me.a), Math.cos(me.a)];
      if (!t) did = "";
      else if (["punch", "bite", "dig"].includes(t.name) && t.t > (toy.when[t.name] || 0.45) && did !== t.name) {
        did = t.name;
        hit(me.x + dir[0] * 1.6, me.z + dir[1] * 1.6, 2, 9, 0, 4);
        if (t.name === "dig") { earth(me.x + dir[0] * 1.9, me.z + dir[1] * 1.9); tell("dig"); }
      }
      else if (t.name === "fire" && t.t > (toy.m > 0.5 ? 0.8 : 0.4) && t.t < (toy.m > 0.5 ? 2 : 1.4)) hit(me.x, me.z, 7, 8, 0, 4.5, dir);
      const lift = me.air ? 0 : over(me.x, me.z), slope = me.air ? clamp(me.vy * 0.05, -0.3, 0.3) : Math.atan(clamp(rise / Math.max(2, speed), -0.5, 0.5));
      pitch = mix(pitch, flying() ? -speed * 0.012 : slope, 1 - Math.exp(-9 * dt));
      tilt = mix(tilt, clamp(-turn * speed * 0.02, -0.14, 0.14), 1 - Math.exp(-6 * dt));
      me.top = mix(me.top || 0, lift, 1 - Math.exp(-14 * dt));
      sit.position.set(me.x, me.y + 0.03 + me.top, me.z);
      sit.rotation.y = me.a;
      toy.group.rotation.set(-pitch, 0, robot ? 0 : tilt);
      toy.speed = me.v;
      toy.steer = clamp(turn, -0.6, 0.6) * (there ? 0 : 1);
      toy.look = me.still > 1 ? [Math.sin(me.clock * 0.7) * 0.4, 0.25] : [toy.steer, 0];
      if (speed > 8 && !me.air && toy.wheels && rnd() < dt * 26) cloud.throw(1, (b) => { const [bx, bz] = turned((rnd() < 0.5 ? 0.8 : -0.8), -1.2, me.a); b.p.set(me.x + bx, me.y + 0.15, me.z + bz); b.v.set((rnd() - 0.5) * 1.5, 0.8 + rnd(), (rnd() - 0.5) * 1.5); b.long = 0.5; b.size = 0.6 + rnd() * 0.6; b.heavy = 1; b.floor = 0; return tan; });
    }

    const cam = { pos: null, look: null }, goal = { pos: new T.Vector3(), look: new T.Vector3() };
    Object.assign(me, {
      puff, party, hit, strew, SIZE,
      swap(other) { sit.remove(toy.group); toy = other; toy.m > 0.5 || (me.top = 0); sit.add(toy.group); },
      // Where he should go: a point on the ground.
      to(x, z) { const r = Math.hypot(x, z), top = SIZE - 1.6, k = r > top ? top / r : 1; me.goal = { x: x * k, z: z * k }; me.hand = null; },
      // This way (x, z, one long) and how much, 0 … 1; 0 lets go.
      pull(x, z, go) {
        if (!(go > 0.01)) return void (me.hand = null);
        if (!me.hand) { me.vx = Math.sin(me.a) * me.v; me.vz = Math.cos(me.a) * me.v; me.edge = 0; }
        me.hand = { x, z, go }; me.goal = null;
      },
      stop() { me.goal = null; me.hand = null; },
      step(dt, calm) {
        me.clock += dt;
        for (let n = Math.max(1, Math.ceil(dt / 0.02)), i = 0; i < n; i++) { drive(dt / n); squash(dt / n); tumble(dt / n); roll(dt / n); }
        shineOn(dt);
        toy.step(dt, calm);
        dust.step(dt);
        cloud.step(dt);
        clouds.forEach((c, i) => (c.position.x += dt * (0.25 + (i % 3) * 0.1)));
      },
      // The camera looks the same way all the time, so that a finger always means the same place. When he rests it comes near.
      // On a low screen it goes back for a long neck, for one who rears up and for one who jumps: his head stays under the stars.
      camera(c, shape, dt) {
        const tall = shape < 1, rest = soft(1.2, 2.6, me.still), up = tall ? 0 : clamp(toy.node.head.matrixWorld.elements[13] - me.y + toy.tall[1] - 5.7, 0, 1.2), far = mix(tall ? 15 : 11.5, tall ? 9.6 : 7.4, rest) + up * 2.4, high = mix(tall ? 9.5 : 6.8, 2.9, rest);
        goal.pos.set(me.x, high + me.y * 0.4, me.z + far);
        goal.look.set(me.x, mix(1.0, tall ? 0.7 : 1.3, rest) + me.y * 0.5 + up * 0.7, me.z - mix(tall ? 3.6 : 3.2, 0, rest));
        if (!cam.pos) { cam.pos = goal.pos.clone(); cam.look = goal.look.clone(); }
        const f = 1 - Math.exp(-(rest ? 2.4 : 5) * dt);
        cam.pos.lerp(goal.pos, f); cam.look.lerp(goal.look, f);
        me.shake = Math.max(0, me.shake - dt);
        const s = me.shake * me.shake * 1.4;
        c.fov = tall ? 60 : 47;
        c.aspect = shape;
        c.position.set(cam.pos.x + Math.sin(me.clock * 71) * s, cam.pos.y + Math.sin(me.clock * 83) * s, cam.pos.z);
        c.lookAt(cam.look);
        c.updateProjectionMatrix();
        c.updateMatrixWorld();
        sky.position.set(cam.pos.x * 0.5, 0, 0);
      },
      cut() { cam.pos = null; },
    });
    strew();
    me.step(0);
    return me;
  }
  S.yard = yard;
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
