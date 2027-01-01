/* The trip. After a job in the workshop the next box holds somebody from the next place (places/guests.js): a crab, a penguin, a baby dinosaur, somebody from the moon. It looks out, hops down and runs off through the door to the gate, and the robot drives after it. So he gets out without having to look for the way.
   Sounds: creak, pop, slide, and the two of each guest: one when it looks out, one when it runs. */
import { Group, Vector3 } from "../engine/three.js";
import { clamp, ease, mix } from "../engine/move.js";
import { guest } from "../places/guests.js";

/** to: which place is next. box: where the box stands, its world place. go(): from here on the robot drives by himself. */
export default async function trip(w, { to, box, gate, go }) {
  const { app, place, front, body } = w, { sound } = app, g = new Group(), lie = new Group(), who = await w.race(guest(to, app.stage.paint.solid)), big = who.big * (w.tall() ? 0.82 : 1); lie.add(who.group);
  const P = (x, z) => front.localToWorld(new Vector3(x, 0, z)), tall = w.tall(), was = w.view;
  g.add(lie); g.position.copy(box).setY(0.1); if (tall) g.position.add(P(0.45, 0)); g.rotation.y = front.rotation.y; g.scale.setScalar(0.01); place.group.add(g);
  // Everything it runs past is in the picture: the box, his feet, the door.
  w.view = () => ({ see: [[-1.95, 0, -1, 1.95, w.high(5.5), 1.2], tall ? [-1.7, 0, 3.6, 3, 1.6, 4.9] : [-3.9, 0, 1.2, 3.6, 2, 2.9]], pitch: tall ? 0.24 : 0.14 });
  try {
    sound.play("creak"); body.look(() => g.position); await w.wait(0.35); sound.play("pop"); sound.play(who.sounds[0]);
    await w.play(0.45, (t) => { g.scale.setScalar(big * mix(0.3, 1, ease.back(t))); g.position.y = mix(0.1, 0.78, ease.back(t)); who.move((t * 1.5) % 1); }, (t) => t);
    sound.say("Let's drive!"); await w.play(1.3, (t) => who.move((t * 2) % 1), (t) => t);
    // Down onto the floor, round in front of him, past his side, out of the door and to the gate.
    const z = tall ? 3.3 : 2.9, way = [P(tall ? -0.6 : -2.2, z), P(2.2, z), P(2.75, 0), P(2.45, -5), gate.position.clone().setY(0)], from = g.position.clone();
    await w.play(0.35, (t) => { g.position.lerpVectors(from, way[0], t); g.position.y = mix(from.y, 0, t * t) + Math.sin(Math.PI * t) * 0.7; }, (t) => t); sound.play(who.sounds[1], { gain: 0.7 });
    let yaw = g.rotation.y, gone = 0, left = false; const turn = (to_, k) => { yaw += Math.atan2(Math.sin(to_ - yaw), Math.cos(to_ - yaw)) * k; };
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1], b = way[i], long = a.distanceTo(b), slide = who.slide && i > 1, speed = slide ? 7.5 : 4.6, last = i === way.length - 1; if (i === 2 && who.slide) sound.play("slide");
      if (i === 2) { left = true; go(); } // He is on his way: Gus folds up and comes after it.
      let k0 = 0; await w.play(long / speed, (t) => {
        gone += (t - k0) * long; k0 = t; g.position.lerpVectors(a, b, t); turn(Math.atan2(b.x - a.x, b.z - a.z) + (who.side ? Math.PI / 2 : 0), 0.2); g.rotation.y = yaw;
        const tip = slide ? clamp(i > 2 ? 1 : t * 4) : 0; g.position.y = (1 - tip) * Math.abs(Math.sin(gone * 2.7)) * 0.32 + tip * 0.45; lie.rotation.set(tip * 1.45, 0, (1 - tip) * Math.sin(gone * 2.7) * 0.16); who.move((gone * 0.35) % 1);
        if (last) { const s = clamp((1 - t) * 5); g.scale.setScalar(big * Math.max(0.01, s)); }
      }, (t) => t);
      if (i === 2) w.view = was;
    }
    if (!left) go(); gate.open?.();
  } finally { w.view = was; g.removeFromParent(); g.traverse((o) => o.geometry?.dispose()); body.look(null); }
}
