/* The Body: a soft child doll as tall as the screen, that breathes, blinks, looks after his finger and giggles. He pulls its zip and it opens like a soft suit, and everything inside is there, large, and does what it does
   when touched. Open, the picture goes near by itself, and one part at a time comes forward; what lies behind a part comes out when he touches it. After a little free play something begins by itself, one thing at a time:
   feed it (and follow the food to the potty), make it run, blow out the candle, pull its hand, lay six bones, or a question for which three parts float out (body-rules.js, ladder `know`). Three finds are a star,
   and each star leaves something in its garden for good. BODY-LIST.md says what the old page did. */
import { Group, Mesh, Vector3 } from "../engine/three.js";
import { Rig } from "../engine/rig.js";
import { Bits } from "../engine/bits.js";
import { Carry, around } from "../engine/carry.js";
import { Goal } from "../engine/goal.js";
import { Sky, byHour } from "../engine/sky.js";
import { weld } from "../engine/weld.js";
import { Task, idle } from "../engine/task.js";
import { make } from "../engine/thing.js";
import { thing } from "../things/index.js";
import { Many } from "../engine/many.js";
import { cloud } from "../engine/life.js";
import { bake, prebake } from "../engine/forge.js";
import { stand } from "../engine/scenery.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Part, ball, coarse, plate, rect } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import * as D from "./body-doll.js";
import * as I from "./body-inside.js";
import * as W from "./body-world.js";
import { PARTS, QUESTIONS, pick, right } from "./body-rules.js";

const DOLL = new URL("./body-doll.js", import.meta.url).href, INSIDE = new URL("./body-inside.js", import.meta.url).href, WORLD = new URL("./body-world.js", import.meta.url).href;
const SHAPES = [[DOLL, "dollShapes"], [INSIDE, "insideShapes"], [WORLD, "gardenShapes"], [WORLD, "bonesShapes"]];
/* What each star leaves in the garden, and where it stands. "hat" goes on its head. */
const GIFTS = [["duck", [-2.05, 0, -0.7], 0.8], ["hat", null, 0.9], ["drum", [2.1, 0, -0.9], 0.8], ["cat", [-1.3, 0, -2.3], 1], ["kite", [2.5, 2.6, -3], 1], ["pup", [1.35, 0, -2.4], 1], ["plant", [-3.2, 0, -0.4], 1], ["yoyo", [2.9, 0, 0.4], 0.9],
  ["top", [-2.9, 0, 0.5], 0.9], ["rocket", [3.6, 0, -1.6], 1], ["bell", [-4.1, 0, 0.2], 0.9], ["frog", [4.2, 0, 0.3], 0.9]];
/* The parts he can take out, and how near a finger means each. Lungs, bones, muscles, nerves and eyes act where they are. */
const CARRIED = { brain: 0.42, heart: 0.24, liver: 0.33, stomach: 0.24, spleen: 0.17, pancreas: 0.2, kidneys: 0.2, intestines: 0.36, bladder: 0.19 };
const ZONES = { lungs: [[-0.48, 3.48, 0.35], [0.48, 3.48, 0.35]], nerves: [[-0.2, 3.95, 0.35]], bones: [[0.55, 1.83, 0.35]], muscles: [[-1.02, 3.32, 0.3], [1.02, 3.32, 0.3]], eyes: [[-0.3, 4.95, 0.86], [0.3, 4.95, 0.86]] };
/* The ways things run through it, in the doll's own measure. */
const WAY = {
  red: [[-0.4, 3.4, 0.45], [0.1, 3.14, 0.5], [0.15, 2.6, 0.42], [0.42, 1.8, 0.4], [0.43, 1.0, 0.32]], blue: [[0.43, 1.0, 0.32], [0.15, 1.9, 0.42], [-0.05, 2.7, 0.45], [0.08, 3.14, 0.55], [0.42, 3.45, 0.45]],
  head: [[0.1, 3.14, 0.5], [0, 3.9, 0.45], [0.18, 4.6, 0.55], [0.2, 5.4, 0.35]],
  swallow: [[0, 4.45, 0.85], [0, 4.0, 0.42], [0, 3.4, 0.45], [0.18, 2.86, 0.45], [0.36, 2.62, 0.4]],
  gut: [[0.36, 2.62, 0.4], [-0.1, 2.44, 0.45], [-0.3, 2.27, 0.42], [0.28, 2.18, 0.42], [-0.28, 2.08, 0.42], [0.22, 2.0, 0.42]],
  big: [[0.22, 2.0, 0.42], [-0.45, 1.98, 0.35], [-0.45, 2.32, 0.35], [0, 2.36, 0.5], [0.46, 2.36, 0.35], [0.42, 2.0, 0.35], [0.02, 1.8, 0.45]],
  out: [[0.02, 1.8, 0.45], [0.5, 1.45, 1.2], [1.1, 1.3, 1.2], [1.55, 0.35, 0.75]],
  toKidney: [[-0.1, 2.44, 0.45], [-0.56, 2.34, 0.2]], toKidney2: [[0.1, 2.3, 0.45], [0.56, 2.4, 0.2]], pee: [[-0.56, 2.3, 0.15], [-0.34, 2.05, 0.3], [-0.05, 1.93, 0.52]], pee2: [[0.56, 2.36, 0.15], [0.34, 2.1, 0.3], [0.05, 1.93, 0.52]],
  pour: [[0, 1.82, 0.55], [0.6, 1.5, 1.2], [1.2, 1.2, 1.2], [1.55, 0.35, 0.75]],
  liver: [[-0.33, 2.5, 0.3], [-0.2, 2.36, 0.45], [-0.05, 2.25, 0.45]], pancreas: [[0.2, 2.42, 0.3], [-0.05, 2.34, 0.42], [-0.1, 2.24, 0.45]], spleen: [[0.08, 3.14, 0.5], [0.4, 2.9, 0.2], [0.62, 2.66, 0.1]],
  eye: [[0.3, 4.95, 0.9], [0.18, 5.05, 0.6], [0.1, 5.35, 0.45], [0.2, 5.55, 0.3]], nerve: [[0, 5.3, 0.3], [0, 4.0, 0.5], [0.05, 2.9, 0.4], [0.43, 1.85, 0.42], [0.44, 1.05, 0.34]],
};
/* What happens one after the other, when he has played a little: something to do with it, and now and then a question (three answered are a star). */
const TURNS = ["feed", "find", "run", "find", "find", "blow", "find", "lift", "find", "bones", "find"];
const HEAD = ["brain", "eyes"]; // Seen with the head open.
/* Open, only the big ones can be touched. What lies behind one comes out when he touches it, one layer at a time. */
const LAYER = { stomach: ["spleen", "pancreas"], intestines: ["kidneys", "bladder"], lungs: ["bones", "muscles"], heart: ["nerves"] };
const HIDDEN = Object.values(LAYER).flat();
/* A question: three parts float out, side by side, and only they can be touched. */
const CHOICES = ["heart", "lungs", "brain", "stomach", "liver", "intestines", "kidneys", "bladder", "bones", "muscles"], CHOICE_X = [-0.96, 0, 0.96];
const CHOICE_LYING = [3.0, 5.1, 7.2]; // Lying down they stand beside the doll, larger.
const WORD = { apple: "Apple", carrot: "Carrot", water: "Water" };
const along = (way, k, out) => { const t = clamp(k) * (way.length - 1), i = Math.min(way.length - 2, Math.floor(t)), a = way[i], b = way[i + 1], f = t - i; return out.set(mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)); };

/* What hangs in the air has no floor to fall onto and goes down as well as up: a part, a bone or the flag stays under the finger, a little in front, and goes straight where it is sent.
   front: how near to him it is carried. */
class Float extends Carry {
  lift(it, p) {
    const q = this.up.worldToLocal(p.across(this.up.localToWorld(new Vector3(it.home.x, it.home.y, this.front))));
    it.x.to = q.x; it.y.to = q.y; it.z.to = this.front; for (const s of [it.x, it.y, it.z]) s.stiff = 4.6;
  }
  // As he sees it: the place nearest to where his finger let go, whatever lies in front or behind.
  near(it) {
    const seen = (x, y, z) => this.app.stage.spot(this.up.localToWorld(new Vector3(x, y, z))), a = seen(it.x.to, it.y.to, it.z.to), b = seen(it.x.to + 1, it.y.to, it.z.to), unit = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let best = null, least = 1e9;
    for (const s of this.slots) { const c = seen(s.at.x, s.at.y, s.at.z), far = Math.hypot(a[0] - c[0], a[1] - c[1]) / unit; if (!(s.item && s.item !== it) && far < s.wide + 0.3 && far / s.wide < least) { least = far / s.wide; best = s; } }
    return best;
  }
  step(dt) {
    for (const it of this.items) {
      if (it.gone) continue;
      it.rz.to = clamp(-it.x.v * 0.04, -0.4, 0.4); it.mesh.position.set(it.x.step(dt), it.y.step(dt), it.z.step(dt)); it.mesh.rotation.set(0, it.a.step(dt), it.rz.step(dt)); it.mesh.scale.setScalar(it.size.step(dt) * it.scale);
    }
  }
}

