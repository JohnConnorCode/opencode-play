/* The marble run's garden, standing: the land of marbles-land.js under a sky that goes through the day, and what moves in it by itself
   (a boat, the windmill's sails, clouds, balloons, a kite, a bird). Each of them also answers a finger. */
import { Group, Mesh, Object3D, Vector3 } from "../engine/three.js";
import { bake, prebake } from "../engine/forge.js";
import { Spring, clamp } from "../engine/move.js";
import { stand } from "../engine/scenery.js";
import { Sky, byHour } from "../engine/sky.js";
import { Flock } from "../engine/many.js";
import { Rig } from "../engine/rig.js";
import { bird } from "../engine/life.js";
import { CUP } from "./marbles-run.js";
import { MILL, PERCHES, ROUND } from "./marbles-land.js";

const LAND = new URL("./marbles-land.js", import.meta.url).href, { sin, cos, PI } = Math, V = (...a) => new Vector3(...a);
// Morning, noon, evening, night: each star brings the next.
const DAY = [8, 13, 17.5, 22].map(byHour);
const CLOUDS = [[-15, 6.4, -31, 2.1], [7, 8.2, -34, 2.5], [21, 6.9, -29, 1.7]];

// The worker prepares the play area first. The flower beds and hills can finish as he plays.
const GARDEN = new URL("./marbles-garden.js", import.meta.url).href;
export const early = () => Promise.all([prebake(LAND, "country", CUP), prebake(GARDEN, "garden")]);

/** hour: how many stars the run has had. Gives { group, sky, round, light, step, cup, hour(n, now), toys() }, ready for stage.show(). */
export async function garden(stage, bits, sing, hour = 0) {
  const shapes = await bake(LAND, "country", CUP), group = new Group(), S = stage.paint.solid;
  stand(stage, shapes, group);
  const put = (geometry, cast = false) => { const m = new Mesh(geometry, S); m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };
  const boat = put(shapes.boat), sails = new Group(), balloons = put(shapes.balloons), kite = put(shapes.kite), cup = put(shapes.cup);
  cup.position.set(...CUP);
  sails.position.set(MILL.at[0], MILL.at[1] + 3.62 * MILL.size, MILL.at[2] + 1.3 * MILL.size); sails.scale.setScalar(MILL.size);

  // Three clouds of one shape.
  const puffs = CLOUDS.map(([x, y, z, size]) => { const o = new Object3D(); o.position.set(x, y, z); o.scale.setScalar(size); group.add(o); return o; });
  const clouds = new Flock(shapes.cloud, S, puffs, group); clouds.userData.name = "Cloud"; clouds.castShadow = false; group.add(clouds);

  // A bird that goes from perch to perch.
  const rig = new Rig(bird.spec(), stage.paint); rig.group.scale.setScalar(2.3); group.add(rig.group);
  const live = bird.live(rig, { play: (n, how) => sing(n, how), puff() {}, calm: stage.calm });
  let perch = 0, rest = 3, awake = 1;
  rig.group.position.set(...PERCHES[0]);
  const fly = () => { const from = rig.group.position.clone(); perch = (perch + 1) % PERCHES.length; rig.rest(false); live.fly(from, PERCHES[perch], 2.4); rest = 6; awake = 1.5; };

  const sky = new Sky(stage, group, DAY[hour % 4], { from: -12, to: 14, sun: [0.2, 0.09], both: true });
  const lift = new Spring(0, 0.8, 0.2), tug = new Spring(0, 1.4, 0.12), rock = new Spring(0, 1.2, 0.15), gust = new Spring(0, 0.6, 0.4), drift = CLOUDS.map(() => new Spring(0, 1, 0.3));
  let time = 0, turned = 0, size = "", settle = 0;
  const step = (dt, t) => {
    time = t;
    const screen = `${stage.wide} ${stage.high}`;
    if (screen !== size) { size = screen; settle = 1.2; }
    if (settle > 0) { settle -= dt; sky.place(); } // The camera glides to where it stands: the sun goes with it until it is there.
    puffs.forEach((o, j) => { o.position.x = CLOUDS[j][0] + drift[j].step(dt) + sin(t * 0.03 + j * 2) * 6; o.scale.y = o.scale.x * (1 + 0.03 * sin(t * 0.7 + j)); });
    clouds.follow();
    const way = cos(t * 0.04 + 1);
    boat.position.set(sin(t * 0.04 + 1) * 17, sin(t * 1.3) * 0.08, -18.5);
    turned += (clamp(way * 5, -1, 1) * PI / 2 - turned) * Math.min(1, dt * 1.5); boat.rotation.set(0, turned, sin(t * 1.1) * 0.05 + rock.step(dt));
    sails.rotation.z -= dt * (0.55 + Math.abs(gust.step(dt)));
    balloons.position.set(sin(t * 0.13) * 1.1, sin(t * 0.6) * 0.18 + lift.step(dt), 0);
    kite.position.set(4 + sin(t * 0.7) * 0.5, 7 + sin(t * 1.1) * 0.25, -8); kite.rotation.z = sin(t * 0.9) * 0.22 + tug.step(dt);
    if (!live.flying && (rest -= dt) <= 0 && !stage.calm) fly();
    // Sitting a while it is drawn as one piece; it has its wings again when it flies or is touched.
    if (live.flying) awake = 1.5;
    if ((awake -= dt) > 0) live.step(dt, 1); else rig.rest(true);
  };
  const day = (d) => ({ ...d.light, shade: 10 });
  const world = {
    group, step, cup, sky, round: ROUND, light: day(DAY[hour % 4]),
    async plant() {
      const landscape = await bake(GARDEN, "garden");
      if (stage.place !== world) return;
      const beds = stand(stage, landscape);
      const blades = new Mesh(landscape.sails, S); blades.receiveShadow = true; sails.add(blades);
      beds.add(sails); group.add(beds);
      if (!stage.calm) stage.film.play(0.35, (k) => { beds.position.y = -1.6 * (1 - k); });
    },
    hour(n, now) {
      const d = DAY[n % 4];
      if (d === sky.day) return;
      sky.to(d); world.light = day(d); stage.tone(d.light, now ? 0.05 : 2.5);
    },
    toys: () => [
      ...[[-6.6, 7.4, -23], [5.6, 6.2, -27]].map(([x, y, z]) => ({ at: () => V(x + balloons.position.x, y + balloons.position.y, z), r: 1.4, tap: () => { lift.kick(3); sing("puff", { gain: 0.5 }); } })),
      { at: () => kite.position, r: 0.8, tap: () => { tug.kick(5); sing("flutter", { gain: 0.5 }); } },
      { at: () => rig.group.position, r: 0.7, tap: () => { live.touch(); fly(); sing("peep", { gain: 0.5 }); bits.spark(rig.group.position.clone(), 5); } },
      { at: () => boat.position.clone().setY(1), r: 1.6, tap: () => { rock.kick(1.6); gust.kick(2); sing("toot", { gain: 0.4 }); } },
      ...puffs.map((o, j) => ({ at: () => o.position.clone().setY(o.position.y + 0.6), r: 2, tap: () => { drift[j].kick(5); sing("puff", { gain: 0.5 }); } })),
    ],
  };
  return world;
}
