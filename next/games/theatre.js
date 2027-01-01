/* The little theatre: he reads the printed card and puts the right actor on the stage; then the show happens. One word, later two, later a whole line with an actor and a place (theatre-lines.js).
   The curtain is closed, the card hangs on two cords, three things wait on their trolleys. He pulls one onto the boards, or touches it and it rolls there by itself.
   Right: the curtain opens, the view glides to the stage, the thing does a little show that suits it (never the same twice in a row), a third of the star. Touched during the show it answers; a touch elsewhere after a second goes on. Not right: it bows, the audience giggles, it says its own name and rolls back. The same rule of help as everywhere (task.js).
   What he is asked, and when, is the guide's work (engine/guide.js): "Read the card!", and the hand only when he is quiet or has missed twice. In a line: first the actor, and once the right one waits, its place. The very first card has one thing only: the hand shows it.
   Three thirds: the star comes big to the middle of the stage, the house jumps, paper falls, those who performed bow, and it flies to its place in the arch. Each star of today brings something new into the house.
   Behind the curtain is another place for every word (theatre-scenes.js). Going away in the middle of a card, he finds the same card and the same three things; a touch that comes while something still moves is kept and taken as his answer.
   carry.js holds them; its way of lifting, of finding a place and of going home is replaced here, because these stand lower than the stage and it would snap them up to it.
   Lines: "Read the card!", and the pairs and lines in theatre-lines.js. */
import { Box3, Color, Group, Mesh, Vector3 } from "../engine/three.js";
import { C, like } from "../engine/colors.js";
import { cloud } from "../engine/life.js";
import { Part, can, lathe, plate, rect, ring, star } from "../engine/shape.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Carry, around } from "../engine/carry.js";
import { Pip } from "../engine/pip.js";
import { Goal } from "../engine/goal.js";
import { Bits } from "../engine/bits.js";
import { Task } from "../engine/task.js";
import { actor } from "../engine/looks.js";
import { word, wide } from "../engine/print.js";
import { THINGS, sounds } from "../engine/words.js";
import { thing } from "../things/index.js";
import * as T from "./theatre-stage.js";
import { question } from "./theatre-lines.js";
import { sceneFor } from "./theatre-scenes.js";

const V = new Vector3(), P = (...a) => new Vector3(...a), WARM = "#ffe9cb", FRONT = new Vector3(0, 0, 1), never = new Promise(() => {});
// Where he sits in or on a place, as high as the thing is built.
// Which show suits which thing. Everything else gets one of the other tricks.
const SUITS = { hoop: "cat dog fox pup ram yak rat frog chick hen bug ant crab", sail: "duck fish sub ship tub bath log shell fin", roll: "pig bun nut can tin jam pot egg ring drum top bell", drive: "van bus truck", fly: "jet moth wing bat flag hat cap" };
const TRICKS = ["trapdoor", "grow", "three", "confetti", "cloud"];
const SEAT = { box: 0.34, bed: 0.46, van: 0.64, tub: 0.42, bus: 0.85, net: 0.4, pan: 0.18, web: 0.42 }, BIG = { pan: 1.65, bed: 1.6, bus: 1.25, web: 1.25, van: 1.3 };

