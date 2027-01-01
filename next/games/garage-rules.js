/* The garage without a screen: where everything stands on the play field, soft blocks that fall, rest and build themselves again,
   big balls, old cars that go flat, ramps, and ten stars that hang where only a jump gets them. A truck is 4 long; y is up.
     const world = new World(saved)   world.step(dt, bodies) → what happened: [{ kind, at: [x, y, z], i }]
     bodies: the robots, [{ x, z, y: their lowest point, top: how tall, r, vx, vz }] */
export const FIELD = 20, HALF = 0.8, BALL = 1.15, HANG = 7.4, G = 24;
export const RAMP = { long: 4.6, half: 2.3, high: 1.5 };
/** [x, z, the way it rises]: from the low end to the high end is (sin, cos). */
export const RAMPS = [[-7.6, -6, Math.PI / 2], [7.6, -6, -Math.PI / 2], [6.8, 10.5, -Math.PI / 2]];
export const POND = [-2.8, 10.5, 3.4], SAND = [11.4, 10.8, 3], DOOR = [0, -17.6];
/** [x, z, which way it stands] */
export const CARS = [[-1.9, -6, 0.04], [1.9, -6, -0.05], [-13.5, -3.5, 1.35], [13.8, -5.5, -1.2], [2.6, 14.6, 1.6], [-9.5, 12.8, 0.7]];
/** [x, z, how many blocks in each row, from the floor up] */
export const TOWERS = [[-11.5, 4, [3, 2, 1]], [11.5, 2.5, [2, 2, 2, 2]], [-9.5, -12.5, [4, 3, 2, 1]]];
export const BALLS = [[4.4, 2.2], [-5.6, 3.8], [11, -11.5]];
export const STARS = [[-2.4, -6], [0, -6], [2.4, -6], [-2.8, 10.5], [0.6, 10.5], [-13, -7], [13, -10], [-4.5, -13.5], [5.5, -13], [0, 3]];

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), QUARTER = Math.PI / 2, flat = (a) => Math.round(a / QUARTER) * QUARTER;

/** How high the ramps make the ground here. */
export function rampAt(x, z) {
  for (const [rx, rz, yaw] of RAMPS) {
    const sin = Math.sin(yaw), cos = Math.cos(yaw), u = (x - rx) * sin + (z - rz) * cos, v = (x - rx) * cos - (z - rz) * sin;
    if (Math.abs(u) <= RAMP.long / 2 && Math.abs(v) <= RAMP.half) return (RAMP.high * (u + RAMP.long / 2)) / RAMP.long;
  }
  return 0;
}

