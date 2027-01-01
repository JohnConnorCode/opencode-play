/* Gus at home: he stands on the road before him and looks around. The road rolls under his feet when the world is turned: then he walks, and when it goes fast he runs.
   He greets, he is glad when he is touched, and when nothing happens for long he sits down and waits.
   Seen from here he needs fewer pieces than in his hall: crew.js makes them beside the page, and he comes as soon as they are there (gus.ready). */
import { Mesh, Vector3 } from "../engine/three.js";
import { clamp } from "../engine/move.js";
import { Robot } from "../engine/robot.js";
import { Body } from "../engine/body.js";
import { bake } from "../engine/forge.js";

const CAST = new Set(["body", "head", "kneeL", "kneeR"]); // Enough for his shadow.
const SIT = { legL: [84, 14, 8, 0], legR: [84, 14, 8, 0], armL: [30, 16, 0, 34], armR: [30, 16, 0, 34], lean: [-5, 0] };

export function buildGus(app, up) {
  const { stage, film, sound } = app, paint = stage.paint.solid; let robot = null, body = null, eyes = null, soles = [], size = 1; const where = new Vector3();
  const ready = bake(new URL("./crew.js", import.meta.url).href, "limbs", "gus").then(({ spec, ...shapes }) => {
    robot = new Robot(spec, stage.paint); for (const p of spec.pulls) robot.t[p] = 1; robot.shape();
    for (const [name, g] of Object.entries(shapes)) { const m = new Mesh(g, paint); m.castShadow = CAST.has(name); m.receiveShadow = true; (name === "eyes" ? robot.nodes.head : robot.nodes[name]).add(m); if (name === "eyes") eyes = m; }
    up.add(robot.group); soles = robot.feet.map((f) => f.r || 0); api.size(size); body = new Body(robot, film); body.landed = (hard) => { sound.play("stomp", { gain: Math.min(1, hard / 8) * 0.7 }); stage.jolt(hard * 0.08); };
  });
  let still = 0, sitting = false, next = 2, gaze = 0, turned = 0, pace = 0, phase = 0, side = 0;
  const rise = () => { if (sitting && body) { sitting = false; body.pose(); sound.play("servo", { gain: 0.4 }); } };
  const act = (name) => { rise(); still = 0; body?.act(name); };
  const api = {
    ready, get robot() { return robot; }, get body() { return body; },
    /** How big he stands here. His soles are as round as he is big. */
    size(k) { size = k; if (!robot) return; robot.group.scale.setScalar(k); robot.feet.forEach((f, i) => (f.r = soles[i] * k)); },
    get sitting() { return sitting; },
    greet() { act("wave"); },
    glad() { act("cheer"); sound.play("beep", { gain: 0.7 }); sound.play("servo", { gain: 0.5 }); },
    dance() { act("dance"); sound.play("yip", { gain: 0.6 }); },
    /** Something happens over there: he looks at it. */
    look(at, long = 2.5) { where.copy(at); gaze = long; still = 0; body?.look(where); },
    touched() { still = 0; rise(); },
    /** The road runs under him, so fast (to his right is +): he walks against it, and stays where he is. */
    road(v) { pace += (v - pace) * 0.25; },
    step(dt, time) {
      if (!body) return; still += dt; next -= dt;
      if (gaze > 0 && (gaze -= dt) <= 0) body.look(null);
      // He looks about: up at a bird, over to one side, at whoever stands before the screen.
      if (next < 0 && gaze <= 0) { next = 2.5 + Math.random() * 3; const p = [[-6, 3, 4], [6, 2, 4], [0, 3, 12], [-4, 7, -3], [5, 6, -2]][Math.floor(Math.random() * 5)]; up.getWorldPosition(where); where.set(where.x + p[0], p[1], where.z + p[2]); gaze = 1.6; body.look(where); turned = Math.atan2(p[0], 14) * 0.5; if (!sitting && !body.busy && Math.random() < 0.25) body.act(["nod", "wave", "muscles"][Math.floor(Math.random() * 3)]); }
      if (!sitting && still > 30 && !body.busy) { sitting = true; body.pose(SIT, { stiff: 0.45, calm: 0.85 }); sound.play("hiss", { gain: 0.3 }); }
      const fast = Math.abs(pace), go = fast > 0.5 && !(body.busy && fast < 2.5);
      if (go) {
        if (body.busy) body.stop(); rise(); still = 0; side = pace > 0 ? -1 : 1; const was = phase; phase += dt * (3.2 + Math.min(fast, 9) * 0.95); // One foot, the other foot.
        const k = Math.sin(phase), far = clamp(fast / 5, 0.35, 1), up = Math.max(0, Math.cos(phase)), low = Math.max(0, -Math.cos(phase));
        body.pose({ legL: [38 * k * far, 0, 74 * up * far], legR: [-38 * k * far, 0, 74 * low * far], armL: [-34 * k * far, 8, 0, 30 + 40 * far], armR: [34 * k * far, 8, 0, 30 + 40 * far], head: [0, 4], lean: [7 * far, 0] }, { stiff: 2.6, calm: 0.8 });
        if (Math.floor(phase / Math.PI) !== Math.floor(was / Math.PI)) sound.play("step", { gain: Math.min(0.32, 0.08 + fast * 0.03), rate: 0.9 + (Math.floor(phase / Math.PI) % 2) * 0.12 });
      } else if (side) { side = 0; body.pose(); }
      body.step(dt, time);
      robot.group.rotation.y += ((side ? side * 1.25 : sitting ? 0.45 : turned) - robot.group.rotation.y) * Math.min(1, dt * (side ? 9 : 3));
      robot.shape();
      robot.sit.position.y = robot.lift / size + robot.air;
      if (eyes) { const { eyeL, eyeR } = robot.nodes; eyes.position.copy(eyeL.position).add(eyeR.position).multiplyScalar(0.5); eyes.scale.y = eyeL.scale.y; }
    },
  };
  return api;
}
