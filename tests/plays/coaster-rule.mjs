// The roller coaster's rule as he meets it: said every time, then why; one tap steps a thing out and it leans toward the seat. LEVEL=1…4. Prints RULE {…}.
import { OPENING } from "../../next/engine/ears.js";
import { solver } from "./coaster-first.mjs";
export default async (p) => {
  const { app, stage, run, tap, drag, log, env, picture } = p, s = solver(p), w = () => app.now.w, level = +(env.LEVEL || 1);
  const heard = [], say = app.sound.say; app.sound.say = (x, how) => (heard.push(how?.slow ? "~" + x : x), say.call(app.sound, x, how));
  app.keep.setLevel("ear", level, true); app.go("home"); await run(0.5); app.go("it"); const began = stage.time; heard.length = 0;
  for (let i = 0; i < 100 && !(app.id === "it" && app.now?.w?.q); i++) await run(0.05);
  const out = { dos: [], unsaid: [], example: 0 }, lines = Object.values(OPENING.lines);
  const asked = s.asked;
  // Every time the three stand there: the opening for what is asked, said in full before he can choose, then the passenger's name.
  let since = 0, begun = null; const passenger = () => w().riders().find((r) => r.car === w().k + 1 && !r.seat).word;
  const ready = async () => {
    for (let i = 0; i < 1200 && !asked(); i++) { const o = heard.slice(since).find((x) => lines.includes(x)); if (o && begun === null) begun = stage.time; await run(0.05); }
    if (!asked()) throw new Error("never asked: " + s.state());
    const q = w().q, last = heard.slice(since).filter((x) => lines.includes(x)).at(-1);
    out.dos.push(q.do);
    if (last !== OPENING.lines[q.do] || begun === null || stage.time - begun < 1) out.unsaid.push(`${q.item}: ${last} ${begun === null ? "" : (stage.time - begun).toFixed(2)}`);
    await run(1); if (!heard.slice(since).includes(passenger())) out.unsaid.push(q.item + ": no name");
  };
  const mark = () => { since = heard.length; begun = null; };
  const after = () => heard.slice(since);
  const item = (name) => w().tray.items.find((x) => x.name === name && !x.gone), wrongs = () => w().tray.items.filter((x) => x.name !== w().q.right && !x.gone);
  const seatAt = () => s.V(0.56, 2, 0.04), far = (it) => it.mesh.position.distanceTo(seatAt());
  // How often it goes toward the seat and comes back, and whether the seat is lit meanwhile.
  const watch = async (it, time) => { const d = []; let lit = false; for (let t = 0; t < time; t += 0.05) { await run(0.05); d.push(far(it)); lit ||= w().halo.visible; } const top = Math.max(...d.slice(-6)); let dips = 0, down = false; for (const x of d) { if (!down && x < top - 0.3) { dips++; down = true; } else if (down && x < top - 0.3) continue; else if (x > top - 0.15) down = false; } return { dips, lit, far: top }; };

  // The first visit: the app does the first pair.
  await ready(); mark();
  for (let i = 0; i < 600 && !(w().k === 1 && s.asked()); i++) { const o = after().find((x) => lines.includes(x)); if (o && begun === null) begun = stage.time; await run(0.05); }
  out.example = +(stage.time - began).toFixed(1); out.why = after().filter((x) => x[0] === "~");
  out.first = out.why.length === 2;
  await ready();

  // A tap on a thing: named, it steps out, stands bigger, leans twice; a tap on another sends it back; left alone, it leans again.
  const [a, b] = wrongs(); mark(); await run(1.5);
  const z0 = a.mesh.position.z, k0 = a.mesh.scale.x;
  await tap(s.mid(a)); const one = await watch(a, 3);
  out.named = after().includes(a.name); out.stays = w().phase() === "ask" && !a.slot; out.out = +(a.mesh.position.z - z0).toFixed(2); out.bigger = +(a.mesh.scale.x / k0).toFixed(2); out.leans = one.dips; out.lit = one.lit;
  if (env.PICTURES) { await run(0.05); await tap(s.mid(b)); await tap(s.mid(a)); await run(0.25); for (let i = 0; i < 80 && !(far(a) < one.far - 0.45); i++) await run(0.02); picture("leaning"); await run(2); }
  await tap(s.mid(b)); await run(1.2); out.back = +Math.abs(a.mesh.position.z - z0).toFixed(2); out.other = +(b.mesh.position.z - a.mesh.position.z).toFixed(2);
  // Left alone, the hand goes to the right one: never to the one that stands in front and is wrong.
  const pointed = []; for (let i = 0; i < 240 && pointed.length < 1; i++) { await run(0.05); const f = app.guide.finger; if (f?.down) { const it = item(w().q.right), [x, y] = stage.spot(s.mid(it)()); pointed.push(Math.hypot(f.x - x, f.y - y)); } } out.again = pointed.length && pointed[0] < 40 ? 1 : 0;

  // The passenger tapped, and eight seconds of nothing: the rule again.
  const ruleNow = () => after().includes(OPENING.lines[w().q.do]) && after().indexOf(passenger()) > after().indexOf(OPENING.lines[w().q.do]);
  mark(); await tap(() => w().nodes[w().k + 1].localToWorld(s.V(-0.56, 1.6, 0))); await run(3); out.tapped = ruleNow();
  mark(); await run(11); out.idle = ruleNow();

  // A second tap sends it: here a wrong one. Then why, then the rule again.
  await tap(s.mid(a)); await run(0.4); mark(); await tap(s.mid(a)); await run(0.2); out.sent = w().phase() === "judge";
  begun = null; await ready(); const m = after().filter((x) => x !== "big rig");
  out.miss = JSON.stringify(m.slice(0, 4)) === JSON.stringify(["~" + passenger(), "~" + a.name, OPENING.lines[w().q.do], passenger()]);

  // A little pull only steps it out; a pull toward the seat sends it. After the right one he hears why.
  const little = async (it, k) => { const at = s.mid(it)(), to = at.clone().lerp(s.V(0.56, 2.3, 0.05), k); await drag(() => at, () => to, 0.4); };
  await little(wrongs()[0], 0.12); await run(0.5); out.little = w().phase() === "ask" && !w().busy();
  const right = w().q.right, who = passenger(); mark(); await little(item(right), 0.6); await run(0.2); out.pulled = w().phase() === "judge";
  for (let i = 0; i < 100 && after().filter((x) => x[0] === "~").length < 2; i++) await run(0.05);
  out.right = JSON.stringify(after().filter((x) => x[0] === "~").slice(0, 2)) === JSON.stringify(["~" + who, "~" + right]);
  mark(); await ready();
  // The third: the right one, and while the two names are said he taps about. It counts all the same.
  const had = w().goal.n; await little(item(w().q.right), 0.6); for (let i = 0; i < 8; i++) { await tap({ x: p.wide * [0.15, 0.5, 0.85][i % 3], y: p.high * 0.3 }); await run(0.3); }
  for (let i = 0; i < 160 && w().goal?.n === had; i++) await run(0.05); out.about = (w().goal?.n ?? 0) - had;
  log("RULE", JSON.stringify(out));
};