export class World {
  constructor(saved = {}) {
    this.time = 0; this.events = [];
    this.towers = TOWERS.map(([x, z, rows]) => ({ x, z, rows, away: 0, blocks: [], moved: false }));
    this.blocks = [];
    for (const [t, tower] of this.towers.entries()) for (const [row, n] of tower.rows.entries()) for (let k = 0; k < n; k++) {
      const x = tower.x + (k - (n - 1) / 2) * HALF * 2.04, y = HALF + row * HALF * 2, z = tower.z;
      const b = { x, y, z, rx: 0, ry: 0, rz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, asleep: true, still: 0, held: false, back: null, home: [x, y, z], tower: t };
      tower.blocks.push(b); this.blocks.push(b);
    }
    this.balls = BALLS.map(([x, z]) => ({ x, y: BALL, z, vx: 0, vy: 0, vz: 0, held: false }));
    this.cars = CARS.map(([x, z, yaw]) => ({ x, z, yaw, squash: 1, v: 0, flat: 0, down: false }));
    const got = new Set(saved.got || []);
    this.stars = STARS.map(([x, z], i) => ({ x, y: HANG, z, got: got.has(i) })); this.fresh = this.stars.every((s) => s.got) ? 2 : 0;
  }
  /** The ground under a robot: ramps, and the backs of the old cars. */
  floor(x, z) {
    let y = rampAt(x, z);
    for (const c of this.cars) {
      const sin = Math.sin(c.yaw), cos = Math.cos(c.yaw), u = Math.abs((x - c.x) * sin + (z - c.z) * cos), v = Math.abs((x - c.x) * cos - (z - c.z) * sin);
      if (u < 2.4 && v < 1.6) y = Math.max(y, 0.7 * clamp(c.squash, 0, 1) * Math.min(1, (2.4 - u) * 1.4, (1.6 - v) * 2));
    }
    return y;
  }
  emit(kind, x, y, z, i, hard) { this.events.push({ kind, at: [x, y, z], i, hard }); }
  wake(b) { if (b.asleep) { b.asleep = false; b.still = 0; } this.towers[b.tower].moved = true; }
  /** A push at a place: what stands there flies. */
  hit(x, y, z, r, vx, vz, up = 4) {
    let n = 0;
    for (const b of this.blocks) {
      const dx = b.x - x, dy = b.y - y, dz = b.z - z, d = Math.hypot(dx, dy, dz);
      if (b.back || d > r + HALF) continue;
      const k = 3.5 * (1 - d / (r + HALF + 1)); this.wake(b); n++;
      b.vx += vx + (dx / (d || 1)) * k; b.vz += vz + (dz / (d || 1)) * k; b.vy += up * (0.6 + 0.4 * ((n * 7) % 5) / 5); b.wx += b.vz * 0.7; b.wz -= b.vx * 0.7;
    }
    for (const o of this.balls) { const d = Math.hypot(o.x - x, o.z - z); if (d < r + BALL && Math.abs(o.y - y) < r + BALL) { o.vx += vx + ((o.x - x) / (d || 1)) * 3; o.vz += vz + ((o.z - z) / (d || 1)) * 3; o.vy += up * 0.7; n++; } }
    if (n) this.emit("knock", x, y, z, 0, n);
    return n;
  }
  /** His finger has a block or a ball: it goes where the finger is, and keeps the way it was going when he lets go. */
  carry(o, x, y, z, dt) {
    if (o.tower !== undefined) this.wake(o);
    o.held = true; o.back = null;
    const k = 1 / Math.max(dt, 1 / 60); o.vx = clamp((x - o.x) * k, -14, 14); o.vy = clamp((y - o.y) * k, -8, 12); o.vz = clamp((z - o.z) * k, -14, 14);
    o.x = x; o.y = Math.max(o.tower === undefined ? BALL : HALF, y); o.z = z;
  }
  let(o) { o.held = false; if (o.tower !== undefined) { o.wx = o.vz * 0.5; o.wz = -o.vx * 0.5; } }
  /** What a block at this place would come to lie on. */
  support(b) {
    let y = rampAt(b.x, b.z);
    for (const o of this.blocks) if (o !== b && !o.held && !o.back && o.y < b.y - HALF * 0.6 && Math.abs(o.x - b.x) < HALF * 1.7 && Math.abs(o.z - b.z) < HALF * 1.7) y = Math.max(y, o.y + HALF);
    return y + HALF;
  }
  step(dt, bodies = []) {
    this.time += dt;
    const n = Math.max(1, Math.ceil(dt / (1 / 60)));
    for (let i = 0; i < n; i++) this.tick(dt / n, bodies);
    this.rebuild(dt, bodies); this.gather(dt, bodies);
    const out = this.events; this.events = []; return out;
  }
  tick(dt, bodies) {
    const { blocks, balls } = this; let loose = false;
    // The robots push what they run into.
    for (const who of bodies) {
      const fast = Math.hypot(who.vx, who.vz);
      for (const b of blocks) {
        if (b.back || b.held) continue;
        const dx = b.x - who.x, dz = b.z - who.z, d = Math.hypot(dx, dz), reach = who.r + HALF;
        if (d >= reach || b.y - HALF > who.y + who.top || b.y + HALF < who.y + 0.15) continue;
        const nx = dx / (d || 1), nz = dz / (d || 1), into = who.vx * nx + who.vz * nz;
        if (into > 1.2) {
          if (b.asleep) this.emit("knock", b.x, b.y, b.z, 0, 1);
          this.wake(b); b.vx = who.vx * 0.9 + nx * into * 0.7; b.vz = who.vz * 0.9 + nz * into * 0.7; b.vy = Math.max(b.vy, 2 + fast * 0.55); b.wx = b.vz * 0.9; b.wz = -b.vx * 0.9;
        } else { this.wake(b); b.x = who.x + nx * reach; b.z = who.z + nz * reach; b.vx = nx * 1.5; b.vz = nz * 1.5; }
      }
      for (const o of balls) {
        if (o.held) continue;
        const dx = o.x - who.x, dz = o.z - who.z, d = Math.hypot(dx, dz), reach = who.r + BALL;
        if (d >= reach || o.y - BALL > who.y + who.top || o.y + BALL < who.y) continue;
        const nx = dx / (d || 1), nz = dz / (d || 1), into = who.vx * nx + who.vz * nz;
        o.x = who.x + nx * reach; o.z = who.z + nz * reach;
        if (into > 0.3) { o.vx = nx * into * 1.5 + who.vx * 0.2; o.vz = nz * into * 1.5 + who.vz * 0.2; if (into > 2) { o.vy = Math.max(o.vy, into * 0.8); this.emit("bonk", o.x, o.y, o.z, balls.indexOf(o), into); } }
      }
    }
    // Blocks.
    for (const b of blocks) {
      if (b.asleep || b.held || b.back) continue;
      loose = true;
      b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.rz += b.wz * dt;
      const d = Math.hypot(b.x, b.z); if (d > FIELD) { b.x *= FIELD / d; b.z *= FIELD / d; b.vx *= -0.3; b.vz *= -0.3; }
      const under = this.support(b);
      if (b.y <= under) {
        const hard = -b.vy; b.y = under; b.vy = hard > 3 ? hard * 0.28 : 0;
        if (hard > 6) this.emit("thud", b.x, b.y, b.z, 0, hard);
        const drag = Math.exp(-dt * 9); b.vx *= drag; b.vz *= drag; b.wx *= drag; b.wz *= drag;
        // On the floor a block rolls onto a flat side.
        const k = Math.min(1, dt * 9); b.rx += (flat(b.rx) - b.rx) * k; b.rz += (flat(b.rz) - b.rz) * k;
        b.still = Math.hypot(b.vx, b.vz, b.vy) < 0.5 ? b.still + dt : 0;
        if (b.still > 0.25) { b.asleep = true; b.vx = b.vy = b.vz = b.wx = b.wz = 0; b.rx = flat(b.rx); b.rz = flat(b.rz); }
      }
    }
    // Blocks side by side do not go into each other.
    if (loose) for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i], b = blocks[j]; if ((a.asleep && b.asleep) || a.back || b.back || a.held || b.held) continue;
      const dx = b.x - a.x, dz = b.z - a.z, ox = HALF * 2 - Math.abs(dx), oz = HALF * 2 - Math.abs(dz), oy = HALF * 2 - Math.abs(b.y - a.y);
      if (ox <= 0 || oz <= 0 || oy <= HALF * 0.5) continue;
      const x = ox < oz, push = (x ? ox : oz) * (x ? Math.sign(dx) || 1 : Math.sign(dz) || 1), k = x ? "x" : "z", v = x ? "vx" : "vz";
      const wa = a.asleep && !b.asleep ? 0 : b.asleep && !a.asleep ? 1 : 0.5;
      // A fast one wakes the one it runs into.
      if (a.asleep && Math.hypot(b.vx, b.vz) > 2) { this.wake(a); a[v] += b[v] * 0.6; b[v] *= 0.6; }
      else if (b.asleep && Math.hypot(a.vx, a.vz) > 2) { this.wake(b); b[v] += a[v] * 0.6; a[v] *= 0.6; }
      else { const m = (a[v] + b[v]) / 2; if ((b[v] - a[v]) * Math.sign(push) < 0) { if (!a.asleep) a[v] = m; if (!b.asleep) b[v] = m; } }
      a[k] -= push * wa; b[k] += push * (1 - wa);
    }
    // Whatever lost what it lay on comes down.
    if (loose || blocks.some((b) => b.held)) for (const b of blocks) if (b.asleep && b.y > HALF + 0.05 && b.y - this.support(b) > 0.1) this.wake(b);
    this.roll(dt);
  }
  roll(dt) {
    const { balls, blocks } = this;
    for (const [i, o] of balls.entries()) {
      if (o.held) continue;
      o.vy -= G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const under = rampAt(o.x, o.z) + BALL;
      if (o.y <= under) {
        const hard = -o.vy; o.y = under; o.vy = hard > 2.5 ? hard * 0.62 : 0; if (hard > 5) this.emit("bonk", o.x, o.y, o.z, i, hard);
        const wet = Math.hypot(o.x - POND[0], o.z - POND[1]) < POND[2], drag = Math.exp(-dt * (wet ? 3 : 0.55)); o.vx *= drag; o.vz *= drag; if (wet && hard > 3) this.emit("splash", o.x, 0, o.z, i, hard);
        // Down the slope.
        for (const [rx, rz, yaw] of RAMPS) if (under > BALL + 0.02 && Math.hypot(o.x - rx, o.z - rz) < 3.4) { o.vx -= Math.sin(yaw) * G * 0.3 * dt; o.vz -= Math.cos(yaw) * G * 0.3 * dt; }
        if (Math.hypot(o.vx, o.vz) < 0.06) o.vx = o.vz = 0;
      }
      const d = Math.hypot(o.x, o.z), most = FIELD - BALL + 0.4;
      if (d > most) { const nx = o.x / d, nz = o.z / d, out = o.vx * nx + o.vz * nz; o.x = nx * most; o.z = nz * most; if (out > 0) { o.vx -= nx * out * 1.7; o.vz -= nz * out * 1.7; if (out > 2) this.emit("boing", o.x, o.y, o.z, i, out); } }
      for (const p of balls) {
        if (p === o || p.held) continue;
        const dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z, l = Math.hypot(dx, dy, dz);
        if (l >= BALL * 2 || !l) continue;
        const nx = dx / l, ny = dy / l, nz = dz / l, gap = (BALL * 2 - l) / 2, v = (o.vx - p.vx) * nx + (o.vy - p.vy) * ny + (o.vz - p.vz) * nz;
        o.x -= nx * gap; o.z -= nz * gap; p.x += nx * gap; p.z += nz * gap;
        if (v > 0) { o.vx -= nx * v; o.vz -= nz * v; p.vx += nx * v; p.vz += nz * v; if (v > 2) this.emit("bonk", o.x, o.y, o.z, i, v); }
      }
      const fast = Math.hypot(o.vx, o.vz);
      if (fast > 1.5) for (const b of blocks) if (!b.back && !b.held && Math.abs(b.y - o.y) < BALL + HALF && Math.hypot(b.x - o.x, b.z - o.z) < BALL + HALF * 0.8) {
        if (b.asleep) this.emit("knock", b.x, b.y, b.z, 0, 1);
        this.wake(b); b.vx = o.vx * 0.9; b.vz = o.vz * 0.9; b.vy = 1.5 + fast * 0.3; b.wx = b.vz; b.wz = -b.vx; o.vx *= 0.82; o.vz *= 0.82;
      }
    }
  }
  /** A tower that was knocked about builds itself again once nobody is near and everything has lain still. */
  rebuild(dt, bodies) {
    for (const [t, tower] of this.towers.entries()) {
      if (tower.building !== undefined) {
        tower.building += dt; let done = true;
        for (const [i, b] of tower.blocks.entries()) {
          if (!b.back) continue;
          const u = clamp((tower.building - i * 0.22) / 0.6, 0, 1), k = u * u * (3 - 2 * u), [x, y, z] = b.back, [hx, hy, hz] = b.home;
          b.x = x + (hx - x) * k; b.z = z + (hz - z) * k; b.y = y + (hy - y) * k + Math.sin(Math.PI * u) * 2.4; b.rx = b.turn[0] * (1 - k); b.rz = b.turn[1] * (1 - k); b.ry = b.turn[2] * (1 - k);
          if (u < 1) done = false; else { b.back = null; b.asleep = true; this.emit("set", b.x, b.y, b.z, i); }
        }
        if (done) { delete tower.building; tower.moved = false; tower.away = 0; this.emit("built", tower.x, 2, tower.z, t); }
        continue;
      }
      if (!tower.moved) continue;
      const near = bodies.some((w) => Math.hypot(w.x - tower.x, w.z - tower.z) < 6.5) || tower.blocks.some((b) => b.held || !b.asleep);
      tower.away = near ? 0 : tower.away + dt;
      if (tower.away > 5) this.build(t);
    }
  }
  build(t) {
    const tower = this.towers[t]; tower.building = 0;
    for (const b of tower.blocks) { b.back = [b.x, b.y, b.z]; b.turn = [b.rx, b.rz, b.ry]; b.asleep = false; b.vx = b.vy = b.vz = b.wx = b.wz = 0; }
    this.emit("rebuild", tower.x, 2, tower.z, t);
  }
  gather(dt, bodies) {
    for (const c of this.cars) {
      const on = bodies.some((w) => w.y < 2.2 && Math.hypot(w.x - c.x, w.z - c.z) < w.r + 0.6);
      if (on) { if (!c.down) { c.down = true; this.emit("squash", c.x, 0.5, c.z, this.cars.indexOf(c)); } c.flat = 2.6; } else if (c.down && (c.flat -= dt) <= 0) { c.down = false; this.emit("pop", c.x, 0.5, c.z, this.cars.indexOf(c)); }
      // A spring: flat at once, and up again with a wobble.
      const to = c.down ? 0.34 : 1; c.v += ((to - c.squash) * (c.down ? 420 : 170) - c.v * (c.down ? 30 : 9)) * dt; c.squash += c.v * dt;
    }
    for (const [i, s] of this.stars.entries()) {
      if (s.got) continue;
      if (!bodies.some((w) => Math.hypot(w.x - s.x, w.z - s.z) < w.r + 0.9 && s.y < w.y + w.top + 0.9 && s.y > w.y - 0.9)) continue;
      s.got = true; this.emit("star", s.x, s.y, s.z, i, this.stars.filter((o) => o.got).length);
      if (this.stars.every((o) => o.got)) this.fresh = 2.2;
    }
    if (this.fresh > 0 && (this.fresh -= dt) <= 0) { for (const s of this.stars) s.got = false; this.emit("fresh", 0, HANG, 0, 0); }
  }
  /** What to keep for the next time. */
  saved() { return { got: this.stars.flatMap((s, i) => (s.got ? [i] : [])) }; }
}
