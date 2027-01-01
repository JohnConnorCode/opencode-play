// What a child met in the first minutes and must not meet again, job by job. PART=visit|words|bolts|letters. Prints MET {…}.
import { solver } from "./workshop-solve.mjs";
export default async ({ app, stage, run, tap, hold, log, env }) => {
  const PART = env.PART || "visit", own = app.keep.own("gus"), bad = [], heard = [], sounds = [], tried = [];
  const say = app.sound.say, play = app.sound.play, note = app.keep.tried; app.sound.say = (x, o) => (heard.push(x), say.call(app.sound, x, o)); app.sound.play = (x, o) => (sounds.push([x, stage.time]), play.call(app.sound, x, o)); app.keep.tried = (t) => (tried.push(t), note.call(app.keep, t));
  if (PART !== "visit") { Object.assign(own, { stars: ["read", "spell", "count"], gifts: ["siren", "paint", "jet"], done: 2, jobs: 5 }); for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); await app.go("workshop"); }
  const g = app.now, w = g.w, V = g.robot.group.position.constructor, s = solver({ app, run, tap, log }), on = (o, y, z = 0) => () => o.localToWorld(new V(0, y, z)), knob = () => g.lever.children[0].localToWorld(new V(0, 0, 1.12)), hand = () => app.guide.finger, points = (p) => { const f = hand(), [x, y] = stage.spot(p); return f && Math.hypot(f.x - x, f.y - y) < 70; };
  const until = async (what, f, most = 40) => { for (let i = 0; i < most * 20; i++) { if (f()) return true; await run(0.05); } throw new Error("never: " + what + " " + s.state()); };
  const free = () => until("free", () => !g.body.busy && !g.hands.off && !g.hands.job && g.robot.whole === 1 && stage.spot(g.crate.getWorldPosition(new V()))[0] > 15);
  const start = async (job) => { own.stars = ["read", "spell", "count"].filter((x) => x !== job); if (g.robot.whole < 1) g.hands.go(1); await free(); await run(0.6); own.trip = own.jobs; await tap(on(g.crate, 0.5)); await until("a job", () => w.goal && w.busy); };

  if (PART === "visit") {
    // The very first time: one thing to do, said and shown by the hand, and Gus goes along a little way with it.
    await until("no hand on his first visit", hand, 6); if (heard[0] !== "Pull the lever!") bad.push("the hand shows something, and what is said is " + heard[0]);
    let far = 0; for (let i = 0; i < 80; i++) { await run(0.05); far = Math.max(far, g.robot.whole); } if (far < 0.05) bad.push("nothing goes along with the hand"); await until("shown, he is folded again", () => g.robot.whole < 0.001, 6);
    await tap(knob); await until("a tap on the lever does not unfold him", () => g.robot.whole === 1, 8);
    // When he does nothing: the box is named and shown, and again.
    await until("the box is not named", () => heard.includes("Open the box!"), 12); const n = () => heard.filter((x) => x === "Open the box!").length, was = n(); await until("he sits there and nobody helps again", () => n() > was && points(on(g.crate, 0.55)()), 12);
  }
  if (PART === "words") {
    app.keep.setLevel("read", 1); const only = (need) => (own.needs = ["hat", "fan", "mop", "net", "jet", "sun", "bag", "lamp"].filter((x) => x !== need));
    // The balls: while words wait, nothing hops and nothing plops.
    only("bag"); await start("read"); await until("boxes", () => w.tray?.items.length && !w.busy()); const where = () => w.need.list.map((m) => m.position.toArray().map((v) => v.toFixed(2)).join()).join(" "); await run(0.5); const lay = where(), from = stage.time; await run(12);
    if (w.q.right !== "bag") bad.push("not the balls: " + w.q.right); if (where() !== lay) bad.push("the balls move while a word waits"); const plops = sounds.filter((x) => x[0] === "plop"); if (plops.filter((x) => x[1] > from).length) bad.push("the balls plop over the words"); if (plops.some((x, i) => i && x[1] - plops[i - 1][1] < 2)) bad.push("more than one plop in two seconds");
    await s.step("read"); const after = sounds.filter((x) => x[0] === "plop"); if (after.some((x, i) => i && x[1] - after[i - 1][1] < 1.99)) bad.push("the balls clatter into the bag");
    // A touch counts from the moment the box is there, also while the trouble is still being said.
    for (const wrong of [false, true]) {
      await until("the next question", () => w.busy() || !w.goal); await until("gone", () => !w.tray?.items.length || !w.goal, 30); if (!w.goal) await start("read"); only("sun"); const n = w.goal.n;
      await until("boxes", () => w.tray?.items.length === 3 && w.q.right !== "bag"); await run(0.1); const box = (right) => w.tray.items.find((x) => (x.name === w.q.right) === right), good = box(true);
      if (wrong) { await tap(on(box(false).mesh, 0.4, 0.45)); await until("it comes back", () => w.tray.items.some((x) => x.tried) && !w.busy(), 20); }
      let lies = 0; const look = () => { const away = w.tray.items.filter((x) => !x.gone && Math.hypot(x.mesh.position.x - x.home.x, x.mesh.position.z - x.home.z) > 0.3); if (w.tray.items.some((x) => x.tried && !x.gone && x.thing.group.visible && away.some((y) => y !== x))) lies++; }; app.stage.steps.add(look);
      await tap(on(good.mesh, 0.4, 0.45)); for (let i = 0; i < 300 && w.goal && w.goal.n === n; i++) await run(0.05); app.stage.steps.delete(look); if (lies) bad.push("a picture stands in front of the word that travels"); if (w.goal && w.goal.n === n) bad.push(wrong ? "a touch while the wrong box is tried is lost" : "the first touch on a box is lost");
    }
  }
  if (PART === "bolts") {
    const pull = async () => { await tap(knob); await run(0.5); }, ready = () => until("his turn", () => w.busy && !w.busy(), 40), bucket = on(w.pail || g.crate, 0.6), more = () => tap(on(w.pail, 0.6)), one = () => tap(() => w.hole(w.count() - 1)), said = (x, from) => heard.slice(from).includes(x);
    // Too many lie there already: he hears what is to be done. While he works nobody speaks; when he pauses, what is still to do is said and shown, and the lever only when it is right.
    app.keep.setLevel("count", 5); await start("count"); await ready(); await run(3); if (w.count() <= w.want()) bad.push("not a taking away"); if (!said("Too many! Take some out.", 0)) bad.push("nobody says that some must come out");
    const quiet = async (what) => { const from = heard.length; await run(2.6); if (heard.length > from || hand()) bad.push("he is told something before three quiet seconds: " + heard.slice(from)); let there = false; for (let i = 0; i < 100; i++) { await run(0.05); there ||= points(what === "Pull the lever!" ? knob() : w.hole(w.count() - 1)); } if (!said(what, from) || !there) bad.push(`nobody says and shows “${what}”`); if (what !== "Pull the lever!" && said("Pull the lever!", from)) bad.push("the lever is shown and it is wrong"); };
    let from = heard.length; await one(); await run(0.5); await more(); await run(0.1); await quiet("Too many! Take some out."); while (w.count() > w.want()) { await one(); await run(0.5); } await quiet("Pull the lever!"); await more(); await run(0.6);
    // Pulling again and again must not pay: the first wrong pull is explained, after the second the app does it, and no part of the star.
    const q = w.q, parts = w.goal.n; from = heard.length; await pull(); await ready(); await run(0.6); if (!said("Too many! Take some out.", from)) bad.push("a miss is not explained"); if (!w.plate().children.some((m) => m.geometry.parameters === undefined && !m.v && !m.castShadow)) bad.push("nothing shows how many");
    await pull(); await until("the app does it", () => w.q !== q, 40); if (w.goal.n !== parts) bad.push("trying brought a part of the star"); if (tried.some((t) => t.item === q.item && t.right)) bad.push("what the app did is written down as his");
    await ready(); await s.finish();
    app.keep.setLevel("count", 4); from = heard.length; await start("count"); await ready(); await run(3); if (!said("Not enough! Put more in.", from)) bad.push("nobody says that some are missing"); await s.finish();
    app.keep.setLevel("count", 1); from = heard.length; await start("count"); await ready(); await run(2); if (!said("Count the bolts!", from)) bad.push("an empty plate and no word"); await s.finish();
  }
  if (PART === "letters") {
    const turn = () => until("his turn", () => w.now && w.busy && !w.busy() && w.tray.items.some((x) => !x.fixed && !x.gone), 40).then(() => run(0.9)), empty = () => w.tray.slots.filter((x) => !x.item && !x.off), spare = (ok) => w.tray.items.find((x) => !x.fixed && !x.gone && !x.slot && (x.name === empty()[0].want) === ok);
    const line = "Listen, then build the word!", told = () => heard.filter((x) => x === line).length;
    app.keep.setLevel("spell", 1); await start("spell"); await turn(); if (empty().length !== 1 || told() !== 1 || heard.lastIndexOf(w.now.word) < heard.indexOf(line)) bad.push(`${empty().length} are missing and he hears ${heard}`);
    // The level goes up in the middle of the job. What to do he knows by now: from here on only the word is said.
    app.keep.setLevel("spell", 3); let from = heard.length, word = w.now.word; await s.step("spell"); await until("the next word", () => w.now && w.now.word !== word, 40); await turn(); if (empty().length < 2 || told() !== 1 || !heard.slice(from).includes(w.now.word)) bad.push(`${empty().length} are missing and he hears ${heard.slice(from)}`);
    // Two that do not fit: the right one lights up, and this word brings nothing.
    const n = w.goal.n, misses = () => sounds.filter((x) => x[0] === "boing").length, before = misses(), right = () => spare(true).mesh.localToWorld(new V(0, 0.31, 0.3)); word = w.now.word; let early = false;
    for (let k = 0; k < 6 && misses() < before + 2; k++) { await turn(); const was = misses(); await tap(on(spare(false).mesh, 0.4, 0.3)); for (let i = 0; i < 52; i++) { await run(0.05); if (misses() < before + 2 && hand()) early = true; } if (misses() === was) await run(0.5); }
    if (early) bad.push("the hand shows the letter before two misses"); await until("no hand after two misses", hand, 8); await run(0.3); if (!points(right())) bad.push("the hand is on the wrong letter");
    for (let k = 0; k < 8 && w.now?.word === word && empty().length; k++) { await turn(); await tap(on(spare(true).mesh, 0.4, 0.3)); await run(1.6); }
    await until("the next word", () => !w.goal || (w.now && w.now.word !== word), 60); if (!w.goal || w.goal.n !== n) bad.push("trying letters brought a part of the star"); if (!tried.some((t) => t.item === word && t.right && t.helped)) bad.push("not written down as helped");
  }
  log("MET", JSON.stringify(bad));
};
