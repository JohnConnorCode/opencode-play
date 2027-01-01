/* The drive of a run: how the toy goes from wall to wall, breaks through or bounces off, jumps over the cars, and where the camera is.
   No page and no sound here (run.js), so tests/run-world.cjs can drive a whole run and scripts can draw any moment of it. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./run-world.js"), { T, mix, clamp, soft, col } = S, { STAND, LANE } = S.road;
  if (!root.Pull && typeof require === "function") require("./next/engine/pull.js"); // run.html loads it itself; the garage only takes the show from here.
  const CRUISE = 17, PUSH = 24, BRAKE = 17, NOSE = 1.5, CAR = 1.25, EACH = 0.55; // EACH: seconds for one car while they are counted, as long as a number is said.
  const LEAP = 6.2; // So far before the right wall he leaves the ground.
  // Steering (next/engine/pull.js): never further from the middle than WIDE, on a ramp and over the cars only RAMP. A wall he has put the truck in front of (FRONT) and left it there for REST seconds is his choice, once his finger has gone MOVED points.
  const WIDE = 3.5, RAMP = 1.2, FRONT = 1, REST = 1.1, MOVED = 20, THREE = [-S.road.LANE, 0, S.road.LANE];
  // How he goes through, in turn; every third time the truck itself rams it.
  const WAYS = ["punch", "kick", "ram", "spin", "punch", "ram", "kick", "spin", "ram"], POSE = { punch: "punch", kick: "kick", spin: "fists" };
  let smashes = 0; // It goes on from race to race.

  // Little balls: dust, sparks, confetti.
  function bits(many = 120, geometry = new T.IcosahedronGeometry(0.1, 1), material = new T.MeshStandardMaterial({ roughness: 0.6 })) {
    const m = new T.InstancedMesh(geometry, material, many), o = new T.Object3D(), list = Array.from({ length: many }, () => ({ t: 9, long: 1, p: new T.Vector3(), v: new T.Vector3(), size: 1, heavy: 9, floor: 0 })), tone = new T.Color();
    m.frustumCulled = false;
    let at = 0, some = true;
    for (let i = 0; i < many; i++) m.setColorAt(i, tone);
    return {
      mesh: m,
      throw(n, make) { for (let i = 0; i < n; i++) { const b = list[(at = (at + 1) % many)]; Object.assign(b, { t: 0, long: 1, size: 1, heavy: 9, floor: 0 }); const c = make(b, i); m.setColorAt(at, tone.copy(col(c))); } m.instanceColor.needsUpdate = true; some = true; },
      // eye: where the camera is. What comes close to it shrinks away, so nothing ever covers the picture.
      step(dt, eye) {
        if (!some) return;
        some = false;
        list.forEach((b, i) => {
          b.t += dt;
          if (b.t < b.long) { some = true; b.v.y -= b.heavy * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < b.floor + 0.05) { b.p.y = b.floor + 0.05; b.v.multiplyScalar(0.4); } }
          o.position.copy(b.p);
          o.scale.setScalar(b.t < b.long ? Math.max(0.0001, b.size * soft(1, 0.55, b.t / b.long) * soft(0, 0.12, b.t / b.long) * (eye ? clamp((eye.distanceTo(b.p) - 2) / 3.5, 0, 1) : 1)) : 0.0001);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      },
    };
  }

  // Dust is soft: little clouds that always face us, in the colour of the ground, pale.
  function smoke(many) {
    const m = new T.MeshBasicMaterial({ map: S.road.dots(48, (x, y) => { const k = clamp((1 - Math.hypot(x - 0.5, y - 0.5) * 2) / 0.8, 0, 1), v = 0.86 + 0.14 * (1 - y); return [v, v, v, k * k * (3 - 2 * k) * 0.75]; }), transparent: true, depthWrite: false, toneMapped: false });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <project_vertex>", "vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);\nmvPosition.xy += position.xy * length(instanceMatrix[0].xyz);\ngl_Position = projectionMatrix * mvPosition;"); };
    m.customProgramCacheKey = () => "smoke";
    const b = bits(many, new T.PlaneGeometry(0.62, 0.62), m);
    b.mesh.renderOrder = 2;
    return b;
  }
  const pale = (place) => "#" + new T.Color(place.sand).lerp(new T.Color("#ffffff"), 0.62).getHexString();

  // ---------- the show: flash, ring of light, sparks, blocks, flames, wind, golden bolts, fireworks, a beam. Used here and in the garage (garage.js). ----------
  const wild = () => globalThis.Cheer?.wild() !== false, some = (n) => globalThis.Cheer?.some(n) ?? n; // 7 or 10: next/engine/grow.js.
  function show() {
    const group = new T.Group(), o = new T.Object3D(), v = new T.Vector3(), turn = new T.Quaternion(), tip = new T.Quaternion(), X = new T.Vector3(1, 0, 0);
    const light = (color, extra) => new T.MeshBasicMaterial({ color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false, ...extra });
    const one = (geometry, color) => { const m = new T.Mesh(geometry, light(color)); m.visible = false; m.frustumCulled = false; group.add(m); return m; };
    const many = (geometry, material, n) => { const m = new T.InstancedMesh(geometry, material, n); m.visible = false; m.frustumCulled = false; group.add(m); return m; };
    const flash = one(new T.CircleGeometry(1, 12), "#fff0b8"), ring = one(new T.RingGeometry(0.8, 1, 40), "#8df0ff"), beam = one(new T.CylinderGeometry(0.8, 1.9, 9, 24, 1, true), "#ffe59a");
    const sparks = bits(200, new T.OctahedronGeometry(0.075, 0).scale(0.7, 1.9, 0.7), new T.MeshBasicMaterial({ toneMapped: false })), chunks = bits(24, new T.BoxGeometry(0.34, 0.3, 0.3));
    // A flame: yellow where it comes out, then orange, red at its tip, and thick below the middle.
    const cone = new T.ConeGeometry(0.2, 1, 12, 7, true), C = cone.attributes.position, hot = [];
    cone.translate(0, 0.5, 0);
    for (let i = 0; i < C.count; i++) { const y = C.getY(i), k = 1 + 0.75 * Math.sin(Math.PI * Math.min(1, y * 1.1)), c = new T.Color("#fff07a").lerp(new T.Color("#ff9a14"), clamp(y * 2.4, 0, 1)).lerp(new T.Color("#f2350f"), clamp(y * 1.9 - 0.75, 0, 1)).convertSRGBToLinear(); C.setXYZ(i, C.getX(i) * k, y, C.getZ(i) * k); hot.push(c.r, c.g, c.b); }
    cone.setAttribute("color", new T.Float32BufferAttribute(hot, 3));
    const flames = many(cone, light("#ffffff", { vertexColors: true, blending: T.NormalBlending, opacity: 0.94 }), 2), winds = many(new T.BoxGeometry(0.02, 0.02, 1.7), light("#ffffff", { opacity: 0.3 }), 14), wind = new T.Group();
    wind.add(winds);
    const nuts = many(new T.CylinderGeometry(0.15, 0.15, 0.1, 6), new T.MeshStandardMaterial({ color: col("#ffb000"), emissive: col("#b86a00"), emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.35 }), 10);
    group.add(wind, sparks.mesh, chunks.mesh);
    const bolts = Array.from({ length: 10 }, () => ({ t: 0, done: true, p: new T.Vector3(), v: new T.Vector3(), from: new T.Vector3() })), lines = Array.from({ length: 14 }, (_, i) => ({ side: i % 2 ? 1 : -1, high: ((i * 37) % 14) / 7 - 1, z: (i * 5.3) % 14 }));
    let flashed = 1, ringed = 1, clock = 0, eye = null;
    const place = (mesh, at, scale) => { mesh.position.copy(at); mesh.scale.setScalar(scale); };
    return {
      group,
      flash(at) { flashed = 0; place(flash, at, 0.1); },
      ring(at) { ringed = 0; place(ring, at, 0.1); },
      sparks(at, n = 40, force = 1, colors = ["#fff6c0", "#ffc21f", "#ff7a45"]) { sparks.throw(n, (b, i) => { const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, k = (4 + Math.random() * 6) * force, f = Math.sqrt(1 - u * u); b.p.copy(at); b.v.set(Math.cos(a) * f * k, u * k + 2, Math.sin(a) * f * k * 0.6); b.long = 0.5 + Math.random() * 0.7; b.size = 0.8 + Math.random(); b.heavy = 7; b.floor = 0; return colors[i % colors.length]; }); },
      // Blocks that fly towards us, past the camera.
      chunks(at, colors = ["#ff8a2a", "#ffab52"]) { const near = wild() ? 1 : 0.4; chunks.throw(some(14), (b, i) => { b.p.set(at.x + (Math.random() - 0.5) * 2, at.y + Math.random() * 1.4, at.z); b.v.set((i % 2 ? 1 : -1) * (2.5 + Math.random() * 4), 3 + Math.random() * 4, (7 + Math.random() * 9) * near); b.long = 0.9 + Math.random() * 0.4; b.heavy = 14; b.floor = at.y - 1.6; return colors[i % 2]; }); },
      firework(at, i) { const c = S.road.COLORS; this.sparks(at, some(60), 0.75, [c[i % 5], c[(i + 2) % 5], "#ffffff"]); },
      // at: where he stands, or null: no beam.
      beam(at) { beam.visible = !!at; if (at) { beam.position.set(at.x, at.y + 4.4, at.z); beam.material.opacity = 0.13 + 0.04 * Math.sin(clock * 5); } },
      // Behind the exhausts of a toy (of): size 0 is none. high: pipes that point up.
      flames(of, size, high) {
        flames.visible = size > 0.02;
        if (!flames.visible) return;
        of.updateWorldMatrix(true, false);
        of.getWorldQuaternion(turn).multiply(tip.setFromAxisAngle(X, high ? -0.95 : -1.75));
        for (let i = 0; i < 2; i++) {
          o.position.set(i ? 0.36 : -0.36, high ? 1.88 : 0.9, high ? -0.15 : -1.15).applyMatrix4(of.matrixWorld);
          o.quaternion.copy(turn);
          const k = size * (1 + 0.22 * Math.sin(clock * 47 + i * 2));
          o.scale.set(0.6 + k * 0.5, k * 1.3, 0.6 + k * 0.5);
          o.updateMatrix();
          flames.setMatrixAt(i, o.matrix);
        }
        flames.instanceMatrix.needsUpdate = true;
      },
      // Streaks of wind at the edges of the picture (camera c). much: 0 to 1.
      wind(c, much, dt) {
        eye = c.position;
        winds.visible = much > 0.05;
        if (!winds.visible) return;
        wind.position.copy(c.position);
        wind.quaternion.copy(c.quaternion);
        const wide = Math.tan((c.fov * Math.PI) / 360);
        winds.material.opacity = 0.32 * much;
        lines.forEach((l, i) => {
          l.z = (l.z + dt * 30) % 14;
          const far = 16 - l.z;
          o.position.set(l.side * wide * c.aspect * far * (0.86 + (i % 3) * 0.05), l.high * wide * far * 0.8, -far);
          o.quaternion.identity();
          o.scale.set(1, 1, much);
          o.updateMatrix();
          winds.setMatrixAt(i, o.matrix);
        });
        winds.instanceMatrix.needsUpdate = true;
      },
      // Ten golden bolts burst out, and then fly after him into the truck.
      bolts(at) { bolts.forEach((b, i) => { const a = (i / 10) * Math.PI * 2; b.t = 0; b.done = false; b.p.copy(at); b.v.set(Math.cos(a) * 4.5, 3.5 + Math.sin(a) * 2.5, Math.random() - 1.5); }); nuts.visible = true; },
      // to: where he is now. got(n): the n-th bolt is in.
      step(dt, to, got) {
        clock += dt;
        if (flashed < 1) { flashed = Math.min(1, flashed + dt / 0.16); flash.visible = flashed < 1; flash.scale.setScalar(0.6 + flashed * 2.6); flash.material.opacity = 0.9 * (1 - flashed); }
        if (ringed < 1) { ringed = Math.min(1, ringed + dt / 0.42); ring.visible = ringed < 1; ring.scale.setScalar(0.3 + ringed * 4.4); ring.material.opacity = 1 - ringed; }
        sparks.step(dt, eye);
        chunks.step(dt, eye);
        if (!nuts.visible || !to) return;
        let some = false;
        bolts.forEach((b, i) => {
          if (!b.done) {
            some = true;
            b.t += dt;
            const wait = 0.4 + i * 0.09;
            if (b.t < wait) { b.v.y -= 9 * dt; b.v.multiplyScalar(Math.exp(-2.5 * dt)); b.p.addScaledVector(b.v, dt); b.from.copy(b.p); }
            else {
              const f = Math.min(1, (b.t - wait) / 0.32);
              v.set(to.x, to.y + 1.2, to.z);
              b.p.lerpVectors(b.from, v, f * f);
              if (f >= 1) { b.done = true; got?.(i); }
            }
          }
          o.position.copy(b.p);
          o.rotation.set(Math.PI / 2 + b.t * 7, b.t * 5 + i, 0);
          o.scale.setScalar(b.done ? 0.0001 : eye ? clamp((eye.distanceTo(b.p) - 2) / 3.5, 0.0001, 1) : 1);
          o.updateMatrix();
          nuts.setMatrixAt(i, o.matrix);
        });
        nuts.instanceMatrix.needsUpdate = true;
        nuts.visible = some;
      },
    };
  }

  // asks: one for each row, { right, cars counted: number or 0, stays: a wrong wall does not fold }. on: what the page wants to know.
  function drive(track, toy, asks, on = {}) {
    const { stops, ramps, road, ground, END } = track, sit = new T.Group(), dust = bits(150), cloud = smoke(130), tan = pale(track.place), fx = show(), tell = (name, ...a) => on[name]?.(...a);
    sit.rotation.y = Math.PI;
    sit.add(toy.group);
    track.group.add(sit, dust.mesh, cloud.mesh, fx.group);
    const me = { x: 0, front: -1, went: 0, rest: 0, passed: 0, of: -1, steered: false, d: 4, v: 0, phase: "wait", i: 0, k: 0, t: 0, slow: 0, shake: 0, sit, dust, dead: asks.map(() => new Set()), clock: 0 };
    let flight = null, counted = 0, pitch = 0, last = 0, low = 0, spray = 0, tricks = 0, salvo = 0;
    const spark = new T.Vector3(), wall = new T.Vector3(), att = { x: 0, y: 0, z: 0, spin: 0 };
    const cam = { pos: null, look: null, fov: 46 }, goal = { pos: new T.Vector3(), look: new T.Vector3(), fov: 46 };
    // Where he is across the road: where he has steered (me.x), from the first metre to the last.
    const X = (d) => road.x(clamp(d, 0, END + 50)) + me.x, lane = new root.Pull.Lane({ lanes: THREE });
    const across = (i) => (track.rows[i]?.walls.length > 1 ? track.rows[i].walls.map((w) => w.x) : THREE);
    const fresh = () => { me.went = 0; me.front = -1; me.rest = 0; };
    // hand: what his finger does in this picture, { dx, held, per }, or null.
    function steer(real, hand) {
      const locked = me.phase === "hit" || (me.phase !== "back" && me.d < me.passed), dt = Math.min(real, 0.1);
      if (!locked && me.of !== me.i) {
        // A new row of walls: its lanes. From the side he eases into one of them; from the middle he stays until his finger says where.
        me.of = me.i;
        Object.assign(lane, { lanes: across(me.i), bound: null, aim: lane.x });
        me.steered = false;
        if (Math.abs(lane.x) > 0.1) lane.to(lane.k);
      }
      const move = hand && !locked && me.phase !== "end" ? hand : null, moved = Math.abs(move?.dx || 0);
      if (move?.per) lane.per = move.per;
      if (moved > 0.05) me.steered = true;
      if (me.steered || lane.bound !== null) lane.step(dt, move);
      let room = WIDE;
      for (const r of ramps) if (r) room = Math.min(room, mix(WIDE, RAMP, soft(r.from - 7, r.from - 1, me.d) * (1 - soft(r.land, r.land + 3, me.d))));
      me.x = clamp(lane.x, -room, room);
      if (!move || (me.phase !== "ask" && me.phase !== "back")) return;
      me.went += moved;
      me.rest = moved > 0.15 ? 0 : me.rest + dt;
      if (me.phase !== "ask" || asks[me.i].stays || me.went < MOVED) return;
      const k = track.rows[me.i].walls.findIndex((w, n) => !me.dead[me.i].has(n) && Math.abs(w.x - me.x) < FRONT);
      if (k !== me.front) { me.front = k; if (k >= 0) tell("near", me.i, k); }
      else if (k >= 0 && me.rest >= REST) { fresh(); tell("stood", k); }
    }
    const spot = (d = me.d) => new T.Vector3(X(d), ground(d), -d), above = () => { const p = spot(); p.y += me.up || 0; return p; };
    const puff = (n, force = 1) => { const p = above(); cloud.throw(n, (b, i) => { const a = (i / n) * Math.PI * 2; b.p.set(p.x + Math.cos(a) * 0.9, ground(me.d) + 0.15, p.z + Math.sin(a) * 1.2); b.v.set(Math.cos(a) * 2.6 * force, 1.2 + Math.random() * 1.6, Math.sin(a) * 2.6 * force - me.v * 0.3); b.long = 0.55 + Math.random() * 0.4; b.size = 1.6 + Math.random() * 1.6; b.heavy = 3; b.floor = ground(me.d); return tan; }); };
    const party = (n = 70) => { const p = above(); dust.throw(some(n), (b, i) => { b.p.set(p.x + (Math.random() - 0.5) * 5, p.y + 3 + Math.random() * 2.5, p.z + (Math.random() - 0.5) * 3); b.v.set((Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 5); b.long = 1.6 + Math.random() * 1.2; b.size = 0.8 + Math.random() * 0.7; b.heavy = 4.5; b.floor = ground(me.d); return S.road.COLORS[i % 5]; }); };
    // What he chose flies up to the board: into the gap, or before it.
    let gift = null;
    function lift(i, k) {
      const r = track.rows[i], sign = r.walls[k].sign.children[0], hole = r.board.children.find((c) => c.userData.hole)?.userData.hole;
      if (!sign) return;
      const h = new T.Group(), to = new T.Vector3(0, 0, 1.1);
      track.group.updateMatrixWorld(true);
      h.position.setFromMatrixPosition(r.walls[k].sign.matrixWorld);
      if (hole) { hole.getWorldPosition(to); to.z += 0.25; } else r.board.localToWorld(to);
      h.add(sign);
      track.group.add(h);
      gift = { h, i, from: h.position.clone(), to, t: 0, size: (hole ? 0.72 : 1.15) * r.board.k };
    }
    // The right wall: the robot leaps, unfolds in the air and goes through; the others do it their own way.
    function leap(i) {
      const own = { Fizz: "breath", Zip: "dive" }[toy.name], turn = own || WAYS[smashes++ % WAYS.length], way = own || (turn === "ram" || toy.name === "Max" ? turn : "butt");
      me.smash = { i, way, from: me.d, after: -1, up: 0, folded: false };
      if (way === "dive") toy.do("fire");
      if (!["breath", "dive", "ram"].includes(way)) {
        toy.change(1, 0.34);
        toy.strike?.(POSE[way] || { Chomp: "bite", Scoop: "rear" }[toy.name]);
      }
      puff(18, 1.4);
      tell("leap", way);
    }
    function smash(i, k) {
      wall.set(track.rows[i].walls[k].x, road.y(stops[i]) + 1.5, -stops[i] + 0.8);
      if (wild()) fx.flash(wall);
      fx.ring(wall);
      fx.sparks(wall, some(70));
      fx.chunks(wall, S.road.TONES[k % 4]);
      if (me.smash) me.smash.after = 0;
      tell("smash", me.smash?.way);
    }
    // Where his body is on the way through: height, lean, and a turn.
    function attack(dt) {
      const s = me.smash;
      att.x = att.y = att.z = att.spin = 0;
      if (!s) {
        if (me.boost) att.x = -0.3 * Math.sin(Math.PI * clamp((me.d - (stops[me.i] - STAND)) / (STAND - LEAP), 0, 1)); // He rears and storms off.
        return;
      }
      const before = s.after < 0, u = before ? clamp((me.d - s.from) / Math.max(0.1, stops[s.i] - NOSE - s.from), 0, 1) : 1;
      if (before) s.up = Math.sin(Math.PI * 0.78 * u) * ({ ram: 0, butt: 0.7, breath: 0.6, dive: 1.5, kick: 1.3 }[s.way] ?? 1.1);
      else s.after += dt;
      const fade = before ? 1 : 1 - soft(0, 0.3, s.after);
      att.y = s.up * fade;
      att.x = fade * ({ punch: 0.28 * u, kick: -0.5 * u, spin: 0.3 * u, butt: 0.55 * u * u, dive: 0.6 * u, ram: -0.6 * soft(0, 0.5, u), breath: -0.15 * u }[s.way] || 0);
      if (s.way === "ram") att.y = Math.abs(Math.sin(att.x)) * 0.95; // On his back wheels, not into the road.
      if (before && s.way === "spin") att.spin = soft(0, 1, u) * Math.PI * 2;
      if (before && s.way === "dive") att.z = soft(0, 1, u) * Math.PI * 2;
      if (before) return;
      if (!s.folded && s.after > 0.26) { s.folded = true; toy.strike?.(null); if (toy.change(0, 0.5)) tell("fold"); puff(24, 1.3); toy.thump(1.5); me.shake = Math.max(me.shake, 0.25); }
      if (s.after > 0.85) me.smash = null;
    }
    Object.assign(me, {
      X, spot, party, puff, fx,
      bolts() { fx.bolts(wall); },
      // Off he goes, from the start line or after a rest.
      go() { if (me.phase === "wait") { me.phase = "go"; me.t = 0; if (toy.wheels) toy.do("wheelie"); } },
      pick(k) {
        if (me.phase !== "ask" || me.dead[me.i].has(k)) return false;
        me.k = k;
        Object.assign(lane, { lanes: [track.rows[me.i].walls[k].x], aim: lane.x, bound: 0 }); // It steers itself there, however he chose it.
        me.of = -1;
        me.front = -1;
        me.phase = "hit";
        me.t = 0;
        me.boost = asks[me.i].right === k;
        if (!toy.wheels) toy.do("fire");
        else if (me.boost) puff(26, 1.6);
        return true;
      },
      // Another toy takes his place.
      swap(other) { sit.remove(toy.group); toy = other; sit.add(toy.group); me.smash = null; },
      // A tap while he drives: a jump, a wheelie, a spin, the horn, one after the other; over the cars a flip. Nothing depends on it.
      trick() {
        if (toy.trick || me.smash || me.boost || !["go", "home", "wait", "ask", "end"].includes(me.phase)) return false;
        const robot = toy.m > 0.5, can = toy.tricks[robot ? "bot" : "car"];
        const l = robot ? can.filter((x) => x !== "egg") : flight ? [toy.wheels ? "flip" : "roll"] : ["jump", "wheelie", "spin", "honk", "roll", "loop"].filter((x) => can.includes(x));
        if (!l.length) return false;
        const name = l[tricks++ % l.length];
        toy.do(name);
        return name;
      },
      step(real, calm, hand) {
        const dt = real * (me.slow > 0 ? 0.32 : 1), stop = stops[me.i], stand = stop - STAND;
        me.slow = Math.max(0, me.slow - real);
        me.clock += dt;
        me.t += dt;
        const toward = (v, rate = PUSH) => (me.v += clamp(v - me.v, -BRAKE * 2.2 * dt, rate * dt)), r = ramps.find((q) => q && me.d >= q.from - 0.5 && me.d < q.land + 0.5);
        if (me.phase === "go") {
          const rest = stand - me.d, most = Math.sqrt(2 * BRAKE * Math.max(0, rest)) + 0.15;
          toward(Math.min(flight ? flight.v : CRUISE, most), flight ? 60 : PUSH);
          me.v = Math.min(me.v, Math.max(most, 0.15));
          if (rest < 0.06 && !flight) { me.v = 0; me.d = stand; me.phase = "ask"; me.t = 0; fresh(); tell("ask", me.i); }
        } else if (me.phase === "hit") {
          if (me.boost) toward(17, 46); else toward(15.5);
          if (me.boost && !me.smash && me.d >= stop - LEAP) leap(me.i);
          if (me.d + me.v * dt >= stop - NOSE) {
            const { i, k } = me;
            if (asks[i].right === k) {
              track.burst(i, k, 1.25);
              me.boost = false;
              smash(i, k);
              lift(i, k);
              me.slow = calm ? 0 : 0.55;
              me.shake = calm ? 0 : wild() ? 0.45 : 0.25;
              me.passed = stop + 3; // Through the hole, not into the walls beside it.
              me.i++;
              me.phase = me.i < stops.length ? "go" : "home";
              tell("right", i, k);
            } else {
              track.bump(i, k);
              toy.thump(1.4);
              me.v = -7.5;
              me.phase = "back";
              fresh();
              tell("wrong", i, k);
            }
          }
        } else if (me.phase === "back") {
          me.v = mix(me.v, -Math.min(7.5, Math.sqrt(2 * 7 * Math.max(0, me.d - stand)) + 0.1), 1 - Math.exp(-8 * dt));
          if (me.d <= stand + 0.05) { me.d = stand; me.v = 0; if (!asks[me.i].stays) { track.fold(me.i, me.k); me.dead[me.i].add(me.k); } me.phase = "ask"; me.t = 0; tell("again", me.i); }
        } else if (me.phase === "home") {
          const rest = END + 9 - me.d;
          toward(Math.min(flight ? flight.v : CRUISE, Math.sqrt(2 * 13 * Math.max(0, rest)) + 0.12), flight ? 60 : PUSH);
          if (rest < 7 && !me.skid && !flight) { me.skid = true; puff(30, 1.5); tell("skid"); }
          if (rest < 0.06) { me.v = 0; me.phase = "end"; me.t = 0; salvo = 0; tell("end"); }
        } else me.v = 0;
        me.d += me.v * dt;
        const was = me.x;
        steer(real, hand);
        const sideways = (me.x - was) / Math.max(1e-3, Math.min(real, 0.1)); // How fast he goes across: he leans and turns his wheels that way.
        // Over the cars. When they are counted he flies slowly, one after the other.
        let h = 0;
        if (r && me.d > r.to && me.d < r.land) {
          const n = asks[ramps.indexOf(r)].cars || 0;
          if (!flight) { flight = { r, v: 10, n }; counted = 0; tell("jump", n); if (!n && !toy.trick) toy.do(toy.wheels ? "flip" : "roll"); }
          const u = (me.d - r.to) / (r.land - r.to);
          if (n) flight.v = me.d > r.to + 0.6 && me.d < r.to + 1.4 + (n - 1) * CAR ? CAR / EACH : 9;
          h = r.high * (1 - u) + 4 * (1.25 + r.cars * 0.07) * u * (1 - u);
          while (counted < n && me.d > r.to + 1.2 + counted * CAR) tell("count", ++counted);
        } else if (flight && me.d >= flight.r.land) { flight = null; toy.thump(1.6); puff(26); me.shake = calm ? 0 : 0.4; tell("land"); }
        me.flight = flight;
        me.up = h;
        const p = above(), slope = (p.y - last) / Math.max(0.02, Math.abs(me.v) * dt);
        if (Math.abs(me.v) > 0.5) pitch = mix(pitch, clamp(Math.atan(slope) * Math.sign(me.v), -0.6, 0.6), 1 - Math.exp(-9 * dt)); else pitch *= Math.exp(-6 * dt);
        last = p.y;
        const turn = (X(me.d + 0.6) - X(me.d - 0.6)) / 1.2;
        low = mix(low, !toy.wheels && ["ask", "hit", "back"].includes(me.phase) ? -0.62 : 0, 1 - Math.exp(-3 * dt));
        sit.position.set(p.x, p.y + 0.03 + low * (toy.m < 0.5 ? 1 : 0), p.z);
        // At the finish he brakes sideways, and then turns to face us.
        me.drift = me.phase === "end" ? mix(me.drift || 0, -0.4, 1 - Math.exp(-5 * dt)) : me.phase === "home" && me.skid ? soft(7, 0.4, END + 9 - me.d) * 1.3 : 0;
        sit.rotation.y = Math.PI - Math.atan(turn) * 0.9 * (Math.abs(me.v) > 0.5 ? 1 : 0.0) - Math.atan(sideways * 0.05) + me.drift;
        attack(dt);
        // He leans in the bends.
        toy.group.position.y = att.y;
        toy.group.rotation.set(att.x - pitch, att.spin, att.z + clamp((turn * Math.abs(me.v) + sideways) * 0.022, -0.2, 0.2));
        toy.speed = me.v;
        toy.steer = clamp(-turn * 1.6 - sideways * 0.09, -0.6, 0.6);
        toy.look = me.phase === "ask" ? [Math.sin(me.clock * 0.9) * 0.5, 0.6] : me.phase === "wait" || me.phase === "end" ? [0, 0.1] : [0, 0];
        toy.step(dt, calm);
        // Dust from all four wheels, in the colour of the ground, and springs that work.
        if (Math.abs(me.v) > 4 && !flight && !me.up && toy.wheels && att.y < 0.2) {
          for (spray = Math.min(8, spray + dt * Math.abs(me.v) * 3.4); spray >= 1; spray--) cloud.throw(1, (b) => { const n = Math.floor(Math.random() * 4); b.p.set(p.x + (n % 2 ? 0.85 : -0.85), p.y + 0.15, p.z + (n < 2 ? -0.5 : 1.05)); b.v.set((n % 2 ? 1 : -1) * Math.random() * 1.8, 0.7 + Math.random() * 1.4, 1 + Math.random() * 1.5); b.long = 0.4 + Math.random() * 0.25; b.size = 0.7 + Math.random() * 1.1; b.heavy = 1.5; b.floor = p.y; return tan; });
          if (Math.random() < dt * 4) toy.thump(0.22);
        }
        const driving = ["go", "home", "hit"].includes(me.phase), fire = me.boost || (me.smash && me.smash.after < 0.1) ? 1.3 : driving && toy.wheels && toy.m < 0.5 ? clamp((me.v - 6) / 18, 0, 0.45) : 0;
        fx.flames(toy.group, toy.wheels || me.boost ? fire : 0, toy.name === "Max" && toy.m < 0.5);
        // Three salvos over the finish.
        if (me.phase === "end") {
          if (salvo < 3 && me.t > 0.5 + salvo * 0.8) { for (const side of [-1, 1]) fx.firework(spark.set(p.x + side * (1.8 + salvo * 0.5), p.y + 3.6 + salvo * 0.5, p.z + 4.5), salvo * 2 + side + 1); tell("salvo", salvo++); }
        }
        fx.beam(me.phase === "end" && me.t > 0.3 ? p : null);
        fx.step(dt, p, (n) => tell("bolt", n));
        if (gift) { gift.t += dt / 0.5; const f = soft(0, 1, gift.t); gift.h.position.lerpVectors(gift.from, gift.to, f); gift.h.position.y += Math.sin(Math.PI * f) * 0.6; gift.h.scale.setScalar(mix(1, gift.size, f) * (1 + 0.18 * Math.sin(Math.PI * clamp(gift.t * 1.2 - 0.9, 0, 1)))); if (me.d > stops[gift.i] + 13) { gift.h.visible = false; gift = null; } } // It stays behind with its board.
        dust.step(dt);
        cloud.step(dt);
        track.step(dt, me.d);
        // The wall he stands before comes forward a little.
        track.rows.forEach((r, i) => r.walls.forEach((w, k) => { w.lit = mix(w.lit || 0, me.phase === "ask" && i === me.i && k === me.front ? 1 : 0, 1 - Math.exp(-10 * dt)); w.group.position.z = w.lit * 0.45; w.group.scale.setScalar(1 + w.lit * 0.07); }));
      },
      // Where the camera wants to be; it follows softly. shape: width by height of the picture.
      camera(c, shape, dt, calm) {
        const p = above(), tall = shape < 1, hot = me.boost || (me.smash && me.smash.after < 0.4 && me.smash.way !== null), ask = !hot && (["ask", "back"].includes(me.phase) || (me.phase === "hit" && me.d < stops[me.i] - 5)), at = stops[Math.min(me.i, stops.length - 1)], back = tall ? 8.2 : 7, fit = (w, far) => clamp((2 * Math.atan(w / 2 / far / shape) * 180) / Math.PI, 40, 78);
        track.tall(shape < 0.75);
        let quick = 3.4;
        if (me.phase === "wait" || me.phase === "end") {
          const a = me.phase === "end" ? Math.PI - 0.45 + Math.sin(me.clock * 0.35) * 0.35 : Math.PI - 0.62 + Math.sin(me.clock * 0.3) * 0.3, far = tall ? 9.5 : 8.2;
          goal.pos.set(p.x + Math.sin(a) * far, p.y + 2.5, p.z + Math.cos(a) * far);
          goal.look.set(p.x, p.y + (tall ? (me.phase === "wait" && !me.lift ? 1.75 : 0.9) : 1.15) - (me.lift || 0), p.z); // lift: he stands higher in the picture, over the cards of the map.
          goal.fov = tall ? fit(4.3, far) : 40;
          quick = 2.4;
        } else if (hot) {
          // Through the wall: close behind, low, and the picture wide.
          const eye = me.d - (tall ? 8.2 : 6.4);
          goal.pos.set(mix(X(eye), p.x, 0.4), road.y(clamp(eye, 0, END)) + (tall ? 2.5 : 1.8), -eye);
          goal.look.set(p.x, road.y(clamp(me.d + 4, 0, END)) + 1.7, -me.d - 4);
          goal.fov = tall ? 72 : 60;
          quick = 7;
        } else if (flight) {
          const s = ramps.indexOf(flight.r) % 2 ? 1 : -1, far = (tall ? 11.5 : 8.6) + flight.r.cars * 0.35, mid = (flight.r.to + flight.r.land) / 2, along = mix(me.d, mid, tall ? 0.12 : 0.45);
          goal.pos.set(X(mid) + s * far * 0.88, 2.9, -along + far * 0.5);
          goal.look.set(X(mid), 1.5, -along - 0.8);
          goal.fov = tall ? 62 : 48;
          quick = 4.2;
        } else if (ask) {
          // On its side the picture is low: from further back with a longer lens board, walls and truck fill it, and the walls are as wide as a thumb.
          // It goes after him softly, so the truck stays whole in the picture and the walls stay where they are.
          goal.pos.set(me.x * (tall ? 0.95 : 0.3) + Math.sin(me.clock * 0.5) * 0.12, tall ? 5 : 4.3, -(at - STAND) + (tall ? back : 10));
          goal.look.set(me.x * (tall ? 0.12 : 0), tall ? 2.35 : 1.35, -at);
          goal.fov = tall ? fit(9.2, back + STAND) : 31;
        } else {
          // Behind him, on the way he took: low under the boards, then higher.
          const eye = me.d - (tall ? 9 : 7.4), under = stops.some((s) => eye > s - 9 && eye < s + 2.6 && me.d > s - 6);
          goal.pos.set(mix(X(eye) - me.x * 0.4, p.x - me.x * 0.4, under ? 0 : 0.35), road.y(clamp(eye, 0, END)) + (under ? 2.15 : tall ? 4.4 : 3.7), -eye);
          goal.look.set(X(me.d + 5) - me.x * 0.6, road.y(clamp(me.d + 6, 0, END)) + 1.5, -me.d - 7);
          goal.fov = (tall ? 68 : 52) + clamp(me.v, 0, CRUISE) * 0.35;
          quick = under ? 9 : 5;
        }
        if (!cam.pos) { cam.pos = goal.pos.clone(); cam.look = goal.look.clone(); cam.fov = goal.fov; }
        const f = 1 - Math.exp(-quick * dt), run = me.phase === "go" || me.phase === "home" || me.phase === "hit" ? me.v * dt * (flight ? (tall ? 0.88 : 0) : 1) : 0;
        cam.pos.z -= run; cam.look.z -= run; // It rides along, and only what is left is made up softly.
        if (me.phase === "end") { // At the finish it goes around him, never through him.
          const from = Math.atan2(cam.pos.x - p.x, cam.pos.z - p.z), to = Math.atan2(goal.pos.x - p.x, goal.pos.z - p.z), turn = from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * f, far = mix(Math.hypot(cam.pos.x - p.x, cam.pos.z - p.z), Math.hypot(goal.pos.x - p.x, goal.pos.z - p.z), f);
          cam.pos.set(p.x + Math.sin(turn) * far, mix(cam.pos.y, goal.pos.y, f), p.z + Math.cos(turn) * far);
        } else cam.pos.lerp(goal.pos, f);
        cam.look.lerp(goal.look, f); cam.fov = mix(cam.fov, goal.fov, f);
        me.shake = Math.max(0, me.shake - dt);
        const s = me.shake * me.shake * 1.6;
        c.fov = cam.fov;
        c.aspect = shape;
        c.position.set(cam.pos.x + Math.sin(me.clock * 71) * s, cam.pos.y + Math.sin(me.clock * 83) * s, cam.pos.z);
        c.lookAt(cam.look);
        c.updateProjectionMatrix();
        c.updateMatrixWorld();
        fx.wind(c, calm || !(me.phase === "go" || me.phase === "home" || me.phase === "hit") ? 0 : clamp((me.v - 11) / 6, 0, 1), dt);
      },
      cut() { cam.pos = null; }, // The next picture starts at its place at once.
      // Where a wall is on the picture, for the button over it: [left, top, width, height] from 0 to 1.
      far: (k) => track.rows[me.i].walls[k].x - me.x, // How far across the road it is to this wall.
      button(k, c) { const w = track.rows[me.i]?.walls[k], v = new T.Vector3(), q = []; for (const x of [-1.32, 1.32]) for (const y of [0, 2.75]) q.push(v.set(w.x + x, y, -stops[me.i] + 0.5).project(c).clone()); const xs = q.map((n) => (n.x + 1) / 2), ys = q.map((n) => (1 - n.y) / 2), l = Math.min(...xs), t = Math.min(...ys); return [l, t, Math.max(...xs) - l, Math.max(...ys) - t]; },
    });
    me.step(0);
    return me;
  }
  Object.assign(S, { drive, bits, smoke, pale, show });
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