export default {
  id: "body",
  skills: ["know"],
  /** Its shapes are made while he is still at home. */
  ahead: () => Promise.all([...SHAPES.map(([url, name]) => prebake(url, name)), thing("apple")]),
  async open(app) {
    const { stage, touch, sound, keep, film } = app, S = stage.paint.solid, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
    const [doll_, inside, garden, boneShapes] = await Promise.all(SHAPES.map(([url, name]) => bake(url, name)));
    const root = new Group(), bits = new Bits(stage), morning = byHour(8), sky = new Sky(stage, root, morning, { both: true }), land = stand(stage, garden);
    const board = new Mesh(garden.slate, S); board.position.set(...W.SLATE_AT); board.receiveShadow = true; board.userData.name = "Table"; root.add(board);
    for (const k of ["land", "what"]) if (land.userData[k]) land.userData[k].frustumCulled = false;
    if (land.userData.what) land.userData.what.castShadow = false; // Its trees and benches are far too many to draw again for the sun.
    root.add(land);
    const mine = () => keep.own("body");
    let closed = false, lying = null, view = "all", busy = 0, q = null, task = null, nextAsk = stage.time + 22, asked = "", bubble = null, ppu = 60, shape = "", goal = null, peek = 0, beatFast = 0, held = null, holdFor = 0, bellows = 0, blinkAt = 2, pee = 0, sneeze = 0, wave = 0, flexing = null, adv = null, lead = null, cheer = 0, running = 0, breathing = 0, strong = 0;
    const offs = [], wait = (s) => film.wait(s), say = (line) => sound.say(line);

    /* ---------- the doll ---------- */
    const doll = new Group(), rig = new Rig(D.spec(doll_), stage.paint), N = rig.nodes;
    doll.add(rig.group); root.add(doll);
    const mesh = (g, to, cast = true) => { const m = new Mesh(g, S); m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; };
    const flaps = [-1, 1].map((s) => new D.Flap(s, S)); flaps.forEach((f) => N.chest.add(f.mesh));
    const tab = mesh(D.zipTab().build(), N.chest, false);
    for (const k of ["irises", "lids", "jaw", "hips", "head", "cap", "ears"]) N[k].body.castShadow = false; tab.userData.name = "Zip";
    // Its bones and muscles, each on its own joint, seen when the skin turns to glass.
    const bonesIn = D.SKINNED.map((k) => { const m = mesh(inside["in_" + k], N[k], false); m.visible = false; return m; });
    { const i = D.SKINNED.indexOf("legL"), j = D.SKINNED.indexOf("legR"), both = weld([bonesIn[i], bonesIn[j]], N.hips, S); both.geometry.things = [{ name: "Bone", from: 0, to: both.geometry.attributes.position.count }]; both.castShadow = false; both.visible = false; bonesIn.splice(j, 1); bonesIn.splice(i, 1, both); }
    const biceps = [["armL", 1], ["armR", -1]].map(([k, s]) => { const m = mesh(inside.biceps, N[k], false); m.position.set(s * 0.09, -0.4, 0.11); m.rotation.z = s * 0.3; m.visible = false; return m; });
    const organs = new Group(); doll.add(organs); organs.visible = false;
    const organ = Object.fromEntries(["brain", "eyes", "nerves", "lungs", "heart", "liver", "stomach", "spleen", "pancreas", "kidneys", "intestines", "bladder", "bones", "diaphragm"].map((k) => { const m = mesh(inside[k], organs, false); m.position.set(...I.AT[k]); return [k, m]; }));
    organ.eyes.visible = false; // Its eyes are those he sees; the threads behind them only run as light.
    const nameOf = (m) => m.geometry.things?.[0]?.name;
    const bright = Object.fromEntries(Object.keys(organ).map((k) => [k, new Spring(1, 3.2, 0.3)]));
    const irisAt = N.irises.position.clone(), look = [new Spring(0, 3, 0.7), new Spring(0, 3, 0.7)];
    const zip = new Spring(mine().open ? 1 : 0, 1.3, 0.85), jawS = new Spring(0, 4, 0.7), chew = new Spring(0, 3, 0.4), wobble = { stomach: new Spring(0, 2.4, 0.15), intestines: new Spring(0, 2, 0.15), bones: new Spring(0, 3.4, 0.15), head: new Spring(0, 2.2, 0.25), body: new Spring(0, 3, 0.2) };
    let glassy = null, bare = false;

    /* ---------- the garden's own movers ---------- */
    const wheel = mesh(W.rotor().build(), root); wheel.position.set(...W.MILL); wheel.position.z += 0.12; wheel.userData.name = "Windmill";
    const fire = mesh(W.flame().build(), root, false); fire.position.set(W.CANDLE[0], W.CANDLE[1] + 0.5, W.CANDLE[2]); fire.userData.name = "Lamp";
    let spin = 0.5, out = 0;
    const tub = mesh(W.potty().build(), root); tub.position.set(...W.POTTY); tub.userData.name = "Tub";
    const tubHop = new Spring(0, 3, 0.25);
    const clouds = new Many(cloud({ seed: 4, wide: 2.3 }).build([0, 0, 0], 0.5), S, 3); clouds.userData.name = "Cloud"; clouds.frustumCulled = false; root.add(clouds);
    const birdShape = new Part("Bird").add(ball(0.13, 14), C.white, [0, 0, 0], [0, 0, 0], [1.7, 1, 1]).add(ball(0.085, 12), C.white, [0.19, 0.06, 0]).add(ball(0.035, 8), C.orange, [0.29, 0.05, 0]).add(ball(0.12, 12), like(C.white, "#cfe0f4"), [-0.02, 0.07, 0], [0, 0, 20], [0.9, 0.3, 1.9]).build();
    const birds = new Many(birdShape, S, 3); birds.userData.name = "Bird"; birds.frustumCulled = false; root.add(birds);
    const at_ = new Group();
    const put = (m, i, x, y, z, k = 1, rz = 0) => { at_.position.set(x, y, z); at_.rotation.set(0, 0, rz); at_.scale.setScalar(k); at_.updateMatrix(); m.setMatrixAt(i, at_.matrix); m.instanceMatrix.needsUpdate = true; };
    // Beads: whatever runs through it, and drops into the potty.
    const beads = new Many(W.bead().build(), S, 28); beads.userData.deaf = true; beads.frustumCulled = false; doll.add(beads);
    const bead = [...Array(28)].map(() => null);
    const tint = beads.material.color.clone();
    let ride = null, dance = 0; // The bite on its way down; the skeleton's dance.
    for (let i = 0; i < 28; i++) put(beads, i, 0, -9, 0, 0);
    /** n beads of one colour run a way, one after the other. */
    function flow(way, color, { n = 5, long = 1.6, size = 0.055, gap = 0.16, wait: late = 0 } = {}) {
      tint.set(color);
      for (let k = 0, i = 0; k < n && i < 28; i++) if (!bead[i]) { bead[i] = { way, long, size, t: -late - k * gap }; beads.setColorAt(i, tint); beads.instanceColor.needsUpdate = true; k++; }
    }

    /* ---------- views: one flight from each to each ---------- */
    const wideScreen = () => stage.wide > stage.high * 1.15;
    function viewOf(name) {
      const fit = (box, pitch = 0.13) => stage.fit([box], { pitch });
      if (name === "bones") return fit([W.SLATE_AT[0] - 2.35, -0.6, -0.4, W.SLATE_AT[0] + (wideScreen() ? 5.4 : 2.35), 5.0, 0.2], 0.08);
      // Lying down: the doll as tall as the picture, and beside it the shelf, or the three.
      if (wideScreen() && (name === "all" || name === "ask")) return stage.fit([[-2.05, -0.15, -0.4, 1.75, 6.0, 1.0], name === "ask" ? [2.0, 1.8, 0.8, 8.2, 4.2, 1.2] : [2.1, 0.4, 0.5, 6.2, 4.1, 1.3]], { pitch: 0.08 });
      // Open, the picture goes near by itself: what is inside, or the head, fills the screen.
      if (name === "in") return fit([-1.2, wideScreen() ? 1.5 : 1.55, 0, 1.2, 4.1, 0.6], 0.06);
      if (name === "head") return fit([-1.15, 4.1, 0, 1.15, 5.9, 0.6], 0.08);
      if (name === "ask") return fit([-1.45, 0.9, 1.7, 1.45, 5.9, 2.2], 0.02);
      return fit([-2.02, -1.0, -0.4, 2.02, 6.15, 1.9]);
    }
    let seen = "";
    function frame(now = false) {
      const key = `${view} ${zip.to > 0.5} ${stage.wide} ${stage.high}`;
      if (key === seen) return;
      const resized = shape !== stage.wide + " " + stage.high; seen = key; shape = stage.wide + " " + stage.high;
      stage.look(viewOf(view), now || resized);
      if (now || resized) { stage.aim(); sky.place(wideScreen() ? [0.9, 0.13] : [0.8, 0.075]); }
    }
    let flew = -9;
    let left = "all";
    const go = (name) => { if (view === name) return; left = view; view = name; flew = stage.time; sound.play("whoosh", { gain: 0.3, rate: 1.2 }); };
    const rest = () => (zip.to > 0.5 ? "in" : "all");
    // What he has gone near to look at. A tap there, or 10 points around it, that misses a small part stays.
    const looked = () => (view === "in" ? [N.chest.body, N.hips.body, organs, ...flaps.map((f) => f.mesh)] : view === "head" ? [N.head] : view === "bones" ? [board, slate] : []);
    const onIts = (p) => looked().some((o) => [[0, 0], [-10, 0], [10, 0], [0, -10], [0, 10]].some(([x, y]) => touch.meets(o, p.x + x, p.y + y) !== null));
    // A tap beside: a step back.
    const home = (p) => {
      if (busy || view === "all" || onIts(p)) return false;
      // He may leave the slate at once, and a question when he insists: it comes again.
      if (view === "ask" && ++beside < 3) { for (const c of choices) c.pulse.kick(3); return true; }
      if (view === "bones" || q) stop();
      go(view === "head" || view === "bones" || view === "ask" ? rest() : "all"); return true;
    };
    // What is not wholly in the picture cannot be taken.
    const inSight = (v) => { const [x, y] = stage.spot(v); return stage.time - flew > 1 && x > 12 && x < stage.wide - 12 && y > 12 && y < stage.high - 12 && !(x < 92 && y < 92); }; // What he sees he can touch, close to the edge too (he may have turned the view).
    const screen = (x, y, z) => stage.spot(V(x, y, z));
    const reach = (r) => () => r * ppu; // A spot that is no shape of its own is as large as it is drawn, and no larger.
    /** A thing that is a shape of its own: only what is drawn of it counts. */
    const drawn = (mesh, at) => ({ at, shape: mesh, box: () => around(stage, mesh(), at()) });
    const quiet = () => !!busy || touch.held !== null;
    const turned = () => Math.abs(stage.sway.yaw.x - stage.sway.yaw.home) > 0.3, armUp = () => cheer > 0 || wave > 0 || [rig.t.flexL, rig.t.flexR, rig.t.waveL, rig.t.waveR].some((p) => p.x > 0.3);
    const toHead = () => { if (!adv && !q && !busy && view !== "bones") go("head"); };

    /* ---------- the zip ---------- */
    let pulled = false;
    function setOpen(on) {
      zip.to = on ? 1 : 0; keep.put("body", "open", on); sound.play("zip", { gain: 0.8, rate: on ? 1 : 0.85 });
      if (!on) { stop(); if (view !== "bones") go("all"); return; }
      lead?.done(); lead = null; nextAsk = Math.max(nextAsk, stage.time + 12);
      wait(0.9).then(() => { if (!closed && !adv && !busy && view === "all" && zip.to > 0.5) go("in"); });
    }
    // Open, it rests on the rolled cloth at the side, so that nothing inside hides behind it.
    const tabSpot = (f) => { const k = view === "in" ? clamp((f - 0.7) * 4) : 0, y = Math.max(D.tabY(f), 1.84 + k * 0.18); return V(-0.8 * k, y, D.zipFront(y).z - 0.08 * k); };
    const tabAt = () => tab.localToWorld(V(0, -0.08, 0));
    let dragged = 0;
    offs.push(touch.add({
      ...drawn(() => tab, tabAt), get first() { return zip.to < 0.5; }, says: "Zip", off: () => (view !== "all" && view !== "in") || !inSight(tabAt()),
      down: () => { dragged = 0; pulled = true; sound.play("tick", { gain: 0.5 }); },
      move: (p) => { dragged = Math.max(dragged, Math.hypot(p.x - p.from[0], p.y - p.from[1])); if (dragged < 14) return; const y = p.across(tabAt()).y, f = clamp((3.9 - y) / 1.7); if (Math.abs(f - zip.x) > 0.04) sound.play("zip", { gain: 0.25, rate: 0.9 + f * 0.3 }); zip.x = zip.to = f; zip.v = 0; },
      up: () => { pulled = false; setOpen(dragged < 14 ? zip.x < 0.5 : zip.x > 0.22); },
    }));

    /* ---------- what each part does ---------- */
    // One part at a time comes forward out of the others, large, does what it does and slips back.
    const fwd = Object.fromEntries(["brain", "lungs", "heart", "liver", "stomach", "spleen", "pancreas", "kidneys", "intestines", "bladder"].map((k) => [k, new Spring(0, 2.4, 0.6)]));
    let shown = 0;
    function present(k, long = 2.2) {
      for (const [n, s] of Object.entries(fwd)) s.to = revealed.has(n) ? 0.85 : 0; // What has come out from behind stays out.
      if (!fwd[k]) return;
      const mine = ++shown; fwd[k].to = 1; wait(long).then(() => { if (!closed && mine === shown) fwd[k].to = revealed.has(k) ? 0.85 : 0; });
    }
    const partMesh = (k) => organ[k] || biceps[0]; // The muscles are those of its arms.
    const seenAs = (k) => (k === "eyes" ? N.irises.body : partMesh(k));
    const glow = (k, v = 3.2) => (bright[k] ? bright[k].kick(v) : (flex(1), flex(-1)));
    function blow(strong = 1) {
      jawS.to = 0.55; spin += 13 * strong; out = 3.2; sound.play("puff", { gain: 0.9 }); sound.play("whoosh", { gain: 0.4 });
      for (const s of [-1, 1]) bits.puff(V(s * 0.45, 4.4, 1.0), 7, { size: 0.14, wide: 1.4, color: "#e8f6ff" });
      wait(0.7).then(() => { if (!closed) jawS.to = 0; });
    }
    function sneezeNow() { if (sneeze > 0) return; sneeze = 1.2; wobble.head.kick(-2.4); jawS.to = 0.8; sound.play("puff", { gain: 0.5, rate: 0.7 }); wait(0.45).then(() => { if (closed) return; wobble.head.kick(5.5); sound.play("puff", { gain: 1, rate: 1.35 }); bits.puff(V(0, 4.6, 1.15), 14, { size: 0.12, wide: 1.6, color: "#e8f6ff" }); jawS.to = 0; }); }
    function giggle(x, y) { sound.play("giggle", { gain: 0.9, rate: 1.05 + Math.random() * 0.15 }); wobble.body.kick(3.5); jawS.kick(5); bits.spark(V(x, y, 1.0), 6, { size: 0.07 }); }
    function kick(s) { const k = s > 0 ? "kickL" : "kickR"; rig.to(k, 1); sound.play("boing", { gain: 0.6 }); wait(0.22).then(() => { if (!closed) rig.to(k, 0); }); }
    function flex(s, k = 1, hold = 1.1) { const n = s > 0 ? "flexL" : "flexR"; rig.to(n, k); sound.play("creak", { gain: 0.5 }); wait(hold).then(() => { if (!closed && flexing !== n) rig.to(n, 0); }); }
    const ACT = {
      brain: () => { sound.play("sparks", { gain: 0.6 }); flow(WAY.nerve, "#ffe04a", { n: 7, long: 1.3, gap: 0.1 }); wave = 1.9; },
      eyes: () => { peek = 2.4; sound.play("sparkle", { gain: 0.6 }); flow(WAY.eye, "#8ff4ff", { n: 6, long: 1.1, gap: 0.12, size: 0.05 }); flow(WAY.eye.map(([x, y, z]) => [-x, y, z]), "#8ff4ff", { n: 6, long: 1.1, gap: 0.12, size: 0.05 }); wait(1.2).then(() => { if (!closed) { glow("brain", 4); sound.play("ting", { gain: 0.5 }); } }); },
      nerves: () => { sound.play("sparks", { gain: 0.5, rate: 1.2 }); flow(WAY.nerve, "#ffe04a", { n: 6, long: 1.0, gap: 0.1 }); wait(1.0).then(() => { if (!closed) kick(1); }); },
      lungs: () => { bellows = 1.6; sound.play("whoosh", { gain: 0.4, rate: 0.7 }); wait(0.85).then(() => { if (!closed) blow(); }); },
      heart: () => { beatFast = 5; flow(WAY.red, "#ff4b55", { n: 7, long: 2.2, gap: 0.2 }); flow(WAY.head, "#ff4b55", { n: 4, long: 1.6, gap: 0.2 }); flow(WAY.blue, "#4a8cff", { n: 7, long: 2.2, gap: 0.2, wait: 1.6 }); },
      liver: () => { sound.play("bubble", { gain: 0.7 }); flow(WAY.liver, "#9ac44a", { n: 4, long: 1.0, gap: 0.3, size: 0.06 }); },
      stomach: () => { wobble.stomach.kick(5); sound.play("bubbles", { gain: 0.8, rate: 0.8 }); wait(0.35).then(() => { if (!closed) wobble.stomach.kick(-5); }); },
      spleen: () => { sound.play("pop", { gain: 0.5 }); flow(WAY.spleen, "#d84a5a", { n: 5, long: 1.2, gap: 0.2 }); wait(1.6).then(() => { if (!closed) { bits.spark(V(0.62, 2.66, 0.3), 8, { size: 0.06 }); sound.play("shine", { gain: 0.4 }); } }); },
      pancreas: () => { sound.play("slurp", { gain: 0.4, rate: 1.3 }); flow(WAY.pancreas, "#ffe0a0", { n: 4, long: 1.0, gap: 0.3, size: 0.055 }); },
      kidneys: () => { sound.play("pour", { gain: 0.4, rate: 1.4 }); for (const w of [WAY.pee, WAY.pee2]) flow(w, "#ffd83a", { n: 4, long: 1.4, gap: 0.3, size: 0.05 }); pee = Math.min(1, pee + 0.34); },
      intestines: () => { wobble.intestines.kick(4); sound.play("bubble", { gain: 0.8, rate: 0.75 }); flow(WAY.gut, "#8fe06a", { n: 6, long: 2.2, gap: 0.18, size: 0.05 }); },
      bladder: () => { if (pee > 0.3) empty(); else { glow("bladder", -2.5); sound.play("squeak", { gain: 0.4 }); } },
      bones: () => { wobble.bones.kick(4); sound.play("clack", { gain: 0.7 }); wait(0.12).then(() => { if (!closed) sound.play("clack", { gain: 0.5, rate: 1.25 }); }); hopThing("bone"); },
      muscles: () => { flex(-1); flex(1); },
    };
    function empty() { pee = 0; sound.play("pour", { gain: 0.9 }); flow(WAY.pour, "#ffd83a", { n: 12, long: 1.0, gap: 0.07, size: 0.06 }); wait(1.5).then(() => { if (!closed) { tubHop.kick(3); sound.play("plop", { gain: 0.6, rate: 1.3 }); } }); }
    let revealed = new Set(), layer = 0;
    function reveal(list) {
      if (!list) return;
      const mine = ++layer;
      wait(2.3).then(() => { if (closed || mine !== layer || q || adv) return; revealed = new Set(list); for (const k of list) { if (fwd[k]) fwd[k].to = 0.85; glow(k, 3); } sound.play("pop", { gain: 0.5 }); });
      wait(10).then(() => { if (closed || mine !== layer) return; revealed.clear(); for (const k of list) if (fwd[k]) fwd[k].to = 0; });
    }
    /** He meant this part: it shows what it does and says its name, and what lies behind it comes out. */
    function touched(part) {
      if (!adv && !q && !busy) { if (HEAD.includes(part)) go("head"); else if (zip.to > 0.5) go("in"); }
      present(part); ACT[part](); glow(part); bits.spark(spotOf(part).setZ(1.1), 9, { size: 0.06 }); app.answer?.call(nameOf(partMesh(part)));
      if (!q && !adv && !busy) reveal(LAYER[part]);
    }

    /* ---------- the parts he can take out ---------- */
    const organsUp = new Float(app, {
      up: organs, toward: V(0, 14, 5), sound: "tap",
      pick: (it) => { held = it; holdFor = 0; it.size.to = 1.65; glow(it.name, 2); },
      tap: (it) => { held = null; touched(it.name); },
      drop: (it, slot) => {
        held = null; if (!slot) { if (q?.back !== it.name) sound.play("fit", { gain: 0.6 }); return; } // Let go anywhere, it slips back.
        const fits = slot.name === it.name;
        if (q?.back === it.name) { if (fits) return void found(V(...I.AT[it.name])); task.pick(); missed(slot.name); wait(0.7).then(() => { if (!closed && it.slot === slot) organsUp.home(it); }); return; }
        if (fits) { it.slot = null; slot.item = null; sound.play("fit", { gain: 0.9 }); bits.spark(V(...I.AT[it.name]).setZ(0.8), 8, { size: 0.07 }); }
        else { ACT[slot.name]?.(); wait(0.55).then(() => { if (!closed && it.slot === slot) { organsUp.home(it); sound.play("fit", { gain: 0.7 }); } }); }
      },
    });
    const item = {};
    organsUp.front = 0.9;
    for (const [k, r] of Object.entries(CARRIED)) { item[k] = organsUp.add({ name: k, mesh: organ[k], home: I.AT[k], reach: r, high: 0 }); organsUp.slot({ name: k, at: I.AT[k], wide: Math.max(0.3, r) }); }
    organsUp.slot({ name: "lungs", at: I.AT.lungs, wide: 0.45 });
    const aside = (k) => V(wideScreen() ? 2.1 : I.AT[k][0] > 0 ? 0.92 : -0.92, Math.max(I.AT[k][1], 2.2), 0.9);
    const muscleAt = (i) => biceps[i].getWorldPosition(V());
    // Nerves and bones are thin: their place is the point of what is drawn that lies nearest the one meant.
    function onIt(mesh, p) {
      mesh.updateWorldMatrix(true, false);
      const want = mesh.worldToLocal(doll.localToWorld(V(...p))), all = mesh.geometry.attributes.position, best = V(), one = V();
      for (let i = 0, least = 1e9; i < all.count; i++) { one.fromBufferAttribute(all, i); const d = (one.x - want.x) ** 2 + (one.y - want.y) ** 2 + ((one.z - want.z) * 0.2) ** 2; if (d < least) { least = d; best.copy(one); } }
      return () => mesh.localToWorld(best.clone());
    }
    const zoneAt = {};
    // One for each shape that is drawn: both lungs are one, each arm has its own muscle.
    for (const [k, list] of Object.entries(ZONES)) for (const [i, p] of list.slice(0, k === "muscles" ? 2 : 1).entries()) {
      let y0 = 0, moved = 0;
            const mesh = () => (k === "eyes" ? N.irises.body : k === "muscles" ? biceps[1 - i] : organ[k]);
      const at = k === "muscles" ? () => muscleAt(1 - i) : onIt(mesh(), p);
      offs.push(touch.add({
        ...drawn(mesh, (zoneAt[k] = at)), off: () => (k === "eyes" ? view !== "head" : view !== "in" || zip.x < 0.6 || (HIDDEN.includes(k) && !revealed.has(k))) || !inSight(at()),
        down: (e) => { y0 = e.y; moved = 0; },
        // Its lungs are bellows: up is air in, down is air out.
        move: (e) => { moved = Math.max(moved, Math.hypot(e.x - e.from[0], e.y - e.from[1])); if (k === "lungs" && moved >= 14) { const was = bellows; bellows = -clamp((y0 - e.y) / (1.0 * ppu), -0.4, 1); if (was < -0.3 && bellows > -0.05) blow(-was); } },
        up: (e, sure) => {
          if (k === "lungs" && moved >= 14) { if (bellows < -0.25) blow(-bellows); bellows = 0; if (q?.try === "air") tried("air"); return; }
          if (sure === false || moved > 30) return; touched(k); if (q?.try === "air" && k === "lungs") tried("air");
        },
      }));
    }

    /* ---------- the doll's outside ---------- */
    // A hand and a foot, wherever the doll has them just now.
    const handOf = (s) => (s > 0 ? N.foreL : N.foreR).localToWorld(V(s * 0.21, -0.82, 0.05)), footOf = (s) => (s > 0 ? N.shinL : N.shinR).localToWorld(V(s * 0.03, -0.66, 0.3));
    const spot = (x, y, z, r, down, o = {}) => offs.push(touch.add({ at: () => V(x, y, z), reach: reach(r), off: () => view !== (o.view || "all") || o.off?.() || !inSight(V(x, y, z)), down }));
    const shut = () => zip.x < 0.5, head = { view: "head" };
    // The sun laughs, can be held and pulled about, and goes home when he lets go.
    const SUN = V();
    offs.push(touch.add({ at: () => sky.sun.getWorldPosition(SUN), box: () => around(stage, sky.sun.children[0], sky.sun.getWorldPosition(SUN)), says: "Sun", off: () => view !== "all" || sky.back.x > 0.05 || !inSight(sky.sun.getWorldPosition(SUN)), tap: () => { sky.laugh(); sound.play("giggle", { gain: 0.6 }); }, move: (e) => sky.hold(e.x / stage.wide, e.y / stage.high), up: () => sky.let() }));
    // His head, from afar: a tap opens it, and it comes near.
    spot(0, 4.95, 0.9, 0.82, () => { if (adv || busy) return void giggle(0, 4.6); toHead(); peek = 1.5; sound.play("pop", { gain: 0.5 }); app.answer?.call("Head"); });
    // Near: each thing of the head does its own.
    spot(0, 4.74, 0.85, 0.12, () => sneezeNow(), head);
    spot(0, 4.47, 0.8, 0.17, () => { jawS.to = 1; sound.play("pop", { gain: 0.5, rate: 0.7 }); app.answer?.call("Mouth"); wait(1).then(() => { if (!closed) jawS.to = 0; }); }, head);
    for (const s of [-1, 1]) spot(s * 0.93, 4.9, 0.1, 0.17, () => { earS.kick(6); sound.play("boing", { gain: 0.4, rate: 1.4 }); app.answer?.call("Ears"); bits.spark(V(s * 1.05, 4.9, 0.3), 6, { size: 0.06 }); }, head);
    // His tummy: shut, it tickles. Open, a tap comes near, and in a big breath it is his chest.
    offs.push(touch.add({ at: () => V(0, shut() ? 2.7 : 3.25, 0.7), reach: reach(0.55), off: () => view !== "all" || !inSight(V(0, 3, 0.7)), down: () => {
      if (shut()) return giggle(0, 2.6);
      if (adv === "blow") return void bigBreath();
      if (q?.try === "air") return void (flagAt ? (blow(), tried("air")) : go("in"));
      if (!busy && !adv && !q) go("in"); // While something is to be done the picture stays on it.
    } }));
    for (const s of [-1, 1]) {
      const footAt = () => footOf(s), handAt = () => handOf(s);
      offs.push(touch.add({ ...drawn(() => (s > 0 ? N.shinL : N.shinR), footAt), off: () => view !== "all" || !inSight(footAt()), down: () => { if (adv === "run") return void runNow(); giggle(s * 0.45, 0.3); kick(s); if (q?.try === "run") tried("run"); } }));
      let y0 = 0, far = 0;
      offs.push(touch.add({
        ...drawn(() => (s > 0 ? N.foreL : N.foreR), handAt), off: () => view !== "all" || turned() || !inSight(handAt()),
        down: (e) => { y0 = e.y; far = 0; flexing = s > 0 ? "flexL" : "flexR"; sound.play("creak", { gain: 0.35 }); },
        move: (e) => { const k = clamp((y0 - e.y) / (1.3 * ppu)); far = Math.max(far, k); rig.to(flexing, k); },
        up: () => {
          const n = flexing; flexing = null;
          if (adv === "lift") return void (far < 0.1 || far > 0.35 ? beStrong(s) : rig.to(n, 0));
          if (far < 0.1) { wave = 0; const w = s > 0 ? "waveL" : "waveR"; rig.to(w, 1); sound.play("pop", { gain: 0.4 }); app.answer?.call("Hand"); wait(0.9).then(() => { if (!closed) rig.to(w, 0); }); return; }
          if (far > 0.6) { bits.spark(V(s * 1.15, 3.35, 0.6), 7, { size: 0.06 }); if (q?.try === "lift") tried("lift"); } wait(1.4).then(() => { if (!closed && flexing !== n) rig.to(n, 0); });
        },
      }));
    }
    offs.push(touch.add({ ...drawn(() => wheel, () => V(...W.MILL).setZ(W.MILL[2] + 0.12)), off: () => view !== "all" || turned() || armUp() || !inSight(V(...W.MILL)), down: () => { spin += 9; sound.play("whoosh", { gain: 0.6 }); app.answer?.call("Windmill"); } }));
    spot(W.CANDLE[0], W.CANDLE[1] + 0.45, W.CANDLE[2], 0.36, () => { out = out > 0 ? 0 : 2.5; sound.play(out ? "puff" : "pop", { gain: 0.7 }); app.answer?.call("Lamp"); if (adv === "blow") { out = 0; bigBreath(); } }, { off: () => turned() || armUp() });
    offs.push(touch.add({ ...drawn(() => tub, () => V(W.POTTY[0], W.POTTY[1] + 0.3, W.POTTY[2])), off: () => view !== "all" || !inSight(V(...W.POTTY)), down: () => { tubHop.kick(3); sound.play("plop", { gain: 0.5 }); app.answer?.call("Tub"); } }));

    /* ---------- what he gives it ---------- */
    const larder = new Group(), bench_ = new Mesh(garden.bench, S); bench_.castShadow = bench_.receiveShadow = true; bench_.userData.name = "Bench"; root.add(larder); larder.add(bench_); // Food, water, toy bone and what they stand on.
    const [appleThing] = await Promise.all([make("apple", S, { one: true })]);
    const things = new Carry(app, {
      up: larder, toward: V(0, 8, 0.8), sound: "wood",
      pick: () => { jawS.to = 1; },
      tap: (it) => { jawS.to = 1; wait(1.2).then(() => { if (!closed && !busy) jawS.to = 0; }); if (it.name === "bone") return void (app.answer?.call("Bone"), goBones()); if (it.name === "flag") return; app.answer?.call(WORD[it.name]); things.hop(it, 3); },
      drop: (it, slot) => {
        if (!slot) return;
        if (it.name === "bone") { wobble.head.kick(3); things.home(it); slot.item = null; it.slot = null; return; }
        if (it.name === "flag") return;
        feed(it);
      },
    });
    const bench = (k, m, o) => (item[k] = things.add({ name: k, mesh: m, home: [W.ON_BENCH[k], W.BENCH.y, W.BENCH.z], reach: 0.46, high: 0.22, ...o })); // high: how far above its foot its middle is, where a finger and the hand go.
    const loose = (p) => mesh(p.build(), larder);
    appleThing.group.userData.name = "Apple";
    { const g = new Group(); g.add(appleThing.group); appleThing.group.scale.setScalar(0.85); larder.add(g); bench("apple", g); }
    bench("carrot", loose(W.carrot()), { high: 0.35 }); bench("water", loose(W.water()), { high: 0.3 }); bench("bone", loose(W.toyBone()), { high: 0.24 });
    things.slot({ name: "mouth", at: [0, 4.2, 1.15], wide: 0.95 }); things.slot({ name: "mouth", at: [0, 3.2, 1.0], wide: 0.8 });
    const hopThing = (k) => item[k] && !item[k].gone && things.hop(item[k], 4);

    function splash() { sound.play("plop", { gain: 1 }); tubHop.kick(5); bits.drop(V(...W.POTTY).add(V(0, 0.55, 0)), W.POTTY[1], { color: "#bff0dc" }); say("Splash!"); giggle(0, 4.4); }
    /* The way of what he gave: mouth, pipe, tummy, the long gut, and out into the potty. */
    async function feed(it) {
      const kind = it.name, color = kind === "apple" ? "#e8404a" : kind === "carrot" ? "#ff8a2a" : "#3fb2ff";
      if (it.slot) { it.slot.item = null; it.slot = null; }
      it.eaten = it.fixed = true; busy++; const fed = adv === "feed"; if (fed) { lead?.done(); lead = null; } if (zip.to < 0.5) setOpen(true); go("head"); jawS.to = 1; things.send(it, V(0, 4.28, 0.95)); await wait(0.35); if (closed) return;
      it.size.to = 0.05; sound.play("slurp", { gain: 0.8 }); await wait(0.3); if (closed) return; it.mesh.visible = false; jawS.to = 0;
      const bite = kind !== "water"; // What he fed it goes down as itself, small, and he can watch it all the way.
      if (kind !== "water") for (let i = 0; i < 3; i++) { chew.kick(6); sound.play("clack", { gain: 0.4, rate: 0.7 + i * 0.1 }); await wait(0.24); if (closed) return; }
      else { chew.kick(3); await wait(0.3); }
      go("in"); if (bite) { ride = { it, t: 0 }; it.mesh.visible = true; } else flow(WAY.swallow, color, { n: 6, long: 1.3, size: 0.07 }); sound.play("slurp", { gain: 0.4, rate: 0.7 }); await wait(1.3); if (closed) return;
      glow("stomach"); present("stomach", 2.4); ACT.stomach(); await wait(1.5); if (closed) return; ACT.stomach(); await wait(0.6);
      if (bite) { ride = null; it.mesh.visible = false; bits.spark(V(0.36, 2.62, 0.9), 14, { color, size: 0.09 }); sound.play("pop", { gain: 0.7 }); }
      flow(WAY.gut, color, { n: 9, long: 2.6, gap: 0.13, size: 0.085 }); glow("intestines"); sound.play("bubble", { gain: 0.6 }); await wait(1.4); if (closed) return;
      // The good goes into the blood; water goes on to the kidneys and waits in the bladder.
      bits.spark(V(0, 2.15, 0.7), 10, { size: 0.06 }); sound.play("shine", { gain: 0.4 }); flow(WAY.red, "#ffd86a", { n: 5, long: 1.8 });
      if (kind === "water") {
        for (const w of [WAY.toKidney, WAY.toKidney2]) flow(w, color, { n: 4, long: 0.8 }); await wait(1.0); if (closed) return; ACT.kidneys(); glow("kidneys"); await wait(1.7); if (closed) return;
        pee = 1; present("bladder"); glow("bladder", 4); sound.play("bubble", { gain: 0.5, rate: 1.4 }); await wait(1.6); if (closed) return; go("all"); empty(); await wait(1.6); if (closed) return; splash();
      } else {
        await wait(0.9); if (closed) return; flow(WAY.big, "#b88a52", { n: 3, long: 2.0, gap: 0.3, size: 0.075 }); await wait(2.4); if (closed) return;
        go("all"); await wait(0.5); if (closed) return; flow(WAY.out, "#a87440", { n: 1, long: 0.9, size: 0.13 }); sound.play("boing", { gain: 0.4, rate: 0.8 }); await wait(0.9); if (closed) return; sound.play("plop", { gain: 1 }); tubHop.kick(4); splash();
      }
      busy--; if (q?.try === kind) tried(kind); else if (fed) done(); else nextAsk = Math.max(nextAsk, stage.time + 9); // A breath before the next thing.
      await wait(1.2); if (closed) return;
      // A new one comes to the bench.
      for (const [s, v] of [[it.x, it.home.x], [it.y, it.home.y], [it.z, it.home.z]]) s.set(v);
      it.size.set(0.05); it.size.to = 1; it.mesh.visible = true; it.eaten = false; sound.play("pop", { gain: 0.4 });
    }

    /* ---------- the six bones on their slate ---------- */
    const slate = new Group(); slate.position.set(W.SLATE_AT[0], W.SLATE_AT[1], W.SLATE_AT[2]); root.add(slate);
    const bonesUp = new Float(app, {
      up: slate, toward: V(0, 9, 1), sound: "clack",
      pick: () => {}, tap: (it) => { app.answer?.call("Bone"); bonesUp.hop(it, 3); sound.play("clack", { gain: 0.5 }); },
      drop: (it, s) => {
        if (!s) return void sound.play("wood", { gain: 0.4 });
        if (s.name !== it.name) { s.item = null; it.slot = null; bonesUp.home(it); sound.play("boing", { gain: 0.4 }); if (adv === "bones") lead?.wrong(1); return; }
        it.laid = it.fixed = true; sound.play("fit", { gain: 1 }); bits.spark(V(...W.SLATE_AT).add(V(...W.BONES[it.name].on, 0.3)), 9, { size: 0.08 }); app.answer?.call("Bone");
        const laid = Object.values(bone).filter((b) => b.laid).map((b) => b.name); keep.put("body", "bones", laid);
        if (laid.length < 6) { if (adv === "bones") boneLead(); return; }
        const was = adv === "bones"; lead?.done(); lead = null; sound.play("tada", { gain: 0.9 }); busy++;
        // The skeleton is whole, and dances to its own clatter.
        dance = 4; for (let i = 0; i < 14; i++) wait(0.3 + i * 0.25).then(() => { if (closed) return; sound.play("clack", { gain: 0.35, rate: i % 2 ? 1.2 : 0.85 }); if (i % 4 === 1) bits.spark(V(...W.SLATE_AT).add(V((i % 8 === 1 ? -1 : 1) * 1.3, 4, 0.5)), 7, { size: 0.08 }); });
        wait(4.2).then(() => { if (closed) return; busy--; if (was) done(); });
      },
    });
    bonesUp.front = 0.5;
    const bone = Object.fromEntries(Object.entries(W.BONES).map(([k, b]) => {
      const it = bonesUp.add({ name: k, mesh: mesh(boneShapes[k], slate), home: [b.lies[0], b.lies[1], 0.25], reach: b.wide, high: 0 });
      bonesUp.slot({ name: k, at: [b.on[0], b.on[1], 0.12], wide: 0.6 });
      return [k, it];
    }));
    const lieOf = (k) => (lying ? W.LYING[k] : W.BONES[k].lies);
    function lay(k, on) { const it = bone[k], b = W.BONES[k], at = on ? [b.on[0], b.on[1], 0.12] : [...lieOf(k), 0.25]; it.laid = it.fixed = on; it.x.set(at[0]); it.y.set(at[1]); it.z.set(at[2]); it.slot = on ? { at: V(...at), item: it } : null; }
    for (const k of Object.keys(bone)) lay(k, (mine().bones || []).includes(k));
    function goBones() {
      go("bones");
      if (Object.values(bone).every((b) => b.laid)) { keep.put("body", "bones", []); for (const k of Object.keys(bone)) { bone[k].laid = false; bone[k].slot = null; bonesUp.send(bone[k], bone[k].home); } }
    }

    /* ---------- the three that float out for a question ---------- */
    const tray = mesh(new Part("Table").add(plate(rect(2.9, 1.5, 0.4), 0.12, 0.05), like(C.teal, "#1f5560")).build(), root, false); tray.position.set(0, 2.45, 1.75); tray.visible = false;
    let eyeShape = null, choices = [], beside = 0;
    const shapeOf = (k) => (k === "muscles" ? biceps[0].geometry : k === "eyes" ? (eyeShape ||= new Part("Eyes").add(ball(0.25, 24), C.white, [-0.26, 0, 0]).add(ball(0.25, 24), C.white, [0.26, 0, 0]).add(ball(0.13, 18), C.teal, [-0.26, 0, 0.18]).add(ball(0.13, 18), C.teal, [0.26, 0, 0.18]).add(ball(0.06, 14), C.ink, [-0.26, 0, 0.29]).add(ball(0.06, 14), C.ink, [0.26, 0, 0.29]).build()) : organ[k].geometry);
    function clearTray() { for (const c of choices) c.m.removeFromParent(); choices = []; tray.visible = false; }
    /** They fly out from where they live in him, so he learns that too. */
    function floatOut(kinds) {
      clearTray(); tray.visible = true; beside = 0;
      const mixed = kinds.map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]);
      choices = mixed.map(([, k], i) => {
        const g = shapeOf(k); g.computeBoundingBox(); const b = g.boundingBox, mid = b.getCenter(V()), m = new Mesh(g, S); m.userData.deaf = true; m.frustumCulled = false; root.add(m);
        const from = V(...I.AT[k]); if (k !== "muscles" && k !== "eyes") from.add(mid);
        const base = 0.8 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y);
        return { k, m, mid, base, size: base * (lying ? 1.9 : 1), from, at: choiceAt(i), s: new Spring(0, 1.9, 0.75), pulse: new Spring(0, 2.6, 0.2), win: false };
      });
      for (const c of choices) c.s.to = 1;
      sound.play("whoosh", { gain: 0.5 });
    }
    const trayAway = () => { for (const c of choices) c.s.to = 0; };
    function trayStep(dt, time) {
      for (const c of choices) {
        const k = c.s.step(dt), beat = c.k === "heart" ? Math.max(0, Math.sin(time * 7)) ** 6 * 0.1 : c.k === "lungs" ? Math.sin(time * 2) * 0.05 : 0;
        const hint = task?.misses >= 2 && c.k === q?.answer ? Math.abs(Math.sin(time * 4)) * 0.16 : 0;
        const size = mix(1, c.size, k) * (1 + beat + hint + c.pulse.step(dt) * 0.1 + (c.win ? 0.3 : 0));
        c.m.scale.setScalar(size); c.m.position.lerpVectors(c.from, c.at, k).addScaledVector(c.mid, -size); c.m.rotation.y = Math.sin(time * 0.9 + c.at.x) * 0.25;
      }
      if (choices.length && choices.every((c) => c.s.to === 0 && c.s.x < 0.06)) { clearTray(); sound.play("fit", { gain: 0.8 }); }
    }
    for (let i = 0; i < 3; i++) {
      const c = () => choices[i];
      offs.push(touch.add({ ...drawn(() => c().m, () => c()?.at), whole: true, off: () => view !== "ask" || !c() || c().s.x < 0.7 || !c().s.to || !inSight(c().at), tap: () => { if (c()) answer(c()); } }));
    }

    /* ---------- one thing at a time: something to do, or something to find ---------- */
    const spotOf = (k) => (ZONES[k] ? zoneAt[k]() : item[k].mesh.getWorldPosition(V()));
    const atItem = (it) => () => it.mesh.getWorldPosition(V()).add(V(0, it.high * it.scale, 0));
    // The guide pulls from where the hand hangs: its own showing lifts the arm, and must not carry its start away.
    const foot = () => footOf(1), hand = () => V(1.39, 2.1, 0.1), chestAt = () => V(0, 3.25, 0.7);
    const raised = () => { const [x, y] = stage.spot(hand()); return [x, y - 1.3 * ppu]; };
    /* What he does with it, each with its one sentence and the hand that shows it. */
    const DO = {
      feed: (o) => ({ say: "Feed me!", at: atItem(item.apple), to: () => V(0, 4.2, 1.15), ...o }),
      run: (o) => ({ say: "Tap my foot!", at: foot, ...o }),
      blow: (o) => ({ say: "Blow out the candle!", at: chestAt, ...o }),
      lift: (o) => ({ say: "Pull my hand up!", at: hand, to: raised, ...o }), // Its arm stays down while this is shown: what he is to take is where it is shown.
    };
    function boneLead(first = false) {
      const it = Object.values(bone).find((b) => !b.laid);
      if (it) lead = app.guide.do({ key: "bones", say: "Build my bones!", due: first, after: first ? 0.8 : 0, at: atItem(it), to: () => V(W.SLATE_AT[0] + W.BONES[it.name].on[0], W.BONES[it.name].on[1], W.SLATE_AT[2] + 0.12), off: quiet });
    }
    function begin(kind) {
      adv = kind; for (const s of Object.values(fwd)) s.to = 0;
      if (kind === "bones") { goBones(); return boneLead(true); }
      go("all"); lead = app.guide.do(DO[kind]({ after: 0.8, off: quiet }));
    }
    /** One turn is over: a while of free play, then the next. */
    function done() {
      lead?.done(); lead = null; adv = null; keep.put("body", "turn", (mine().turn || 0) + 1); nextAsk = stage.time + 9;
      // Unless he has meanwhile gone to the bones himself: the picture stays where he went.
      wait(1.2).then(() => { if (!closed && !adv && !q && !busy && view !== "bones") go(rest()); });
    }
    /** He shut the suit, or went elsewhere: nothing is open any more. */
    function stop() { lead?.done(); lead = null; adv = null; if (q) over(); }
    const nextTurn = () => { const kind = TURNS[(mine().turn || 0) % TURNS.length]; if (kind === "find") ask(); else begin(kind); };

    /* It runs on the spot: the legs go faster and faster, and so does its heart, which comes forward to be seen. */
    async function runNow() {
      if (busy) return;
      busy++; lead?.done(); lead = null; running = 0.01; sound.play("giggle", { gain: 0.6 });
      await wait(2.4); if (closed) return; go("in"); present("heart", 3); await wait(3); if (closed) return;
      go("all"); running = 0; sound.play("puff", { gain: 1, rate: 0.8 }); bits.puff(V(0, 4.4, 1.0), 12, { size: 0.16, wide: 1.6, color: "#e8f6ff" }); wobble.body.kick(5); jawS.to = 0.8;
      await wait(0.9); if (closed) return; jawS.to = 0; giggle(0, 4.4); beatFast = 2; busy--; done();
    }
    /* A big breath: the chest fills, then everything goes out at the candle. */
    async function bigBreath() {
      if (busy) return;
      busy++; lead?.done(); lead = null; out = 0; breathing = 0.01; present("lungs", 2); sound.play("whoosh", { gain: 0.4, rate: 0.6 });
      await wait(1.4); if (closed) return; breathing = 0; blow(1.6); bellows = 1; out = 3; bits.puff(V(...W.CANDLE).add(V(0, 0.8, 0.1)), 10, { size: 0.13, color: "#c9d2dc" }); wobble.head.kick(3);
      await wait(1.4); if (closed) return; out = 0; giggle(1.0, 4.2); bits.spark(V(...W.CANDLE).add(V(0, 0.9, 0.2)), 10, { size: 0.08 });
      await wait(0.6); if (closed) return; busy--; done();
    }
    /* Both arms up, the muscles fat. */
    async function beStrong(s) {
      if (busy) return;
      busy++; lead?.done(); lead = null; strong = 1; const one = s > 0 ? "flexL" : "flexR", other = s > 0 ? "flexR" : "flexL"; rig.to(one, 1); sound.play("creak", { gain: 0.6 }); bits.spark(V(s * 1.15, 3.4, 0.6), 9, { size: 0.08 });
      await wait(0.9); if (closed) return; rig.to(other, 1); sound.play("creak", { gain: 0.6, rate: 1.2 }); say("So strong!");
      await wait(0.5); if (closed) return; bits.spark(V(-s * 1.15, 3.4, 0.6), 9, { size: 0.08 }); wobble.head.kick(3);
      await wait(1.4); if (closed) return; rig.to(one, 0); rig.to(other, 0); strong = 0; giggle(0, 4.4); busy--; done();
    }

    /* ---------- his finds ---------- */
    const FOOD = ["apple", "carrot", "water"];
    async function ask() {
      const level = keep.rules("know").level;
      let next = pick(level, Math.random, asked);
      const known = (await sound.knows([next.line])).length > 0; if (closed || q || adv || busy || view === "bones" || zip.x < 0.95) return;
      // Without a voice he must see what is meant: of the guesses only those with something to give can be shown.
      if (!known && next.try && !FOOD.includes(next.try)) { const food = QUESTIONS.filter((x) => FOOD.includes(x.try) && right(x)[0] !== asked); next = food[Math.floor(Math.random() * food.length)]; next = { ...next, answer: right(next)[0] }; }
      q = next; task = new Task(app, { game: "body", skill: "know", item: q.try ? q.try + " " + q.answer : q.answer });
      for (const s of Object.values(fwd)) s.to = 0; revealed.clear(); layer++; go(!q.back ? "ask" : HEAD.includes(q.answer) ? "head" : "in");
      // Until the line has a voice, the part itself, or what he shall give, is seen beside its head.
      if (!known) { bubble = (q.try ? item[q.try].mesh : seenAs(q.answer)).clone(); bubble.traverse((o) => { o.userData = { deaf: true }; o.castShadow = false; o.visible = true; }); bubble.scale.setScalar(q.try ? 0.5 : Math.min(0.8, 0.28 / (CARRIED[q.answer] || 0.45))); bubble.position.set(q.back ? 0.85 : 0, q.back ? 4.0 : 3.55, q.back ? 0.9 : 2.2); doll.add(bubble); }
      if (q.back) { item[q.back].home.copy(aside(q.back)); organsUp.home(item[q.back]); sound.play("pop", { gain: 0.6 }); }
      goal ||= newGoal();
      if (q.back) lead = app.guide.do({ say: q.line, key: q.line, show: false, off: quiet, gave, at: atItem(item[q.back]), to: () => V(...I.AT[q.back]) });
      else {
        const others = CHOICES.filter((k) => !right(q).includes(k) && k !== q.answer).map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]);
        floatOut([q.answer, others[0][1], others[1][1]]); askLead();
      }
    }
    const gave = () => { if (!q) return; task.give(); glow(q.answer, 5); };
    // The other one is never shown: it only keeps the hand back until he has tried or waited.
    const askLead = (after = 0.6) => (lead = app.guide.find({ say: q.line, key: q.line, show: false, after, off: quiet, gave, among: [{ at: () => choices.find((c) => c.k === q.answer)?.at || V(0, 2.45, 2.2) }, {}], right: 0 }));
    /** The question is over, or he shut the suit on it: everything back to its place. */
    function over(showing = false) {
      if (!showing) trayAway();
      if (q?.back) { const it = item[q.back]; it.home.set(...I.AT[q.back]); it.slot = null; organsUp.slots.forEach((s) => { if (s.item === it) s.item = null; }); organsUp.home(it); }
      lead?.done(); lead = null; q = null; bubble?.removeFromParent(); bubble = null; flagAway();
    }
    const newGoal = () => { const g = new Goal(app, { up: root, at: [1.55, 5.75, 0.3], size: 0.6, rod: 1.6, bits, of: ["body", "body"] }); g.group.userData.name = "Star"; return g; };
    function answer(c) {
      if (!q) return;
      // Where he thinks it will be: the flag goes there, and then he tries it.
      if (q.try) { if (!flagAt) { c.pulse.kick(5); flagItem.mesh.visible = true; flagItem.x.set(c.at.x); flagItem.y.set(c.at.y); flagItem.z.set(c.at.z); flags.lay(flagItem, flags.slots.find((s) => s.name === c.k)); } return; }
      task.pick();
      if (c.k === q.answer) return found(V().copy(c.at), c);
      c.pulse.kick(8); ACT[c.k](); app.answer?.call(nameOf(partMesh(c.k))); missed();
    }
    function missed() {
      const n = task.miss(); sound.play("boing", { gain: 0.35 }); lead?.wrong(1);
      // From the second miss the right one is shown, and the hand is on it.
      if (n > 1) wait(1.8).then(() => { if (!closed && q) { task.give(); glow(q.answer, 5); bits.spark(spotOf(q.answer).setZ(0.9), 8, { size: 0.08 }); } });
    }
    async function found(from, c = null) {
      const part = q.answer, third = task.hit(); over(!!c); asked = part; busy++;
      // First the part itself, large and sparkling.
      if (c) { c.win = true; c.pulse.kick(9); } else { present(part, 1.8); glow(part, 7); }
      sound.play("tada", { gain: 0.7 }); bits.spark(from, 16, { size: 0.09 }); ACT[part](); app.answer?.call(nameOf(partMesh(part)));
      await wait(1.8); if (closed) return;
      if (c) { trayAway(); await wait(0.8); if (closed) return; }
      // Then the doll is glad of it: it claps, dances and giggles.
      go("all"); cheer = 2.2; giggle(0, 4.4); for (let i = 0; i < 5; i++) wait(0.3 + i * 0.3).then(() => { if (!closed) { sound.play("clack", { gain: 0.5, rate: 1.5 }); bits.spark(V(0, 3.1, 1.35), 5, { size: 0.07 }); } });
      await wait(0.7); if (closed) return;
      if (third) {
        goal ||= newGoal(); goal.won(); await goal.add(V(0, 3.1, 1.2)); if (closed) return;
        if (goal.n >= 3) { keep.star("body", "body"); const g = goal; goal = null; await g.give(() => V(0, 3.6, 1.0)); if (closed) return; g.close(); say("A star!"); await gift(); if (closed) return; }
      }
      await wait(1.2); if (closed) return; busy--; done();
    }
    async function gift() {
      const [name] = GIFTS.find(([n]) => !(mine().gifts || []).includes(n)) || [];
      if (!name || !keep.gift("body", name)) return void bits.spark(V(0, 3.6, 1.2), 24, { size: 0.1 });
      await stand_(name, true); if (!closed) bundle();
    }
    const given = [];
    let pile = null;
    /* However many stand in the garden, they are drawn as one piece, and each still answers by its name. */
    function bundle() {
      pile?.removeFromParent(); pile?.geometry.dispose(); pile = null;
      const list = [];
      for (const g of given) if (g.group.parent === root) { g.group.visible = true; g.group.traverse((o) => { if (o.isMesh && o.layers.mask & 1) list.push([o, g.group.userData.name]); }); }
      if (!list.length) return;
      let at = 0; const things = list.map(([m, name]) => ({ name, from: at, to: (at += m.geometry.attributes.position.count) }));
      pile = weld(list.map(([m]) => m), root, S, { keep: true }); pile.castShadow = false; pile.geometry.things = things;
      for (const g of given) if (g.group.parent === root) g.group.visible = false;
    }
    async function stand_(name, fresh) {
      const [, at, size] = GIFTS.find(([n]) => n === name); await thing(name);
      coarse(0.45); const made = await make(name, S, { one: true }); coarse(1); if (closed) return void made.free?.(); // Small in a garden: few faces are enough.
      const g = made.group; given.push(made);
      if (at) { g.position.set(...at); root.add(g); } else { g.position.set(0, 0.68, 0.78); N.cap.add(g); g.traverse((o) => (o.castShadow = false)); }
      g.scale.setScalar(size); g.userData.name = name[0].toUpperCase() + name.slice(1);
      if (fresh) { sound.play("shine", { gain: 0.8 }); bits.spark(g.getWorldPosition(V()), 18, { size: 0.1 }); await film.play(0.7, (t) => g.scale.setScalar(size * ease.back(t)), (t) => t); g.scale.setScalar(size); }
    }
    /* The little flag: where he thinks it will be. It stays where he put it until the thing has happened. */
    let flagAt = null;
    const flags = new Float(app, { up: organs, toward: V(0, 14, 5), sound: "tap", tap: (it) => flags.hop(it, 3), drop: (it, s) => { if (!s || !q?.try) return; flagAt = s.name; sound.play("fit", { gain: 0.8 }); wait(0.9).then(() => { if (!closed && q && flagAt) { trayAway(); invite(); } }); } });
    flags.front = 1.1;
    const flagItem = flags.add({ name: "flag", mesh: mesh(W.flag().build(), organs, false), home: [-0.98, 2.6, 1.1], reach: 0.36, high: 0.35 });
    for (const k of PARTS) for (const p of ZONES[k] || [I.AT[k]]) flags.slot({ name: k, at: [p[0], p[1], p[2] + 0.25], wide: 0.34 });
    flagItem.fixed = true; flagItem.mesh.visible = false;
    function flagAway() { if (flagItem.slot) { flagItem.slot.item = null; flagItem.slot = null; } flagItem.fixed = true; flagItem.mesh.visible = false; flagAt = null; }
    /* Now try it: the voice says what to do, and the hand shows it. */
    function invite() {
      if (!q?.try) return;
      lead?.done(); go("all");
      const kind = FOOD.includes(q.try) ? "feed" : q.try === "air" ? "blow" : q.try;
      lead = app.guide.do(DO[kind]({ key: "try " + q.try, after: 0.5, off: quiet, ...(kind === "feed" && { at: atItem(item[q.try]) }) }));
    }
    function tried(kind) {
      if (!q?.try || q.try !== kind || !flagAt) return;
      task.pick(); const from = V(...I.AT[q.answer]).setZ(0.9);
      if (flagAt === q.answer) return found(from);
      const again = [q.answer, flagAt, CHOICES.find((k) => k !== q.answer && k !== flagAt)];
      wait(0.2).then(() => { if (closed || !q) return; glow(q.answer, 6); bits.spark(from, 8, { size: 0.08 }); missed(); flagAway();
        // The three again: where will it be?
        lead?.done(); go("ask"); floatOut(again); askLead(1.8);
      });
    }

    /* ---------- tapping beside: back ---------- */
    touch.rest = {
      tap: (p) => home(p), // Where nothing is near, the engine lets the garden answer.
    };

    /* ---------- upright or lying ---------- */
    const place = (it) => { it.x.set(it.home.x); it.y.set(it.home.y); it.z.set(it.home.z); };
    function layout() {
      if (lying === wideScreen()) return;
      lying = wideScreen(); seen = ""; bench_.geometry = lying ? garden.shelf : garden.bench;
      for (const k of Object.keys(W.ON_BENCH)) { const it = item[k]; it.home.set(...(lying ? [...W.ON_SHELF[k], W.SHELF_Z] : [W.ON_BENCH[k], W.BENCH.y, W.BENCH.z])); it.scale = lying ? (k === "apple" ? 1.7 : 2) : 1; if (!it.eaten && !it.held && !it.slot) place(it); }
      for (const [k, it] of Object.entries(bone)) { const [x, y] = lieOf(k); it.home.set(x, y, 0.25); it.scale = lying ? 1.1 : 1; if (!it.laid && !it.held) place(it); }
      tray.position.set(lying ? 5.1 : 0, lying ? 3.0 : 2.45, lying ? 0.5 : 1.75); tray.scale.set(lying ? 2.3 : 1, lying ? 1.6 : 1, 1);
      for (const [i, c] of choices.entries()) { c.at.copy(choiceAt(i)); c.size = c.base * (lying ? 1.9 : 1); }
    }
    const choiceAt = (i) => (lying ? V(CHOICE_LYING[i], 3.0, 1.0) : V(CHOICE_X[i], 2.45, 2.2));

    /* ---------- every picture ---------- */
    let beat = 0, breath = 0, run_ = 0;
    const earS = new Spring(0, 3.4, 0.18), P = V();
    function step(dt, time) {
      if (closed) return;
      layout(); frame();
      const a = screen(0, 3, 0.4), b = screen(0, 4, 0.4); ppu = Math.hypot(a[0] - b[0], a[1] - b[1]) || ppu;
      // Lying down the shelf stands beside the doll only in the wide view: near to him, the three or a floating part have that place.
      bench_.visible = !lying || view === "all";
      for (const it of things.items) if (!it.eaten && it.name !== "flag") it.mesh.visible = bench_.visible;
      const z = clamp(pulled ? zip.x : zip.step(dt)), open = z > 0.04;
      if ((q || adv) && z < 0.4 && !busy && zip.to < 0.5) stop();
      flaps.forEach((f) => f.shape(z));
      const t = tabSpot(z); tab.scale.setScalar(clamp(34 / (0.17 * ppu), 1.5, 3)); tab.position.set(t.x - D.CHEST[0], t.y - D.CHEST[1], t.z - D.CHEST[2]); tab.rotation.z = !pulled && z < 0.5 && !busy ? Math.sin(time * 5) * 0.16 * Math.max(0, Math.sin(time * 0.9)) : 0;
      // Open, his tummy is glass. Arms and legs stay as they are until their bones or muscles are wanted.
      const thin = z > 0.3 && (revealed.has("bones") || revealed.has("muscles") || !!flexing || strong > 0 || adv === "lift");
      if (glassy !== z > 0.3) { glassy = z > 0.3; N.hips.body.material = glassy ? stage.paint.glass : stage.paint.solid; }
      if (bare !== thin) { bare = thin; const paint = thin ? stage.paint.glass : stage.paint.solid; for (const k of D.SKINNED) { N[k].body.material = paint; N[k].body.castShadow = !thin; } [...bonesIn, ...biceps].forEach((m) => (m.visible = thin)); }
      organs.visible = (open || peek > 0 || view === "head") && view !== "bones";
      // The slate is there only while he builds (and while the picture flies to it or away).
      board.visible = slate.visible = view === "bones" || (left === "bones" && time - flew < 1.2);
      // What would only crowd the picture waits until it is wanted.
      organ.nerves.visible = revealed.has("nerves") || q?.back === "nerves" || bead.some((b) => b?.way === WAY.nerve);
      for (const [k, it] of Object.entries(item)) if (CARRIED[k]) { it.fixed = (k === "brain" ? view !== "head" : view !== "in" || z < 0.6 || (HIDDEN.includes(k) && !revealed.has(k) && q?.back !== k)) || (!it.held && !inSight(it.mesh.getWorldPosition(P))); it.reach = CARRIED[k] * 0.5; }
      // What is out of this view cannot be taken: a tap beside the part he looks at must find nothing.
      for (const it of things.items) it.fixed = it.eaten || view !== "all" || (!it.held && !inSight(it.mesh.getWorldPosition(P)));
      for (const it of bonesUp.items) it.fixed = it.laid || view !== "bones" || (!it.held && !inSight(it.mesh.getWorldPosition(P)));
      // Breathing and the heart.
      breath += dt * 1.6; const air = Math.sin(breath) * 0.5 + 0.5;
      bellows = bellows > 0 ? Math.max(0, bellows - dt * 1.9) : bellows;
      if (breathing) { breathing = Math.min(1, breathing + dt * 0.9); bellows = -breathing; }
      const full = bellows < 0 ? -bellows : Math.min(1, bellows * 1.4);
      beatFast = Math.max(0, beatFast - dt);
      const slow = held?.name === "heart" && held.moved < 14 ? (holdFor += dt) > 0.6 : false, rate = slow ? 0.6 : running ? 1.4 + running * 2.2 : beatFast > 0 ? 2.2 : 1.1, was = beat;
      beat += dt * rate; const thump = Math.max(0, Math.sin(beat * Math.PI * 2)) ** 6;
      if (Math.floor(beat) !== Math.floor(was) && open && (slow || running || beatFast > 0 || fwd.heart.to)) sound.play("pulse", { gain: 0.7, rate: slow ? 0.75 : 1.1 });
      N.chest.body.scale.set(1 + air * 0.008 + full * 0.02, 1, 1 + air * 0.025 + full * 0.05);
      // The head: blinking, looking after his finger, sneezing, its lid.
      sneeze = Math.max(0, sneeze - dt);
      N.head.rotation.x = wobble.head.step(dt) * 0.12; N.head.rotation.z = Math.sin(time * 0.45) * 0.018;
      if (time > blinkAt) { rig.to("blink", 1); if (time > blinkAt + 0.14) { rig.to("blink", 0); blinkAt = time + 2.2 + Math.random() * 3; } }
      peek = Math.max(0, peek - dt); rig.to("cap", view === "head" && !busy ? 1 : Math.max(z, peek > 0 ? 0.75 : 0));
      const ear = earS.step(dt); N.ears.body.scale.set(1 + ear * 0.05, 1 + ear * 0.12, 1 + ear * 0.12);
      const finger = touch.held?.last || (time - touch.last < 2.5 && touch.spots.at(-1)?.slice(1));
      const eye = screen(0, 4.95, 0.8);
      look[0].to = finger ? clamp((finger[0] - eye[0]) / (2.4 * ppu), -1, 1) * 0.052 : Math.sin(time * 0.6) * 0.015; look[1].to = finger ? clamp((eye[1] - finger[1]) / (2.4 * ppu), -1, 1) * 0.045 : 0;
      N.irises.position.set(irisAt.x + look[0].step(dt), irisAt.y + look[1].step(dt), irisAt.z);
      const mouth = clamp(jawS.step(dt) + Math.abs(chew.step(dt)) * 0.14); N.jaw.visible = mouth > 0.06; N.jaw.scale.set(0.7 + mouth * 0.4, Math.max(0.06, mouth), 1);
      if (wave > 0) { wave -= dt; rig.to("waveR", wave > 0.5 ? 0.85 + Math.sin(time * 11) * 0.15 : 0); }
      doll.rotation.z = wobble.body.step(dt) * 0.02; doll.position.y = 0;
      // Glad: it claps and dances where it stands.
      if (cheer > 0) {
        cheer = Math.max(0, cheer - dt); const on = cheer > 0.25 ? 1 : 0, clap = on * (0.82 + 0.18 * Math.sin(time * 19));
        rig.to("clapL", clap); rig.to("clapR", clap); doll.position.y = on * Math.abs(Math.sin(time * 7)) * 0.2; doll.rotation.z += on * Math.sin(time * 7) * 0.05; wave = 0;
      }
      if (running) {
        running = Math.min(1, running + dt / 3.5); const was = run_; run_ += dt * (5 + running * 9); const a = Math.sin(run_);
        rig.to("kickL", Math.max(0, a)); rig.to("kickR", Math.max(0, -a)); doll.position.y = Math.abs(a) * 0.18;
        if (Math.sign(a) !== Math.sign(Math.sin(was))) sound.play("tap", { gain: 0.4, rate: 0.7 });
      } else if (run_) { run_ = 0; rig.to("kickL", 0); rig.to("kickR", 0); }
      rig.step(dt);
      // The biceps gets thick as the elbow bends.
      [["flexL", 0], ["flexR", 1]].forEach(([k, i]) => { const f = clamp(rig.t[k].x); biceps[i].scale.set(1 + f * (0.75 + strong), 1 - f * 0.2, 1 + f * (0.75 + strong)); });
      organsUp.step(dt); things.step(dt); bonesUp.step(dt); flags.step(dt); trayStep(dt, time);
      // Down the pipe it tumbles, then round and round in the tummy, smaller and smaller.
      if (ride) {
        const m = ride.it.mesh, t = (ride.t += dt), churn = Math.max(0, t - 1.3);
        along(WAY.swallow, t / 1.3, m.position); m.position.z += 0.3; m.position.x += Math.sin(churn * 7) * 0.14 * Math.min(1, churn * 2); m.position.y += (Math.cos(churn * 7) - 1) * 0.1 * Math.min(1, churn * 2) - 0.1;
        m.rotation.z = t * 6; m.scale.setScalar(ride.it.name === "apple" ? 0.66 - Math.min(0.3, churn * 0.1) : 0.55 - Math.min(0.25, churn * 0.08));
      }
      // All six together: the skeleton hops and sways, its skull nods, its arm waves and its leg kicks.
      if (dance > 0) {
        dance = Math.max(0, dance - dt); const on = Math.min(1, dance * 2, (4 - dance) * 3), sway = Math.sin(time * 4) * 0.3 * on, hop = Math.abs(Math.sin(time * 8)) * 0.22 * on;
        for (const [k, b] of Object.entries(bone)) {
          b.mesh.position.x += sway * (k === "foot" ? 0.3 : k === "leg" ? 0.6 : 1); b.mesh.position.y += k === "foot" ? 0 : hop;
          b.mesh.rotation.z += on * (k === "skull" ? Math.sin(time * 8) * 0.3 : k === "arm" ? 0.9 + Math.sin(time * 12) * 0.5 : k === "leg" ? Math.max(0, Math.sin(time * 8)) * 0.6 : Math.sin(time * 4) * 0.12);
        }
      }
      // Each organ moves as it does.
      for (const k of Object.keys(organ)) {
        const m = organ[k], s = bright[k].step(dt), size = item[k] && CARRIED[k] ? item[k].size.x : 1; let x = 1, y = 1;
        if (k === "heart") x = y = 1 + thump * 0.13;
        if (k === "lungs") { x = 1 + air * 0.03 + full * 0.12; y = 1 + air * 0.045 + full * 0.2; }
        if (k === "diaphragm") { y = 1 - air * 0.3 - full * 0.6; m.position.y = I.AT.diaphragm[1] - air * 0.03 - full * 0.13; }
        if (k === "bladder") x = y = 1 + pee * 0.35;
        if (k === "intestines") { x = 1 + Math.sin(time * 2.2) * 0.008; y = 1 - Math.sin(time * 2.2) * 0.008 + wobble.intestines.step(dt) * 0.05; }
        if (k === "stomach") { m.rotation.z = wobble.stomach.step(dt) * 0.12; x = 1 + Math.sin(time * 1.3) * 0.012; }
        if (k === "bones") m.position.x = wobble.bones.step(dt) * 0.03;
        const out_ = fwd[k]?.step(dt) || 0, g = size * s * (q && glows(k, time) ? 1 + Math.abs(Math.sin(time * 4)) * 0.12 : 1) * (1 + out_ * (k === "lungs" ? 0.25 : 0.7));
        m.scale.set(g * x, g * y, g);
        // Forward and toward the middle, out of the crowd. The kidneys are a pair round the middle, so they only grow apart.
        const it = item[k], at = I.AT[k];
        if (fwd[k] && k !== "brain") {
          const px = it ? it.x.x : at[0], py = it ? it.y.x : at[1], pz = it ? it.z.x : at[2];
          m.position.set(k === "kidneys" ? px * (1 + out_ * 0.3) : px * (1 - out_ * 0.6), py + (2.85 - py) * out_ * 0.4, pz + out_ * 0.9);
        }
      }
      for (let i = 0; i < 28; i++) {
        const d = bead[i]; if (!d) continue;
        d.t += dt; if (d.t > d.long) { bead[i] = null; put(beads, i, 0, -9, 0, 0); continue; }
        if (d.t < 0) continue;
        along(d.way, d.t / d.long, at_.position); put(beads, i, at_.position.x, at_.position.y, at_.position.z, d.size * (1 + Math.sin(d.t * 14) * 0.12));
      }
      // The windmill, the candle, the potty, the sky.
      spin = mix(spin, 0.55, 1 - Math.exp(-dt * 0.7)); wheel.rotation.z -= spin * dt;
      out = Math.max(0, out - dt); const f = out > 0 ? 0 : 1; if (f && fire.scale.y < 0.1) sound.play("pop", { gain: 0.25, rate: 1.6 });
      fire.scale.set(f, f * (1 + Math.sin(time * 13) * 0.08 + Math.sin(time * 7.3) * 0.06), f); fire.visible = f > 0; fire.rotation.z = Math.sin(time * 5) * 0.06;
      tub.position.y = W.POTTY[1] + Math.abs(tubHop.step(dt)) * 0.12;
      sky.step(dt);
      for (let i = 0; i < 3; i++) put(clouds, i, ((((time * 0.22 + i * 9.7) % 28) + 28) % 28) - 14, 6.7 + (i % 2) * 0.9, -13 - i, 1 - i * 0.12);
      for (let i = 0; i < 3; i++) put(birds, i, ((((time * 0.6 + i * 1.1 + (i === 2 ? 13 : 0)) % 26) + 26) % 26) - 13, 5.4 + (i % 2) * 0.45 + Math.sin(time * 0.8 + i) * 0.25, -8 - i * 0.4, 1, Math.sin(time * 7 + i * 2) * 0.18);
      if (!q && !adv && !busy && view !== "bones" && z > 0.95 && time > nextAsk && time - touch.last > 4 && !touch.held) { nextAsk = time + 12; nextTurn(); }
    }
    const glows = (k) => task && task.misses >= 2 && q?.answer === k && !q.try;

    /* Left alone in free play, it shows that it lives. (What he is to do is said and shown by the guide.) */
    const zipLead = () => (lead = app.guide.do({
      say: "Pull the zip!", at: tabAt, to: () => V(0, D.tabY(0.75), D.zipFront(D.tabY(0.75)).z), after: 2.6, off: () => pulled || view === "bones",
    }));
    const end = idle(app, (n) => {
      if (busy || adv || q) return;
      if (view === "bones") return void Object.values(bone).filter((b) => !b.laid).slice(0, 1).forEach((b) => bonesUp.hop(b, 4));
      if (zip.x < 0.5) return void (lead || zipLead());
      if (view !== "head" && n % 2) { present("heart"); glow("heart", 4); beatFast = 3; } else wave = 1.5;
    }, { after: 8, off: () => !!busy });

    /* ---------- coming in ---------- */
    stage.show({ group: root, light: { ...morning.light, shade: 9 }, round: W.ROUND, sky });
    frame(true); rig.set("cap", zip.x); step(0.001, stage.time); stage.steps.add(step);
    (async () => { for (const name of mine().gifts || []) await stand_(name, false); if (!closed) bundle(); })();
    if (mine().part?.body > 0) goal = newGoal();
    if (zip.x < 0.5) zipLead(); else view = "in", frame(true);
    const on = (s) => ({ x: s[0], y: s[1] }); // For the plays: where on the screen each thing is.
    this.see = () => ({
      zip: zip.x, view, busy, adv, q: q && { level: q.level, answer: q.answer, back: q.back || null, try: q.try || null }, stars: keep.stars("body"), n: goal?.n || 0, pee, flag: flagAt, choices: choices.map((c) => c.k),
      at: (k) => { const c = view === "ask" && choices.find((c) => c.k === k); if (c) return on(stage.spot(c.at)); const it = item[k] || bone[k] || (k === "flag" ? flagItem : null); if (it) return on(stage.spot(it.mesh.getWorldPosition(V()).add(V(0, it.high * it.scale, 0)))); if (k === "muscles") return on(stage.spot(muscleAt(1))); if (zoneAt[k]) return on(stage.spot(zoneAt[k]())); if (k === "zip") return on(stage.spot(tabAt())); if (k === "mouth") return on(screen(0, 4.2, 1.15)); return on(screen(...(I.AT[k] || [0, 3, 0]))); },
      slot: (k) => on(screen(W.SLATE_AT[0] + W.BONES[k].on[0], W.BONES[k].on[1], W.SLATE_AT[2] + 0.12)),
      slotOf: (k) => on(screen(...I.AT[k])), foot: () => on(stage.spot(foot())), hand: () => on(stage.spot(hand())), head: () => on(screen(0, 5.3, 0.9)), tummy: () => on(screen(0, 3.25, 0.7)),
      bones: Object.values(bone).filter((b) => b.laid).length, gifts: given.length,
    });
    return {
      see: this.see,
      close() {
        closed = true; end(); stage.steps.delete(step); offs.forEach((f) => f()); organsUp.close(); things.close(); bonesUp.close(); flags.close(); goal?.close(); bits.close(); rig.close?.();
        appleThing.free?.(); given.forEach((g) => g.free?.()); clearTray(); eyeShape?.dispose();
        root.traverse((o) => o.isMesh && o.geometry?.dispose()); beads.dispose(); clouds.dispose(); birds.dispose();
      },
    };
  },
};
