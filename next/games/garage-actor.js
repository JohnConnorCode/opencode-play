/* One robot on the garage's play field. The one he leads is pulled at with his hands and drives where he points; the other one keeps him company:
   it follows, throws him a ball, squirts him, digs. Both jump: off the ramps, and up to the stars. */
import { Color, Mesh, Vector3 } from "../engine/three.js";
import { Robot } from "../engine/robot.js";
import { Body } from "../engine/body.js";
import { Hands } from "../engine/hands.js";
import { Drive, Way } from "../engine/drive.js";
import { chest } from "../engine/goal.js";
import { clamp, ease, mix } from "../engine/move.js";
import { ROBOTS } from "../robots/all.js";
import { bake } from "../engine/forge.js";
import { extras } from "../robots/extras.js";
import { FIELD, SAND, rampAt } from "./garage-rules.js";
import { WORLD } from "./garage-world.js";

// Standing while the two play: only arms (and his head) are their own parts, the rest is one piece.
const ARMS = (n) => /^(shoulder|elbow|hand|fingers|thumb|swing)/.test(n), FACE = (n) => /^(shoulder|elbow|hand|fingers|thumb|swing|head|eye|jaw)/.test(n);
const NONE = () => false, WATER = new Color("#7fd0f5"), V = new Vector3(), UP = new Vector3(0, 1, 0), turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export async function actor({ app, group, world, bits, later, quietly, ball }, id, x, z, yaw, standing = false) {
  const { stage, sound, keep, film } = app, [file, light] = await Promise.all([ROBOTS[id](), bake(WORLD, "thin", id)]), spec = Object.assign(file.default, { wear: file.wear });
  const robot = new Robot(spec, stage.paint), body = new Body(robot, film), gear = extras(app, robot);
  for (const [name, o] of Object.entries(robot.nodes)) if (o.body && light[name]) { if (o.body.geometry !== light[name]) o.body.geometry.dispose(); o.body.geometry = light[name]; }
  const wheels = Object.keys(spec.nodes).filter((n) => spec.nodes[n].wheel && robot.nodes[n]);
  robot.group.position.set(x, 0, z); robot.group.rotation.y = yaw; group.add(robot.group);
  const unfold = (u) => { for (const [i, p] of spec.pulls.entries()) robot.t[p] = clamp(u * 1.5 - i * 0.16); };
  if (standing) unfold(1);
  gear.wear(); chest(robot, Math.min(3, keep.stars(id)), stage.paint.solid); robot.shape();
  const own = new Way({ x, z, yaw, size: FIELD, grip: 1 }), place = { group, floor: { size: FIELD, high: (a, b) => world.floor(a, b), grip: 1, mark: "#b98a5c", dust: "#ecd9b4" }, toys: [] };
  const a = {
    id, name: robot.group.userData.name, robot, body, gear, tricks: file.tricks || {}, hands: null, drive: null, state: "with", playing: false, air: 0, flying: false, u: standing ? 1 : 0, want: standing ? 1 : 0, play: 0, rest: 0, cool: 4, was: rampAt(x, z),
    get way() { return this.drive ? this.drive.way : own; },
    lead(on) {
      robot.rest(false); body.stop(); this.playing = false; this.state = "with";
      robot.group.position.set(own.x, rampAt(own.x, own.z), own.z); robot.group.rotation.set(0, own.yaw, 0);
      this.hands = new Hands(app, robot, body, on); this.hands.all = true; this.hands.eager = true;
      this.drive = new Drive(app, robot, { place, bits, free: () => robot.whole === 0 });
      this.drive.flag.userData.deaf = true; // The ring where he is going is no thing of its own.
    },
    unlead() {
      const w = this.drive.way; Object.assign(own, { x: w.x, z: w.z, yaw: w.yaw, v: 0, side: 0, goal: null });
      this.hands.close(); this.drive.close(); this.hands = this.drive = null; body.stop(); body.look(null);
      this.u = this.want = robot.whole > 0.5 ? 1 : 0; unfold(this.u); this.cool = 5;
    },
    /** Up into the air: off a ramp, or a great hop from where he stands. */
    launch(vy, from = robot.group.position.y) {
      robot.rest(false); this.flying = true; this.vy = vy; this.h = from; this.t = 0; this.long = (vy + Math.sqrt(vy * vy + 32 * Math.max(0, from))) / 16; this.speed = this.way.v; this.air = 0.001;
      sound.play("whoosh", { gain: 0.7 }); bits.puff(robot.group.position.clone(), 8, { wide: 2 });
    },
    fly(dt) {
      if (!this.flying) return;
      this.t += dt; this.vy -= 16 * dt; this.h += this.vy * dt; const floor = robot.group.position.y;
      if (this.h <= floor && this.vy < 0) {
        this.flying = false; this.air = 0; body.aloft = null; body.air = 0; robot.air = 0; robot.flip = 0;
        body.squat.kick(2.6); stage.jolt(0.7); sound.play("thud", { gain: 0.7 }); sound.play("boing", { gain: 0.35, rate: 0.7 }); bits.puff(V.set(this.way.x, floor + 0.1, this.way.z).clone(), 14, { wide: 3 });
        world.hit(this.way.x, 0.8, this.way.z, 3, 0, 0, 5);
        return;
      }
      this.air = Math.max(0.001, this.h - floor); body.aloft = this.air;
      // A long flight off a ramp goes head over heels once.
      if (robot.whole < 0.1 && this.long > 1.3) robot.flip = Math.PI * 2 * ease.inOut(clamp((this.t - 0.1) / (this.long - 0.25)));
    },
    /** What the blocks and balls feel of him. */
    body_() {
      const w = this.way, tall = robot.whole > 0.5;
      return { x: w.x, z: w.z, y: robot.group.position.y + this.air, top: tall ? 5.4 : 2.2, r: tall ? 1.6 : 1.8, vx: Math.sin(w.yaw) * w.v, vz: Math.cos(w.yaw) * w.v };
    },
    fold() { if (this.want) { this.want = 0; sound.play("clank", { gain: 0.5 }); body.stop(); } },
    stand() { if (!this.want) { this.want = 1; sound.play("clank", { gain: 0.5 }); robot.rest(false); } },
    to(x, z) { own.to(x, z); },
    /** Straight in or out of the garage door. */
    async slide([x, z], yaw, seconds, wait) {
      const from = [own.x, own.z]; own.goal = null; own.yaw = yaw;
      await film.play(seconds, (t) => { own.x = mix(from[0], x, t); own.z = mix(from[1], z, t); own.v = Math.hypot(x - from[0], z - from[1]) / seconds; });
      own.v = 0; await wait(0.05);
    },
    step(dt, time, { leader, still, other } = {}) {
      const w = this.way, g = robot.group;
      if (this.drive) {
        if (this.flying) w.v = this.speed; this.drive.step(dt, time);
        // Standing, a finger on his body turns him (hands.js); otherwise he faces the way he drives. As a truck a pull drives him, so no part of him is taken.
        if (robot.whole === 1) w.yaw = this.hands.yaw; else { this.hands.yaw = w.yaw; this.hands.spin = 0; this.hands.to = null; }
        this.hands.off = robot.whole === 0;
      } else {
        this.company(dt, leader, still);
        if (this.state === "with" || this.state === "coming" || this.state === "going") {
          if (own.goal) for (let i = 0; i < 2; i++) own.step(dt / 2); else if (this.state === "with") own.v *= Math.exp(-dt * 6);
          own.arrived = false;
          g.position.set(own.x, world.floor(own.x, own.z), own.z); g.rotation.set(0, own.yaw, 0);
          if (robot.whole < 0.02) for (const n of wheels) { robot.nodes[n].spin += (own.v * dt) / 0.4; if (spec.nodes[n].steer) robot.nodes[n].pose.setFromAxisAngle(UP, own.steer); }
        }
        if (this.u !== this.want) { this.u = clamp(this.u + Math.sign(this.want - this.u) * dt * 1.3); unfold(this.u); if (this.u === this.want) { sound.play("lock", { gain: 0.4 }); if (this.want) body.squat.kick(1.6); } }
      }
      // Ramps: off the high end he flies.
      const now = rampAt(w.x, w.z);
      if (!this.flying) {
        if (this.was > 0.75 && now < 0.05 && Math.abs(w.v) > 2) this.launch(7.6 + Math.abs(w.v) * 0.7, this.was);
        else if (now - this.was > 0.55) this.launch(8, this.was); // Into a high side: he hops up onto it, so he is never stuck there.
      }
      this.was = rampAt(w.x, w.z);
      this.fly(dt);
      body.step(dt, time);
      this.hands?.step(dt, time);
      // While he only drives, or waits as a truck, he is drawn as one piece and his wheels. Two standing robots would be too much to draw:
      // the friend's legs and body are one piece whenever he stands, and his own too while the friend is up and he does nothing himself.
      const truck = robot.whole === 0 && !this.flying && !body.busy && !this.hands?.busy && !(this.hands && app.touch.held);
      const up = robot.whole === 1 && !this.flying && !this.hands?.busy && (this.hands ? !!other && other.robot.whole > 0 && !app.touch.held && !this.trick : true);
      this.rest = truck ? this.rest + dt : 0; if (!body.busy) this.trick = false;
      const changing = !!other && other.u !== other.want; // While the friend changes, every part of the friend is drawn: he is one piece, all of him.
      if (up) body.squat.set(0);
      robot.rest(up || this.rest > (this.hands ? 0.3 : 0), up ? (!this.hands ? ARMS : changing ? NONE : FACE) : undefined);
    },
    company(dt, leader, still) {
      if (this.state !== "with" || !leader) return;
      const l = leader.way, dx = l.x - own.x, dz = l.z - own.z, d = Math.hypot(dx, dz);
      if (this.playing) return;
      this.cool -= dt;
      if (d > 9.5) {
        if (robot.whole > 0.01) return this.fold();
        own.to(l.x - Math.sin(l.yaw) * 6 + Math.cos(l.yaw) * 3, l.z - Math.cos(l.yaw) * 6 - Math.sin(l.yaw) * 3);
      } else if (d < 4.6) {
        if (robot.whole > 0.01) return;
        own.to(own.x - (dx / (d || 1)) * 4, own.z - (dz / (d || 1)) * 4);
      } else {
        own.goal = null;
        if (still > 2.5 && this.cool < 0 && Math.abs(own.v) < 0.3 && !leader.body.busy && !leader.flying && !app.touch.held) quietly(this.game(leader));
      }
    },
    /** Turn to him, stand up, play, and fold up again. */
    async game(leader) {
      this.playing = true; this.cool = 9; const kind = ["catch", "squirt", "dig"][this.play++ % 3], l = leader.way;
      const yaw = own.yaw, turn = turned(Math.atan2(l.x - own.x, l.z - own.z) - yaw);
      await film.play(0.5, (t) => { own.yaw = yaw + turn * ease.inOut(t); });
      if (!this.playing) return; // He took this one in the meantime, or sent it home.
      this.stand(); await later(1.1);
      if (!this.playing) return;
      const mine = () => V.set(own.x, robot.group.position.y + 3.4, own.z).clone(), his = () => V.set(l.x, leader.robot.group.position.y + (leader.robot.whole > 0.5 ? 3.8 : 2.2), l.z).clone();
      if (kind === "catch") {
        const toy = new Mesh(ball, stage.paint.solid); toy.scale.setScalar(0.55); toy.userData.name = "Ball"; toy.userData.deaf = true; group.add(toy); toy.position.copy(mine());
        try {
          for (let i = 0; i < 4 && this.playing && this.state === "with"; i++) {
            const from = i % 2 ? his() : mine(), to = i % 2 ? mine() : his(), who = i % 2 ? this : leader;
            if (!(i % 2)) quietly(body.act("wave"));
            await film.play(0.95, (t) => { toy.position.lerpVectors(from, to, t); toy.position.y += Math.sin(Math.PI * t) * 3.2; toy.rotation.x += 0.12; }, (t) => t);
            sound.play("boing", { gain: 0.5, rate: 1 + i * 0.08 }); who.body.squat.kick(1.6); bits.spark(toy.position.clone(), 6, { fast: 2.4 });
          }
        } finally { toy.removeFromParent(); }
      } else if (kind === "squirt") {
        sound.play("spray", { gain: 0.6 }); quietly(body.act("wave"));
        for (let i = 0; i < 22 && this.playing; i++) {
          const from = mine(), to = his(), t = 0.6;
          bits.add({ kind: "drop", p: from, v: to.sub(from).divideScalar(t).add(V.set((i % 3) - 1, 7 * t, ((i * 7) % 3) - 1)), life: 1.6, pull: 14, big: 0.12, size: [1, 1.5, 1], c: WATER, floor: 0.1, splash: true });
          await later(0.06);
        }
        sound.play("splash", { gain: 0.6 }); if (leader.robot.whole > 0.9 && !leader.body.busy) quietly(leader.body.act("shiver")); else leader.body.squat.kick(2);
      } else {
        sound.play("dig", { gain: 0.6 }); quietly(body.act("dig"));
        for (let i = 0; i < 3 && this.playing; i++) {
          await later(0.55);
          sound.play("dig", { gain: 0.5, rate: 1 + i * 0.1 }); stage.jolt(0.25); bits.puff(V.set(own.x + Math.sin(own.yaw) * 2, 0.3, own.z + Math.cos(own.yaw) * 2).clone(), 9, { color: "#e6c079", size: 0.34, wide: 2 });
        }
        if (Math.hypot(own.x - SAND[0], own.z - SAND[1]) < SAND[2] + 1) bits.spark(V.set(SAND[0], 1, SAND[1]).clone(), 14, { fast: 4 });
      }
      await later(1.4); if (!this.playing) return; this.fold(); await later(0.9); this.playing = false;
    },
    close() {
      this.playing = false; if (this.hands) { this.hands.close(); this.drive.close(); this.hands = this.drive = null; }
      gear.close(); body.stop(); robot.rest(false); robot.group.removeFromParent();
      robot.group.traverse((o) => o.isMesh && o.geometry.dispose());
    },
  };
  return a;
}