export default {
  id: "theatre", skills: ["read"],
  /** The house is built and the things that can be on a card are fetched before he comes. */
  ahead: (how, app) => Promise.all([T.ahead(app.stage.wide / app.stage.high > 1.2), ...Object.values(THINGS).flat().map((w) => thing(w).catch(() => {}))]),
  async open(app) {
    const { stage, touch, sound, keep, film } = app, S = stage.paint.solid, th = await T.theatre(app, stage.wide / stage.high > 1.2), { group } = th, bits = new Bits(stage), offs = [];
    stage.show(th.place);
    let alive = true, busy = true, q = null, task = null, solved = null, side = false, framing = "pick", hurry = false, lead = null, turn = (keep.stars("gus", "theatre") * 3) % 7, kept = null, big = null, opened = true, tricks = Math.floor(Math.random() * 5), was = [0, 0], hw = 2.78;
    let live = 0, answered = 0, cheer = 0, shown = null, played = ""; // live: since when the show runs.
    let seen = false; // he can have seen the card
    let card = null, places = [], figs = [], cast = keep.own("gus")["theatre-cast"] || [], shelf = null, spotOn = null, spotlit = false;
    const skip = [], wait = (s) => film.wait(hurry ? s * 0.2 : s), play = (s, f, c) => film.play(hurry ? s * 0.3 : s, f, c);
    const say = async (line, how) => { await sound.say(line, how); if (!alive) await never; };
    const open = new Spring(0, 1.5, 0.85), rise = new Spring(0, 1.4, 0.8), dusk = new Spring(0, 0.9), sway = [new Spring(0, 1.4, 0.18), new Spring(0, 1.4, 0.18)], shake = new Spring(0, 1.8, 0.15), pull = new Spring(0, 2, 0.45), down = new Spring(0, 2.2, 0.7), tug = new Spring(0, 2.4, 0.35), swing = new Spring(0, 1.1, 0.14);
    const at = { x: new Spring(0, 3.4, 0.8), y: new Spring(0, 3.4, 0.8), w: new Spring(0, 3.6, 0.7), h: 1 }, glow = [...Array(9)].map(() => 0), tint = new Color();
    const own = (part, to = group) => { const m = new Mesh(T.whole(part).build(), S); m.castShadow = true; to.add(m); return m; };
    const lamp = own(T.lamp()), cords = own(T.cords()), pole = own(T.rope());
    lamp.castShadow = false; lamp.userData.deaf = true; /* Behind the letters: it has no name. */
    const pip = new Pip(app, { up: group, at: [2.55, 0, 1], size: 0.8, yaw: -0.35 });
    const hang = () => { const g = new Goal(app, { up: group, at: [0, 4.3, 0.93], size: 0.9, bits, rod: 0.75, of: ["gus", "theatre"] }); g.group.userData.name = "Star"; return g; };
    let goal = hang();
    // The view glides a little faster here; other places get theirs back.
    // The stars of today, up in the arch, and what they have brought into the house.
    const today = () => { const t = keep.own("gus")["theatre-today"]; return t && t[0] === keep.today() ? t[1] : 0; }, sunny = new Color(), dusky = new Color(), whoAt = new Vector3();
    const eyes = ["x", "y", "z", "w", "h", "pitch"].map((k) => [stage.eye[k], stage.eye[k].stiff]); for (const [e] of eyes) e.stiff = 1.25;
    th.studs.count = Math.min(8, today()); th.gift(today());
    sound.ready("swish", "ratchet", "paper", "roll", "grab", "wood", "clap", "pop", "whoosh", "tada", "knock", "ting", "squeak", "chime", "sparkle", "grow", "steam", "slide", "rustle", "boing", "giggle", "splash", "splosh", "horn");

    // ---------- where everything stands, upright or sideways ----------
    const spots = () => (side ? [[-5, 1.45, 1.6], [-5, -0.95, 1.6], [5, -0.95, 1.6]] : [[-1.96, -1.85, 2.4], [0, -1.85, 2.4], [1.96, -1.85, 2.4]]), pipAt = () => (side ? [5, 1.45, 1.6] : [1.0, -2.95, 2.9]); // His own place: sideways the fourth side stage, upright under the shelf.
    function layout() {
      was = [stage.wide, stage.high]; const next = stage.wide / stage.high > 1.2;
      if (next !== side || !shelf) { side = next; hw = T.half(side); th.size(side); }
      shelf?.removeFromParent(); shelf?.geometry.dispose(); shelf = T.shelves(app, side ? [...spots(), pipAt()] : spots(), !side); group.add(shelf); th.pools(spots());
      pip.group.position.set(...pipAt()); pip.group.scale.setScalar(side ? 1.15 : 0.8);
      th.hall.position.set(0, side ? -2 : -3.75, side ? 2.5 : 4.1);
      put.forEach((x, i) => x.at.setX((i ? 1 : -1) * (side ? 2.65 : 1.55))); places.forEach((x, i) => (x.g.position.x = put[i].at.x));
      for (const it of tray.items) { it.place.set(...spots()[it.spot]); if (!it.slot && !it.held && !it.gone) tray.send(it, it.place); }
    }
    // Choosing: all of the theatre, what waits, and the heads in the first row. The show: the opening fills the screen.
    // The view is asked for only when something about it changes, so that a finger can turn it.
    let framed = "";
    function frame(now) {
      const key = `${framing} ${side} ${stage.wide} ${stage.high} ${Object.values(stage.room)}`;
      if (!now && key === framed) return; framed = key;
      if (framing === "show") {
        const show = [[0.25 - hw, -0.3, -0.6, hw - 0.25, 3.6, 0.7]];
        if (!side) show.push([-1.6, -3.3, 4.1, 1.6, -2.9, 4.4]); // Upright there is room under the stage: the first row, clapping.
        return stage.look(stage.fit(show, { pitch: side ? 0.07 : 0.12, edge: 2 }), now);
      }
      const boxes = [[-hw - 0.25, -1.3, -0.3, hw + 0.25, 5.18, 1.5], ...spots().map(([x, y, z]) => [x - 0.95, y - 0.2, z - 0.4, x + 0.95, y + 1.95, z + 0.6])];
      boxes.push(side ? [-3.4, -1.95, 2.6, 3.4, -1.6, 2.9] : [-2.6, -3.3, 4.1, 2.6, -2.7, 4.4]);
      stage.look(stage.fit(boxes, { pitch: side ? 0.12 : 0.17, edge: 4 }), now);
    }

    // ---------- the card ----------
    function newCard(rows) {
      const long = rows.length > 1, high = Math.min(long ? (side ? 0.95 : 0.8) : 1.4, (side ? 5.6 : 4.55) / Math.max(...rows.map((r) => wide(r, 1)))), w = Math.max(2.6, Math.max(...rows.map((r) => wide(r, high))) + 0.6), h = long ? high * 1.96 + 0.2 : high * 1.02 + 0.25;
      const g = new Group(), board = T.card(app, w, h), ys = long ? [high * 0.46, -high * 0.46] : [0], text = new Part(), words = [], letters = [];
      rows.forEach((row, i) => {
        text.join(word(row, { high, round: 0.006 }), [0, ys[i], 0.05]);
        let x = -wide(row, high) / 2;
        // print.js has no full stop, so the sentence gets its own: a round dot on the line.
        if (row.endsWith(".")) text.add(plate(rect(high * 0.11, high * 0.11, high * 0.055), 0.03, 0.004), like(C.ink, "#141b2c"), [x + wide(row.slice(0, -1), high) + high * 0.09, ys[i] - high * 0.195, 0.05]);
        for (const part of row.split(" ")) {
          const clean = part.replace(".", ""), wd = wide(clean, high); words.push({ x: x + wd / 2, y: ys[i], w: wd });
          let c = x; for (const s of sounds(clean.toLowerCase())) { const sw = wide(s, high); letters.push({ s, x: c + sw / 2, y: ys[i], w: sw }); c += sw; }
          x += wide(part + " ", high);
        }
      });
      const ink = new Mesh(text.build([0, 0, 0], 0), S); ink.userData.deaf = true; /* Never a word said before he has read it. */ g.add(board, ink, lamp); lamp.visible = false; at.w.set(0); group.add(g);
      down.set(0); down.to = 1; swing.kick(0.5); sound.play("paper", { gain: 0.7 });
      return { g, w, h, high, words, letters, y: (long ? 3.52 : 3.42) - h / 2, run: null, free: () => { g.remove(lamp); group.add(lamp); lamp.visible = false; g.removeFromParent(); board.geometry.dispose(); ink.geometry.dispose(); } };
    }
    const light = (s) => { if (at.w.x < 0.05) { at.x.set(s.x); at.y.set(s.y); } at.x.to = s.x; at.y.to = s.y; at.w.to = s.w + 0.1; };
    /** The letters of the card light up one after the other, with their sounds; a line, word by word. */
    async function sweep() {
      const c = card; if (!c) return; const run = (c.run = {}), line = q.kind === 3;
      for (const s of line ? c.words : c.letters) { light(s); if (line) sound.play("knock", { gain: 0.3 }); else sound.letter(s.s); await wait(line ? 0.34 : 0.52); if (c.run !== run || card !== c) return; }
      at.w.to = 0;
    }
    /** The line once more, each word lighting as it is said: evenly over the length of its recording. */
    async function readback(how) {
      const c = card, run = (c.run = {}); let long = q.line.split(" ").length * 0.42;
      try { const id = (await sound.words())[q.line.toLowerCase().replace(/[^a-z0-9' ]/g, "")], dir = id.startsWith("n/") ? "../sounds/voice/" + id.slice(2) : "../../audio/learn/voice/" + id; long = (await sound.fetch(new URL(dir + ".mp3", import.meta.url).href)).duration; } catch (_) {}
      const said = say(q.line, how);
      for (const s of c.words) { if (c.run !== run || card !== c) return; light(s); await film.wait(long / c.words.length); }
      await said; at.w.to = 0;
    }

    // ---------- the trolleys ----------
    const tray = new Carry(app, { up: group, off: () => busy, sound: "wood", pick: (it) => { it.fig.g.getWorldPosition(V); pip.look(() => it.mesh.position.clone().setY(it.mesh.position.y + 0.9)); }, drop: (it, s) => s && dropped(it, s), tap: (it) => { if (!busy) take(it); } });
    const boards = tray.slot({ name: "boards", at: [0, 0, 0.95] }), waits = tray.slot({ name: "waits", at: [0, 0, 1.15], wait: true }), put = [-1.55, 1.55].map((x, i) => tray.slot({ name: "place " + i, at: [x, 0, 1.22], i }));
    tray.lift = (it, p) => { const c = p.on(V.set(0, 0, it.place.z), FRONT); if (!c) return; it.x.to = c.x; it.y.to = c.y - it.high + 0.2; it.z.to = it.place.z; for (const s of [it.x, it.y, it.z]) s.stiff = 4.6; };
    // Over the theatre it goes to the boards, or to the place under it; nearer its own shelf it goes home.
    tray.near = (it) => (Math.abs(it.x.to) < hw + 0.35 && (side || it.y.to > it.place.y + 0.85) ? (q.kind < 3 ? boards : Math.abs(it.x.to) < 0.55 ? waits : put[it.x.to < 0 ? 0 : 1]) : null);
    tray.home = (it) => { if (it.slot) { it.slot.item = null; it.slot = null; } tray.send(it, it.place); };
    function cart(fig, i, spot) {
      const { g, axle } = T.trolley(app, group), from = P(...spots()[spot]); fig.g.position.y = 0.36; g.add(fig.g);
      const it = tray.add({ name: fig.said, mesh: g, home: [from.x < -0.5 ? from.x - 6 : from.x > 0.5 ? from.x + 6 : -7, from.y, from.z], high: 0.85 });
      Object.assign(it, { fig, i, spot, axle, place: from, tried: false }); it.home.y = -9; tray.send(it, from); // Its floor is where it is sent: carry.js would hold it on one level.
      // While something still moves it cannot be taken; but the last one he touched is remembered, once he can have seen the card: the last tap at the show before is no answer to the next word.
      it.early = touch.add({ at: () => g.position.clone().setY(g.position.y + 0.8), first: true, off: () => !busy || it.gone || it.fixed, box: () => around(stage, g, g.position.clone().setY(g.position.y + 0.8)), shape: () => g, down: () => { if (seen) kept = it; it.y.kick(1.3); sound.play("tap", { gain: 0.35 }); } });
      return it;
    }
    const leave = (it) => { if (it.gone) return; if (it.slot) { it.slot.item = null; it.slot = null; } it.fixed = true; tray.send(it, P(it.place.x < 0 ? -9 : 9, it.place.y, it.place.z)); it.away = 0.8; };
    const tell = (it) => { sound.say(it.fig.said); tray.hop(it, 2); it.fig.act?.(film); };

    /** Something goes on an arc to a place of the stage. */
    function hop(o, to, { seconds = 0.55, high = 0.9, size = o.scale.x } = {}) { const a = o.position.clone(), k = o.scale.x, b = to.clone ? to : P(...to); return play(seconds, (t) => { const e = ease.inOut(t); o.position.lerpVectors(a, b, e); o.position.y += Math.sin(Math.PI * e) * high; o.scale.setScalar(mix(k, size, e)); }, (t) => t); }
    const seat = (i) => places[i].g.position.clone().add(P(0, SEAT[q.places[i]] * (BIG[q.places[i]] || 1.4), q.places[i] === "web" ? 0.3 : q.places[i] === "bed" ? 0.2 : 0.05));
    // Touched, or taken up from an early touch: it rolls where it belongs.
    function take(it) { if (it.tried) return void tell(it); sound.play("roll", { gain: 0.45 }); tray.lay(it, q.kind === 3 ? waits : boards); }
    function dropped(it, s) {
      if (busy) return tray.home(it);
      if (it.tried) { tray.home(it); return void tell(it); }
      sound.play("roll", { gain: 0.35, rate: 1.15 });
      if (s.wait) return;
      judge(it, s);
    }
    // What he is asked now: who is meant; in a line, once the right one waits, where to.
    const there = () => q.kind === 3 && waits.item?.i === q.right;
    function ask() {
      const to = there();
      lead = app.guide.find({ key: to ? "theatre place" : "theatre", wait: q.example ? 4 : 7, say: () => { swing.kick(0.7); return sound.say(q.example ? "Find the cat!" : "Read the card!"); }, right: to ? q.at : q.right, off: () => busy, gave: () => task.give(),
        among: to ? places.map((p) => ({ at: () => P(p.g.position.x, 0.6, 0.7), hop: () => p.kick.kick(4) })) : tray.items.map((it) => ({ at: () => it.mesh.position.clone().setY(it.mesh.position.y + 0.8), hop: () => tray.hop(it, 2.2) })) });
      lead.to = to;
    }
    async function judge(it, s) {
      task.pick(); busy = true; kept = null; at.w.to = 0; card.run = null; const right = it.i === q.right && (q.kind < 3 || s.i === q.at), fig = it.fig;
      pip.look(() => fig.g.getWorldPosition(V));
      await wait(0.42);
      if (q.kind === 3) { group.attach(fig.g); sound.play("boing", { gain: 0.45 }); await hop(fig.g, seat(s.i), { size: 0.66 }); places[s.i].kick.kick(-3); sound.play("wood", { gain: 0.6 }); }
      if (right) {
        lead.done(); lead = null;
        const third = task.hit(); if (third) goal.won();
        keep.put("gus", "theatre-card", null);
        await perform(it, s, third);
        solved();
      } else {
        const n = task.miss();
        it.tried = it.i !== q.right; save();
        await bows(it);
        const early = kept; await help(n); kept = early; // Another one tapped right after the miss is his next answer; what he taps while he is being helped is none.
        busy = false;
        ask(); lead.missed = n - 1; lead.wrong(it.i);
      }
    }

    /* The card he is at, kept while he is away: the same word with the same three things when he comes back. */
    const save = () => q.example || keep.put("gus", "theatre-card", { level: keep.level("read"), q, misses: task.misses, tried: tray.items.filter((x) => x.tried).map((x) => x.i) });
    // ---------- not this one: it bows, they giggle, it says who it is, and goes back ----------
    async function bows(it) {
      const fig = it.fig, g = fig.g;
      const said = say(fig.said);
      await play(0.9, (t) => { g.rotation.x = Math.sin(Math.PI * clamp(t * 1.4 - 0.2)) * 0.6; }, (t) => t);
      sound.play("giggle", { gain: 0.6 }); for (const a of th.guests) a.clap = 0.35;
      await Promise.race([said, wait(1.2)]); await wait(0.25);
      if (q.kind === 3) { sound.play("boing", { gain: 0.35, rate: 0.85 }); await hop(g, it.mesh.position.clone().setY(it.mesh.position.y + 0.36), { size: 1 }); it.mesh.attach(g); g.position.set(0, 0.36, 0); g.rotation.set(0, 0, 0); }
      it.tried = it.i !== q.right; tray.home(it); sound.play("roll", { gain: 0.4 }); pip.look(null);
      await wait(0.45);
    }
    /* After the first miss: the letters, then everybody says who they are. After the second: the card slowly. Then the question again, and the guide shows the right one. */
    async function help(n) {
      await sweep();
      if (n === 1) for (const it of [...tray.items].sort((a, b) => a.spot - b.spot)) { tray.hop(it, 2.2); await Promise.all([say(it.fig.said), wait(0.75)]); }
      else if (q.kind === 3) await readback(); else await Promise.all([say(q.line, { slow: true }), wait(1.1)]);
    }

    // ---------- the show ----------
    function curtainTo(k) { open.to = k; pull.to = k; sound.play("swish", { gain: 0.6 }); sound.play("ratchet", { gain: 0.35 }); pip.hands(k ? 2.6 : 0.25, 2.4); if (k) pip.hop(2.2); wait(0.7).then(() => pip.hands(0.25)); }
    const clap = () => { sound.play("clap", { gain: 0.7 }); cheer = 1.5; for (const a of th.guests) a.clap = 1.4; };
    /** The curtain opens, the house lights go down, a light finds the stage and the view glides to it. */
    function lights(on) { dusk.to = on ? 1 : 0; spotlit = on; rise.to = on && th.scene().waves ? 1 : 0; if (on) sound.play("slide", { gain: 0.35 }); curtainTo(on ? 1 : 0); framing = on ? "show" : "pick"; }
    const MID = [0, 0, -0.6];
    const drop = (f) => { f.free(); figs = figs.filter((x) => x !== f); };
    const sizeOf = (o) => new Box3().setFromObject(o).getSize(new Vector3());
    // How much it grows for the show: about two thirds as high as the opening, and never wider than half of it.
    const grown = (o, high = 2.15) => { const b = sizeOf(o), k = o.scale.x; return k * clamp(Math.min(high / b.y, (hw * 1.1) / b.x), 0.8, 3.2); };
    /** One part of a world made for a show; gone() takes it away. */
    const prop = (part) => { const m = own(part); m.gone = () => { m.removeFromParent(); m.geometry.dispose(); }; return m; };
    const rest = (g, k) => { g.position.set(...MID); g.rotation.set(0, 0, 0); g.scale.setScalar(k); };
    /* Every show: it arrives (the beginning), something happens that he did not expect, and it ends facing us, doing what it does. k: its size; hh: half its height then. */
    const SHOWS = {
      async hoop(fig, k) {
        const h = prop(new Part("Ring").add(ring(1.2, 1.02, 0.16, 0.06, 36), C.red, [0, 0, 0], [90, 0, 0]).add(ring(1.23, 1.17, 0.2, 0.035, 36), C.gold, [0, 0, 0], [90, 0, 0]));
        h.rotation.y = 1.05; await Promise.all([hop(fig.g, [-1.9, 0, -0.6], { high: 0.5, size: k * 0.62 }), play(0.55, (t) => h.position.set(0, mix(5, 1.3, ease.back(t)), -0.6))]);
        sound.play("whoosh"); const leap = hop(fig.g, [1.9, 0, -0.6], { seconds: 0.75, high: 1.2 }); await wait(0.37);
        sound.play("chime"); stage.jolt(0.6); bits.spark(P(0, 1.3, -0.3), 26, { fast: 5, size: 0.08 }); bits.paper(P(0, 1.5, -0.3), 24); play(0.4, (t) => { h.scale.setScalar(Math.max(0.01, 1 - t)); h.rotation.z = t * 6; }); await leap;
        await hop(fig.g, MID, { seconds: 0.45, high: 0.7, size: k }); h.gone(); fig.act?.(film, 1.1); await wait(0.35);
      },
      async sail(fig, k) {
        const g = fig.g, at = (x, y, lean) => { g.position.set(x, y, -0.6); g.rotation.z = lean; };
        sound.play("splash"); const from = g.position.clone(), s0 = g.scale.x;
        await play(0.65, (t) => { g.position.lerpVectors(from, P(-1.3, 0.12, -0.6), t); g.position.y += Math.sin(Math.PI * t) * 0.9; g.scale.setScalar(mix(s0, k * 0.95, t)); });
        await play(0.8, (t) => at(mix(-1.3, 0, t), 0.12 + Math.sin(t * 9) * 0.1, Math.sin(t * 9) * 0.16), (t) => t);
        sound.play("splosh"); await play(0.7, (t) => { const u = Math.sin(Math.PI * t); at(0, 0.12 + u * 1.25, u * 0.35); g.scale.setScalar(k * (0.95 + u * 0.1)); if (t > 0.05 && t < 0.3) bits.drop(P((t - 0.17) * 9, 1.5, -0.2), 0.05, { fast: -2 }); }, (t) => t);
        sound.play("splash"); stage.jolt(0.5); for (let i = -3; i <= 3; i++) bits.spark(P(i * 0.3, 0.45, -0.1), 3, { color: "#bfe9ff", fast: 3.6, size: 0.09 }); fig.act?.(film, 1.1);
        await play(0.45, (t) => at(0, 0.12 + Math.sin(t * 8) * 0.07 * (1 - t), Math.sin(t * 8) * 0.14 * (1 - t)), (t) => t);
      },
      async roll(fig, k, hh) {
        const g = fig.g, r = k * 0.72, h = hh * 0.72, turn = (x, a, up = 0) => { g.rotation.z = a; g.position.set(x + Math.sin(a) * h, h - Math.cos(a) * h + up, -0.6); };
        await hop(g, [-1.9, 0, -0.6], { seconds: 0.5, high: 0.6, size: r });
        sound.play("whoosh"); await play(0.7, (t) => turn(mix(-1.9, 1.7, t), -t * Math.PI * 2, Math.sin(t * Math.PI) * 0.3));
        sound.play("boing"); await play(0.6, (t) => turn(mix(1.7, 0, t), t * Math.PI * 2, Math.sin(t * Math.PI) * 1.1));
        rest(g, r); sound.play("sparkle"); stage.jolt(0.5); for (let i = 0; i < 4; i++) { bits.spark(P(-1.5 + i, 2.9, -0.5), 9, { color: "#ffe27a", fast: 2.6, size: 0.09 }); }
        await play(0.35, (t) => g.scale.setScalar(mix(r, k, ease.back(t))), (t) => t); fig.act?.(film, 1.1); await wait(0.3);
      },
      async drive(fig, k) {
        const g = fig.g, s = k * 0.82, to = (x, bounce, lean = 0) => { g.position.set(x, bounce, -0.6); g.rotation.z = lean; };
        await hop(g, [-hw - 0.4, 0, -0.6], { seconds: 0.35, high: 0.4, size: s }); sound.play(fig.thing?.spec.sound || "horn"); await play(0.7, (t) => to(mix(-hw - 0.4, 0, ease.out(t)), Math.abs(Math.sin(t * 14)) * 0.08 * (1 - t)), (t) => t);
        // Up on its back wheels, then away, and round again from the other side.
        sound.play("horn"); bits.puff(P(-0.9, 0.2, -0.5), 9, { size: 0.4 }); await play(0.5, (t) => to(0, Math.sin(Math.PI * t) * 0.35, Math.sin(Math.PI * t) * 0.5), (t) => t);
        sound.play("whoosh"); await play(0.4, (t) => to(mix(0, hw + 0.8, ease.in(t)), 0), (t) => t); bits.paper(P(0.6, 0.9, -0.3), 22); sound.play("pop");
        await play(0.55, (t) => to(mix(-hw - 0.8, 0, ease.out(t)), Math.abs(Math.sin(t * 11)) * 0.1 * (1 - t)), (t) => t); rest(g, k); fig.act?.(film, 0.9); await wait(0.15);
      },
      async fly(fig, k, hh) {
        const g = fig.g, s = k * 0.7, h = hh * 0.7;
        await hop(g, [-1.6, 0.2, -0.6], { seconds: 0.5, high: 0.4, size: s }); sound.play("whoosh");
        // A whole loop, head over heels.
        await play(0.5, (t) => g.position.set(mix(-1.6, 0, t), mix(0.2, 0.3, t), -0.6), (t) => t);
        await play(0.9, (t) => { const a = t * Math.PI * 2, y = 1.05 - Math.cos(a) * 0.75; g.position.set(Math.sin(a) * 1.3 + Math.sin(a) * h, y + h - Math.cos(a) * h - h * 0.4, -0.6); g.rotation.z = a; if (t > 0.45 && t < 0.55) bits.paper(P(0, 2.4, -0.4), 5); }, (t) => t);
        g.rotation.z = 0; sound.play("tada", { gain: 0.5 }); await hop(g, MID, { seconds: 0.45, high: 0.9, size: k }); bits.puff(P(0, 0.15, -0.4), 8); stage.jolt(0.4); fig.act?.(film, 1.1); await wait(0.3);
      },
      async trapdoor(fig, k) {
        const g = fig.g, door = prop(new Part("Door").add(plate(rect(2, 1.5, 0.16), 0.02, 0.006), C.hole, [0, 0.012, 0], [-90, 0, 0]));
        door.position.set(0, 0, -0.6); await hop(g, MID, { high: 0.8, size: k * 0.7 }); sound.play("wood");
        await play(0.4, (t) => { g.position.y = -2 * t * t; g.scale.setScalar(k * 0.7 * (1 - t * 0.75)); }, (t) => t); g.visible = false;
        bits.puff(P(0, 0.1, -0.4), 14, { size: 0.55, up: 1.8 }); sound.play("steam", { gain: 0.6 }); await wait(0.45);
        g.visible = true; sound.play("boing"); stage.jolt(0.5); await play(0.6, (t) => { g.position.y = Math.sin(Math.PI * t) * 1.1; g.scale.setScalar(mix(k * 0.2, k * 1.12, ease.back(t))); g.rotation.y = t * Math.PI * 2; }, (t) => t);
        bits.spark(P(0, 2, 0), 20, { fast: 4.5, size: 0.08 }); await play(0.25, (t) => g.scale.setScalar(mix(k * 1.12, k, t))); rest(g, k); door.gone(); fig.act?.(film, 1); await wait(0.2);
      },
      async grow(fig, k) {
        const g = fig.g; await hop(g, MID, { high: 0.8, size: k * 0.45 }); sound.play("grow");
        await play(0.45, (t) => (g.rotation.z = Math.sin(t * 25) * 0.14 * t), (t) => t); g.rotation.z = 0;
        await play(0.45, (t) => g.scale.setScalar(mix(k * 0.45, k * 1.25, ease.back(t))), (t) => t); stage.jolt(0.8); bits.spark(P(0, 2.6, -0.2), 26, { fast: 5, size: 0.09 }); await wait(0.45);
        sound.play("pop"); bits.puff(P(0, 0.8, -0.2), 8); await play(0.3, (t) => g.scale.setScalar(mix(k * 1.25, k * 0.4, ease.inOut(t)))); await play(0.4, (t) => g.scale.setScalar(mix(k * 0.4, k, ease.back(t))), (t) => t);
        fig.act?.(film, 1); await wait(0.2);
      },
      async three(fig, k, hh, two) {
        const g = fig.g, s = k * 0.55, all = [two[0], fig, two[1]];
        await hop(g, MID, { high: 0.8, size: s }); two.forEach((f) => { rest(f.g, f.g.scale.x); group.add(f.g); figs.push(f); }); sound.play("pop"); bits.puff(P(0, 0.6, -0.4), 8);
        await Promise.all(two.map((f, i) => hop(f.g, [i ? 1.75 : -1.75, 0, -0.6], { seconds: 0.3, high: 0.9, size: s })));
        for (let i = 0; i < 6; i++) { const f = all[i % 3]; sound.play("knock", { gain: 0.45, rate: 1 + (i % 3) * 0.2 }); await play(0.18, (t) => { f.g.position.y = Math.sin(Math.PI * t) * 0.9; f.g.rotation.y = t * Math.PI * 2; }, (t) => t); f.g.rotation.y = 0; }
        sound.play("sparkle"); await Promise.all(all.map((f) => play(0.3, (t) => (f.g.position.y = Math.sin(Math.PI * t) * 1.3), (t) => t)));
        await Promise.all(two.map((f) => hop(f.g, MID, { seconds: 0.3, high: 0.5, size: 0.2 }))); two.forEach(drop); sound.play("pop", { rate: 0.8 }); bits.spark(P(0, 1.4, 0), 20, { fast: 4 });
        await play(0.3, (t) => g.scale.setScalar(mix(s, k, ease.back(t))), (t) => t); fig.act?.(film, 0.8);
      },
      async confetti(fig, k) {
        const g = fig.g, guns = [-1, 1].map((s) => prop(new Part("Drum").add(lathe([[0, 0], [0.26, 0, 0.07], [0.36, 0.85, 0.06], [0.29, 0.87, 0.02], [0, 0.6]], 18), C.teal, [0, 0.18, 0], [0, 0, s * 32]).add(can(0.24, 0.22, 0.07, 18), C.yellow, [0, 0.22, 0], [90, 0, 0])));
        await Promise.all([hop(g, MID, { high: 0.8, size: k }), play(0.55, (t) => guns.forEach((m, i) => m.position.set((i ? 1 : -1) * mix(hw + 1, 2.1, ease.back(t)), 0, -0.3)))]);
        for (let i = 0; i < 3; i++) { for (const [j, m] of guns.entries()) { bits.paper(P(m.position.x * 0.8, 1.2, -0.2), 18); play(0.25, (t) => m.scale.set(mix(1.35, 1, t), mix(0.65, 1, t), mix(1.35, 1, t))); sound.play("pop", { rate: 0.85 + j * 0.2 }); } stage.jolt(0.35); await play(0.45, (t) => { g.position.y = Math.sin(Math.PI * t) * (0.5 + i * 0.25); g.rotation.y = i === 2 ? t * Math.PI * 2 : 0; }, (t) => t); }
        rest(g, k); fig.act?.(film, 1); await wait(0.15); guns.forEach((m) => m.gone());
      },
      async cloud(fig, k) {
        const g = fig.g, s = k * 0.62, q = new Part("Cloud").join(cloud({ seed: 3, wide: 2 }), [0, -0.36, 0]);
        const c = prop(q), under = () => c.position.set(g.position.x, g.position.y - 0.05, -0.55);
        await hop(g, [-1.6, 0.5, -0.6], { high: 0.8, size: s }); under(); sound.play("whoosh", { gain: 0.6 }); bits.puff(P(-1.6, 0.4, -0.3), 6, { color: "#ffffff" });
        await play(1.3, (t) => { g.position.set(Math.sin(t * Math.PI * 1.5 - Math.PI / 2) * 1.6, 0.5 + Math.sin(t * Math.PI) * 0.9, -0.6); g.rotation.z = Math.sin(t * Math.PI * 3) * 0.14; under(); }, (t) => t);
        sound.play("chime"); for (let i = -2; i <= 2; i++) bits.spark(P(g.position.x + i * 0.3, g.position.y - 0.2, -0.3), 5, { color: "#ffe27a", fast: 2.4, size: 0.08 });
        await wait(0.3); await Promise.all([hop(g, MID, { seconds: 0.45, high: 0.5, size: k }), play(0.45, (t) => { c.position.y += 0.06; c.scale.setScalar(Math.max(0.01, 1 - t)); })]); g.rotation.z = 0; c.gone(); fig.act?.(film, 1); await wait(0.15);
      },
    };
    /** The show for this thing: what suits it, or else the next trick; never the one before. */
    function choose({ word, adj }) {
      const fits = Object.keys(SUITS).find((x) => SUITS[x].split(" ").includes(word) && !(x === "sail" && th.where() === "sea")); // Never the sea twice in a row.
      // With a describing word on the card, no trick may shrink it or make more of it.
      const may = adj ? TRICKS.filter((t) => t !== "grow" && t !== "three") : TRICKS;
      let name = fits; while (!name || name === played) name = may[(tricks = (tricks + 1) % may.length)];
      return (played = name);
    }
    /* The end of every show: the place's own stand comes up under the one who performs (a stove, a drum, a rock, a tree stump), and there he stays. */
    async function mount(o) {
      const h = th.scene().high, y = o.position.y; th.stand.visible = true; sound.play("wood", { gain: 0.6, rate: 0.8 }); bits.puff(P(0, 0.05, 0.4), 6, { size: 0.16 });
      await play(0.36, (t) => { const k = ease.back(t); th.stand.position.y = mix(-h - 0.1, 0, k); o.position.y = mix(y, h, k); }, (t) => t);
      stage.jolt(0.25); await wait(0.1);
    }
    const began = () => { live = stage.time; hurry = false; };
    const ended = (name) => { shown = { name, seconds: stage.time - live }; live = 0; spotOn = null; };

    async function perform(it, s, third) {
      const fig = it.fig; hurry = false;
      group.attach(fig.g);
      for (const o of tray.items) leave(o);
      it.fig = null;
      if (q.kind === 3) await asWritten(fig, s);
      else {
        const name = choose(q.things[it.i]), k = grown(fig.g), hh = (sizeOf(fig.g).y * k) / fig.g.scale.x / 2;
        const two = name === "three" ? await Promise.all([0, 1].map(() => actor(app, fig.desc, fig.g.scale.x))) : null; if (!alive) { two?.forEach((f) => f.free()); return never; }
        th.show(sceneFor(q.things[it.i].word, name, th.where(), turn++));
        // The word is said while it stands under the card and the whole card shines.
        light({ x: 0, y: card.words[0].y, w: card.words.at(-1).x - card.words[0].x + (card.words[0].w + card.words.at(-1).w) / 2 });
        await Promise.race([say(q.line), wait(0.75)]); down.to = 0; at.w.to = 0; sound.play("paper", { gain: 0.5 });
        lights(true); began(); spotOn = fig;
        if (fig.thing?.spec.sound) wait(0.5).then(() => sound.play(fig.thing.spec.sound, { gain: 0.5 }));
        await SHOWS[name](fig, k, hh, two);
        await mount(fig.g);
        ended(name);
      }
      clap();
      await wait(0.35);
      pip.look(null);
      // Off it goes, the curtain closes behind it and we sit in our seat again.
      lights(false);
      await Promise.all([hop(fig.g.parent === group ? fig.g : places[s.i].g, [s.i === 0 || Math.random() < 0.5 ? -hw - 1 : hw + 1, 0.2, -1.2], { seconds: 0.5, high: 0.8, size: 0.05 }), ...places.map((p, i) => i !== s?.i && p.go())]);
      drop(fig);
      if (third) { cast = [...cast, fig.desc].slice(-3); keep.put("gus", "theatre-cast", cast); await goal.add(P(0, 1.4, 0.9)); } else { goal.swing.kick(0.5); sound.play("chime", { gain: 0.4 }); await wait(0.4); }
    }
    /* A line is first seen as it is written, the hen in the tub, and read back; then the two of them come to the middle of the stage, big. */
    async function asWritten(fig, s) {
      const pl = places[s.i], g = pl.g;
      await wait(0.25); await readback(); down.to = 0; sound.play("paper", { gain: 0.5 });
      th.show(sceneFor(pl.name === "pan" ? "pan" : fig.desc.word, "line", th.where(), turn++)); places.forEach((p, i) => i !== s.i && p.go());
      lights(true); began(); g.attach(fig.g); spotOn = pl.fig;
      const k = grown(g, 2.3), y = fig.g.position.y, up = (high) => (t) => (fig.g.position.y = y + Math.sin(Math.PI * t) * high);
      await hop(g, MID, { seconds: 0.7, high: 1, size: k });
      sound.play("boing"); for (let i = 0; i < 2; i++) { pl.kick.kick(i ? -6 : 6); await play(0.35, up(0.25), (t) => t); }
      // Out it jumps, head over heels, and back where the line says.
      sound.play("whoosh"); stage.jolt(0.5); bits.paper(P(0, 1.6, -0.2), 26); if (pl.name === "tub" || pl.name === "pan") bits.puff(P(0, 1.2, -0.2), 12, { color: "#ffffff" });
      await play(0.75, (t) => { up(1.3 / k)(t); fig.g.rotation.y = t * Math.PI * 2; }, (t) => t); fig.g.rotation.y = 0; sound.play("tada", { gain: 0.6 });
      fig.act?.(film, 0.9); pl.fig.act?.(film, 0.9); pl.kick.kick(5); await play(0.35, up(0.3), (t) => t);
      await mount(g);
      ended("line");
    }

    /* The star is whole: it comes out of the arch, big, to the middle of the stage; the house jumps, paper falls, the ones who performed bow together; then it flies to its place among the stars of today. */
    async function finale() {
      busy = true; hurry = false; framing = "pick"; kept = null;
      const who = cast.length ? cast : [{ word: "cat", name: "cat" }], all = [];
      for (const d of who) { const f = await actor(app, d, 1.35); if (!alive) { f.free(); all.forEach((a) => a.free()); return; } all.push(f); }
      th.show("circus");
      big ||= own(new Part("Star").add(plate(star(1, 0.56, 0.16), 0.24, 0.08), like(C.gold, { g: 0.45 })).add(plate(star(0.56, 0.31, 0.1), 0.06, 0.025), like(like(C.yellow, "#ffe98a"), { g: 0.75 }), [0, 0, 0.14]));
      const from = P(0, 4.3, 0.95), mid = P(0, 2.45, -1.25), n = today(), to = th.studAt[n % 8];
      big.userData.star = true; big.position.copy(from); big.scale.setScalar(0.55); big.rotation.set(0, 0, 0); big.visible = true;
      keep.star("gus", "theatre"); keep.put("gus", "theatre-today", [keep.today(), n + 1]); keep.put("gus", "theatre-cast", cast = []); // His at once, whatever he does now.
      goal.has(0); goal.close(); goal = hang(); goal.group.visible = false;
      curtainTo(1); sound.play("star"); sound.say("A star!");
      all.forEach((f, i) => { const x = (i - (all.length - 1) / 2) * (side ? 2.2 : 1.6); f.g.position.set(i % 2 ? hw + 1 : -hw - 1, 0, -0.55); group.add(f.g); figs.push(f); hop(f.g, [x, 0, -0.5], { seconds: 0.55, high: 1 }); });
      await play(0.65, (t) => { const k = ease.inOut(t); big.position.lerpVectors(from, mid, k); big.position.z += Math.sin(Math.PI * t) * 1.6; big.scale.setScalar(mix(0.55, 1.35, ease.back(t))); big.rotation.y = k * Math.PI * 2; }, (t) => t);
      sound.play("tada"); clap();
      if (Cheer.wild()) { stage.jolt(0.7); for (const x of [-3, -1.5, 0, 1.5, 3]) bits.paper(P(x, 3.6, 0.9), 10); }
      else for (const f of all) bits.paper(P(f.g.position.x, 1.5, -0.2), 16); // At 7 it comes from those who played.
      for (const f of all) f.act?.(film, 1);
      await play(0.95, (t) => { for (const f of all) f.g.rotation.x = Math.sin(Math.PI * t) * 0.6; big.scale.setScalar(1.35 + Math.sin(t * Math.PI * 3) * 0.09); big.rotation.z = Math.sin(t * Math.PI * 2) * 0.16; }, (t) => t);
      await play(0.6, (t) => { const k = ease.inOut(t); big.position.lerpVectors(mid, to, k); big.position.y += Math.sin(Math.PI * k) * 0.6; big.position.z += Math.sin(Math.PI * k) * 0.8; big.scale.setScalar(mix(1.35, 0.25, k)); big.rotation.set(0, k * Math.PI * 2, 0); }, (t) => t);
      big.visible = false;
      th.studs.count = Math.min(8, n + 1); sound.play("sparkle"); bits.spark(to, 24, { fast: 4.5, size: 0.08 }); goal.group.visible = true;
      // Something in the house is new, and stays.
      if (n < th.gifts.length) { await wait(0.25); th.gift(n + 1); sound.play("grow"); clap(); for (const x of [-2.6, -1, 1, 2.6]) bits.spark(P(x, n === 3 ? 0 : n === 1 ? -0.6 : 4.3, n === 1 ? 2.6 : 1), 10, { color: "#ffe27a", fast: 3, size: 0.09 }); }
      await wait(0.35);
      curtainTo(0);
      await Promise.all(all.map((f, i) => hop(f.g, [i % 2 ? hw + 1 : -hw - 1, 0.2, -1.2], { seconds: 0.5, high: 0.7, size: 0.05 })));
      all.forEach(drop);
    }

    // ---------- one card ----------
    function placeOf(f, i) {
      const name = q.places[i], g = f.g;
      // A pan others stand in is tipped less, so that who is in it sits in it.
      if (name === "pan") { const t = f.thing.group; t.rotation.x = 0.35; t.position.y = 0; t.position.y = -new Box3().setFromObject(t, true).min.y + (t.parent.position.y || 0); }
      g.position.set(put[i].at.x, 0.22, 0.62); g.scale.setScalar(0.01); group.add(g);
      // Each place stands on its own little round step, clear of the lamps along the edge.
      const step = own(new Part("Stage").add(lathe([[0, -0.22], [0.86, -0.22, 0.04], [0.8, -0.01, 0.04], [0, 0]], 30), C.cream).add(ring(0.84, 0.78, 0.07, 0.025, 30), C.gold, [0, -0.1, 0]), g);
      step.scale.setScalar(1); f.own.push(step.geometry);
      const p = { g, name, fig: f, kick: new Spring(0, 2.6, 0.25), go: () => play(0.45, (t) => g.scale.setScalar(Math.max(0.01, 1 - ease.in(t))), (t) => t) };
      p.off = touch.add({ at: () => P(g.position.x, 0.6, 0.7), off: () => live > 0 || places.indexOf(p) < 0, box: () => around(stage, g, P(g.position.x, 0.6, 0.7)), shape: () => g, down: () => { p.kick.kick(3); sound.play("wood", { gain: 0.4 }); }, tap: () => { if (!busy && waits.item) { sound.play("roll", { gain: 0.45 }); tray.lay(waits.item, put[i]); } else if (!busy) sound.say(name); } });
      return p;
    }
    const clear = () => {
      for (const it of tray.items) { if (it.fig) drop(it.fig); it.early(); it.mesh.removeFromParent(); }
      tray.drops.forEach((f) => f()); tray.drops = []; tray.items = []; for (const s of tray.slots) s.item = null;
      for (const p of places) { p.off(); drop(p.fig); } places = [];
      card?.free(); card = null; kept = null; lead?.done(); lead = null;
    };
    async function round(example) {
      busy = true; hurry = false; framing = "pick";
      const first = opened, saved = first && !example && keep.own("gus")["theatre-card"], again = saved && saved.level === keep.level("read") ? saved : null; opened = false;
      const actors = Math.random() < 0.5 ? ["cat", "dog"] : ["dog", "cat"];
      q = example ? { kind: 1, item: "cat", line: "cat", rows: ["cat"], things: actors.map(word => ({ word, name: word })), right: actors.indexOf("cat"), example: true } : again ? again.q : question(keep.rules("read"), { keep, skip });
      skip.push(q.item); skip.splice(0, skip.length - 6);
      task = new Task(app, { game: "theatre", skill: "read", item: q.item }); task.misses = again?.misses || 0; if (example) task.give();
      // Everything is built first, so that it comes all together.
      const size = (t) => (q.kind === 2 ? (side && (t.adj === "six" || t.adj === "ten") ? 1.55 : 1.15) : side ? 1.5 : 1.45);
      const made = await Promise.all(q.things.map((t) => actor(app, t, size(t))));
      // A quick return home can finish before the actors. Attach no meshes or touch handlers after close.
      const there = alive && q.kind === 3 ? await Promise.all(q.places.map((name) => actor(app, { word: name, name }, BIG[name] || 1.4))) : [];
      if (!alive) { for (const f of [...made, ...there]) f.free(); return; }
      figs.push(...made, ...there); places = there.map(placeOf);
      if (!side) for (const f of made) { const w = sizeOf(f.g).x; if (w > 1.86) f.g.scale.multiplyScalar(1.86 / w); } // Upright they stand side by side: none reaches into the next.
      for (const p of places) { play(0.5, (t) => p.g.scale.setScalar(Math.max(0.01, ease.back(t))), (t) => t); sound.play("pop", { gain: 0.4 }); }
      card = newCard(q.rows); seen = false;
      made.forEach((f, i) => (cart(f, i, example ? i * 2 : i).tried = !!again?.tried.includes(i))); sound.play("roll", { gain: 0.35 }); save();
      const done = new Promise((yes) => (solved = yes));
      await wait(0.55);
      if (!example && !first) await wait(0.65); // The last tap at the show before is no answer to this word.
      if (!alive) return;
      busy = false; seen = true; ask(); // He is told at once what there is to do.
      await done;
      clear();
    }
    // ---------- touch answers everywhere ----------
    const spot = (v) => stage.spot(v), unit = () => { const a = spot(P(0, 1, 0)), b = spot(P(1, 1, 0)); return Math.abs(b[0] - a[0]); };
    offs.push(touch.add({ at: () => card?.g.position, off: () => !card || down.x < 0.9, box: () => [unit() * card.w * 0.5, unit() * card.h * 0.5], shape: () => card.g, down: () => { swing.kick(0.9); sound.play("paper", { gain: 0.6 }); }, tap: () => { if (!busy) sweep().catch(() => {}); } }));
    th.footAt.forEach((a, i) => offs.push(touch.add({ at: () => V.copy(a).setY(0.15), off: () => i >= th.feet.count, reach: () => unit() * 0.14, down: () => { glow[i] = 1; sound.play("ting", { rate: [1, 1.125, 1.25, 1.333, 1.5, 1.667, 1.875, 2, 2.25][i] * 0.75, gain: 0.55 }); } })));
    th.guests.forEach((a, i) => offs.push(touch.add({ at: () => a.g.getWorldPosition(V).setY(V.y + 0.55), box: () => around(stage, a.g, a.g.getWorldPosition(V).setY(V.y + 0.55)), shape: () => a.g, down: () => { a.to = 1; a.wave = 1.6; sound.play("squeak", { rate: 0.85 + i * 0.25 }); } })));
    // The one on the stage answers: it jumps, turns round and says what it says.
    offs.push(touch.add({ at: () => spotOn?.g.getWorldPosition(V).setY(V.y + 0.8), off: () => !live || !spotOn, box: () => around(stage, spotOn?.g, spotOn?.g.getWorldPosition(V).setY(V.y + 0.8)), shape: () => spotOn.g, first: true, down: () => {
      const f = spotOn; answered = stage.time; sound.play(f.thing?.spec.sound || "boing", { gain: 0.7 }); bits.spark(f.g.getWorldPosition(new Vector3()).setY(1.6), 8);
      play(0.55, (t) => { f.body.position.y = Math.sin(Math.PI * t) * 0.35; f.body.rotation.y = t * Math.PI * 2; }, (t) => t).then(() => (f.body.rotation.y = 0));
    }, move: () => (answered = touch.last), up: () => (answered = touch.last) })); // Its whole touch is its own, down to the lifting of the finger.
    offs.push(touch.add({ at: () => V.set(0, 4.3, 0.95), reach: () => unit() * 0.5, down: () => { goal.swing.kick(1.2); goal.big.kick(3); sound.play("chime"); bits.spark(P(0, 4.3, 1.1), 8); } }));
    // The rope beside the curtain: it comes down with his finger and springs back. Tapped, it swings and says what it is, as before.
    offs.push(touch.add({ at: () => P(pole.position.x, pole.position.y + 1.1, 0.72), box: () => [unit() * 0.16, unit() * 1.4], shape: () => pole,
      down: () => sound.play("ratchet", { gain: 0.2 }), move: (p) => tug.set(clamp((p.y - p.from[1]) / unit(), -0.1, 0.55)), tap: (p) => app.answer?.tap(p), up: () => { if (tug.x > 0.2) sound.play("flap", { gain: 0.5 }); tug.to = 0; } }));
    touch.rest = { down: (p) => {
      const c = p.on(V.set(0, 0, 0.08), FRONT);
      if (c && Math.abs(c.x) < 2.6 && c.y > 0 && c.y < 3.4) { if (open.to) { shake.kick(1.4); sound.play("wood", { gain: 0.5, rate: 0.8 }); } else { sway[c.x < 0 ? 0 : 1].kick(c.x < 0 ? 0.55 : -0.55); sound.play("rustle", { gain: 0.5 }); } }
      else if (c) { bits.puff(c.setZ(c.y < 0 ? 1.8 : 0.6), 4, { size: 0.12, wide: 0.6 }); sound.play("tap", { gain: 0.3 }); }
    } };

    // ---------- every picture ----------
    const step = (dt, time) => {
      if (stage.wide !== was[0] || stage.high !== was[1]) { layout(); frame(true); }
      const k = open.step(dt);
      th.curtains.forEach((c, i) => { c.scale.x = mix(1, 0.13, clamp(k, -0.02, 1.03)); c.rotation.z = sway[i].step(dt) * 0.09; });
      pip.group.position.set(...pipAt()); // There he stays, where he covers nothing.
      th.blind.rotation.z = shake.step(dt) * 0.03; rise.step(dt); th.lights(1 - dusk.step(dt));
      pole.position.set(hw - 0.16, 1.2 - pull.step(dt) * 0.4 - tug.step(dt), 0.72);
      // A touch anywhere else, a second after the curtain went up: on with it.
      if (live && touch.last > live + 1 && touch.last !== answered) hurry = true;
      // In the show, sideways, the shelves and the first row are far outside the picture: once the view is there they are not drawn.
      th.hall.visible = shelf.visible = !(side && live && time - live > 1.3);
      if (lead && !busy && lead.to !== there()) ask(); // The one who waited was taken away, or the right one now waits.
      if (kept && !busy) { const it = kept; kept = null; if (tray.items.includes(it) && !it.gone && !it.fixed) take(it); }
      // Each place behind the curtain has its own light and its own little things.
      const apart = clamp(open.x), where = th.scene();
      stage.sun.color.set(WARM).lerp(dusky.set(where.sun), apart); stage.dim.to = mix(1, where.power, apart);
      th.live(time, live && spotOn ? spotOn.g.getWorldPosition(whoAt) : null, rise.x, open.x);
      if (card) {
        const d = down.step(dt), h = card.h;
        card.g.visible = d > 0.12; card.g.position.set(0, mix(4.3, card.y, d), 0.47); card.g.scale.setScalar(mix(0.05, 1, clamp(d))); card.g.rotation.z = swing.step(dt) * 0.05;
        const top = card.g.position.y + (h / 2) * card.g.scale.y; cords.visible = d > 0.2 && top < 3.52; cords.position.set(0, top - 0.05, card.g.position.z + 0.02); cords.scale.set(card.w * 0.38, Math.max(0.01, 3.62 - top), 1);
        const w = at.w.step(dt); lamp.visible = w > 0.06; lamp.position.set(at.x.step(dt), at.y.step(dt) + card.high * 0.02, 0.042); lamp.scale.set(Math.max(0.01, w), card.high * 0.88, 1);
      } else cords.visible = false;
      tray.step(dt);
      for (const it of tray.items) { if (it.gone) continue; it.axle.rotation.set(-it.mesh.position.x / 0.165, Math.PI / 2, 0, "YXZ"); if (it.away !== undefined && (it.away -= dt) < 0) { it.gone = true; it.mesh.visible = false; } }
      for (const f of figs) f.tick?.(time);
      for (const p of places) p.g.rotation.z = p.kick.step(dt) * 0.05;
      th.guests.forEach((a, i) => {
        a.clap = Math.max(0, a.clap - dt); a.wave = Math.max(0, (a.wave || 0) - dt); if (!a.wave) a.to = 0;
        a.turn += (a.to - a.turn) * Math.min(1, dt * 7); a.g.rotation.y = a.turn * Math.PI + a.look * 0.6; a.g.rotation.z = a.look * 0.09; // And now and then it turns to its neighbour.
        a.g.position.y = -0.12 + (a.clap ? Math.abs(Math.sin(time * 9 + i * 2)) * 0.3 : Math.sin(time * 1.7 + i * 2.2) * 0.015);
        a.arms.rotation.x = a.clap ? -0.5 - Math.abs(Math.sin(time * 14 + i)) * 0.7 : a.wave ? -1.6 + Math.sin(time * 13) * 0.45 : 0;
      });
      cheer = Math.max(0, cheer - dt); th.crowd(time, cheer > 0);
      let lit = false;
      for (let i = 0; i < th.feet.count; i++) { const g = Math.max(glow[i] > 0 ? glow[i] - dt * 1.6 : 0, framing === "show" || cheer ? 0.25 + 0.3 * Math.sin(time * 6 - i) : 0); if (g !== glow[i]) lit = true; glow[i] = g; th.feet.setColorAt(i, tint.setRGB(1 + g, 1 + g * 1.3, 1 + g * 2)); }
      if (lit) th.feet.instanceColor.needsUpdate = true;
      th.beam.visible = spotlit && (!card || down.x < 0.25); // Never over the letters.
      if (th.beam.visible) { const p = spotOn?.g.parent === group ? spotOn.g.position : null; th.beam.position.set(p ? clamp(p.x, 1.4 - hw, hw - 1.4) : 0, 0, p ? p.z : -0.6); th.beam.visible = !p || Math.abs(p.x) < hw; // It stays on the boards, inside the opening.
 th.beam.scale.set(1.4, 1.05, 1.4); }
      frame();
    };
    layout(); frame(true);
    stage.steps.add(step);
    step(0, 0);

    (async () => {
      if (keep.once("gus:theatre")) await round(true);
      for (;;) {
        while (alive && goal.n < 3) await round();
        if (!alive) return;
        await finale();
      }
    })().catch((e) => { if (!e.left) throw e; });

    return {
      /** For the plays. */
      probe: () => ({ q, busy, goal, card: card && { g: card.g, w: card.w, h: card.h, high: card.high, down: down.x }, items: tray.items, places, figs, pip, curtain: open.x, framing, side, th, cast, live, shown, actor: spotOn }),
      close() {
        alive = false; stage.steps.delete(step); for (const [e, stiff] of eyes) e.stiff = stiff; th.close();
        clear(); for (const f of [...figs]) drop(f);
        offs.forEach((f) => f()); pip.close(); goal.close(); bits.close(); touch.rest = null;
        for (const m of [lamp, cords, pole, shelf, ...(big ? [big] : [])]) { m.removeFromParent(); m.geometry.dispose(); }
      },
    };
  },
};
