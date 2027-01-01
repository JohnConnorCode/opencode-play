/* Any screen in numbers: no picture, no browser. It opens it, touches it everywhere and says what does not meet STANDARD.md.
   node scripts/try.mjs ship [820x1180] [--level 3] [--who gus] [--place beach] [--list]     --list: every spot without an answer, not only how many
   Every line that begins with NO has to be repaired. The last line says "all good", or how many. */
import { open } from "../tests/stand.mjs";
const args = process.argv.slice(2), id = args[0], [wide, high] = (args.find((a) => /^\d+x\d+$/.test(a)) || "820x1180").split("x").map(Number), opt = (n) => { const i = args.indexOf("--" + n); return i < 0 ? undefined : args[i + 1]; }, all = args.includes("--list");
const LIMIT = { triangles: 300e3, draws: 60, shadow: 40, open: 260, think: 8, left: 0.02 }, bad = [], no = (ok, line) => { console.log((ok ? "    " : "NO  ") + line); if (!ok) bad.push(line); };
process.on("unhandledRejection", (e) => { if (!e?.left) { bad.push(String(e)); console.log("NO  FAILED", e?.stack?.split("\n").slice(0, 4).join("\n")); } });
const level = +(opt("level") || 0);
let away = 0; const how = { ...(opt("who") && { who: opt("who") }), ...(opt("place") && { place: opt("place") }) };

// As in the page: its files and its land are fetched and made while he is still at home (ahead); what then is left is what he waits for.
const t0 = performance.now(), s = await open({ first: id, only: id === "workshop" ? ["drive"] : [] /* Behind the gate is the road. */, wide, high, level, how, settle: false, ahead: !args.includes("--cold"), warm: (ms) => (away = ms) }), opened = performance.now() - t0 - away; const { app, stage, run, log, three } = s, { Vector2 } = three;
await run(+(opt("wait") || 6));

// ---------- how much is drawn ----------
let extra = 0; const heavy = [], { draws, shadows: shadow, triangles: tris } = s.draws(); // What the camera and the sun really see (tests/stand.mjs).
stage.scene.traverseVisible((o) => { if (!o.isMesh || !o.geometry.index) return; const n = (Math.min(o.geometry.drawRange.count, o.geometry.index.count) / 3) * (o.isInstancedMesh ? o.count : 1); if (!(o.layers.mask & 1)) return; if (o.userData.extra) extra += n; heavy.push([Math.round(n / 1000), o.name || o.userData.name || o.node || (o.isInstancedMesh ? "many" : "mesh")]); });
no(opened <= LIMIT.open, `${id} ${wide}x${high}: opened in ${Math.round(opened)} ms here (at most ${LIMIT.open}), and ${Math.round(away)} before he comes`);
no(tris <= LIMIT.triangles, `${Math.round(tris / 1000)}k triangles (at most ${LIMIT.triangles / 1000}k), ${Math.round(extra / 1000)}k of them only decoration; the heaviest: ${heavy.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([n, w]) => `${w} ${n}k`).join(", ")}`);
no(draws <= LIMIT.draws, `${draws} draws (at most ${LIMIT.draws})`); no(shadow <= LIMIT.shadow, `${shadow} of them with a shadow (at most ${LIMIT.shadow})`);

// ---------- a finger on empty places turns the view, and it glides ----------
const eye = () => [stage.camera.position.x, stage.camera.position.y, stage.camera.position.z], far = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
const free = (() => { for (let k = 0; k < 400; k++) { const x = wide * (0.15 + 0.7 * ((k * 0.618) % 1)), y = high * (0.12 + 0.76 * ((k * 0.381) % 1)); if (!app.touch.find(x, y)) return [x, y]; } return null; })();
const race = id === "race" && app.now.state, car = race ? { get x() { return race().x; }, z: 0 } : app.now?.drive?.way; // One vehicle to steer: there a finger anywhere moves it, and the view stays with it.
if (car) {
  const at = () => [car.x, car.z], from = [wide * 0.5, high * 0.72], a = at(), side = a[0] > 0 ? -1 : 1; let most = 0, was = a; const see = () => { const b = at(); most = Math.max(most, Math.hypot(b[0] - was[0], b[1] - was[1])); was = b; };
  const f = await s.press(...from); for (let i = 1; i <= 20; i++) { await f.move(from[0] + side * wide * 0.012 * i, from[1]); see(); } const b = at(); await f.up(); for (let i = 0; i < 90; i++) { await run(1 / 60); see(); } await run(5); const c = at(); await run(0.5); const d = at(); /* He may have to roll back a little, so that all of him is in the picture. */
  no((b[0] - a[0]) * side > 0.4, `it goes where his finger pulls (${((b[0] - a[0]) * side).toFixed(2)})`); no(most < 0.5, `without a jump, also when he lets go (${most.toFixed(2)} at most in one picture)`); no(Math.hypot(d[0] - c[0], d[1] - c[1]) < 0.3, `and comes to rest by itself (${Math.hypot(d[0] - c[0], d[1] - c[1]).toFixed(2)})`);
} else if (free) { const a = eye(); await s.drag(free, [free[0] + (free[0] > wide / 2 ? -1 : 1) * wide * 0.3, free[1]], 0.25); const b = eye(); await run(0.25); const c = eye(); no(far(a, b) > 0.05, `the view turns with his finger (${far(a, b).toFixed(2)})`); no(far(b, c) > 0.005, `and glides on (${far(b, c).toFixed(3)})`); await run(5); const d = eye(); const w = s.stage.sway, off = Math.abs(w.yaw.x - w.yaw.home) + Math.abs(w.pitch.x - w.pitch.home); no(off < 0.03 || far(a, d) < 1.5, `and comes back (${off.toFixed(3)} still turned after 5 s)`); /* What his finger turned; the game's own camera may be elsewhere by now. */ } else no(false, "nowhere to pull the view");

// ---------- every spot of the screen answers, and what has a shape has a name ----------
const hidden = new Set(), dumb = [], still = [], unnamed = new Map(), named = new Map(), nx = 9, ny = Math.round((9 * high) / wide), zones = new Set();
for (let j = 0; j < Math.max(6, Math.min(14, ny)); j++) for (let i = 0; i < nx; i++) {
  if (app.id !== id || !app.now) break; // He is somewhere else now: that is for the plays to look at.
  const x = Math.round(wide * ((i + 0.5) / nx)), y = Math.round(high * ((j + 0.5) / Math.max(6, Math.min(14, ny))));
  const zone = app.touch.find(x, y), hit = zone ? null : app.answer.under(x, y), thing = hit && app.answer.thing(hit), from = log.length, t = stage.time, moving = app.answer.now.size, flying = app.flies?.list.length || 0;
  const f = await s.press(x, y); await run(0.05); await f.up(); await run(0.1);
  const heard = log.slice(from).some((e) => ["play", "say", "loop", "open", "mute"].includes(e.kind));
  if (!heard) dumb.push([x, y, zone ? "toy" : hit ? "thing" : "sky"]);
  if (zone) zones.add(zone);
  if (hit && !zone) { const wide = thing && Math.max(thing.box.max.x - thing.box.min.x, thing.box.max.z - thing.box.min.z), ground = !thing || wide > 7; if (!ground) { const n = thing.name; let secret = false; for (let p = hit.object; p; p = p.parent) secret ||= !!p.userData.secret; if (n) named.set(n, (named.get(n) || 0) + 1); else if (secret) hidden.add(hit.object.uuid); else { const p = hit.point, key = `#${hit.color.getHexString()} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`; unnamed.set(key, `${key} (screen ${x}, ${y})`); } if (app.answer.now.size <= moving && !(app.flies?.list.length > flying) && !heard) still.push([x, y]); } }
  await run(0.25);
}
no(!dumb.length, `${dumb.length} of the spots he can touch make no sound at once${dumb.length ? ": " + dumb.slice(0, all ? 999 : 8).map((d) => d.join(" ")).join(" | ") : ""}`);
no(!unnamed.size, `${unnamed.size} things without a name${unnamed.size ? ": " + [...unnamed.values()].slice(0, all ? 999 : 6).join(" | ") : ""}`);
console.log(`    ${named.size} things with a name: ${[...named.keys()].slice(0, 40).join(", ")}; ${zones.size} toys of the game${hidden.size ? `, ${hidden.size} pieces of things whose name would give the answer away` : ""}`);
const mute = [...new Set(log.filter((e) => e.kind === "mute").map((e) => e.what))]; no(!mute.length, `${mute.length} lines without a voice${mute.length ? ": " + mute.slice(0, 20).join(" | ") : ""}`);
const missing = [...new Set(log.filter((e) => e.missing).map((e) => e.what))]; no(!missing.length, `${missing.length} sounds without a file${missing.length ? ": " + missing.join(" ") : ""}`);

// ---------- the time it takes ----------
let slow = 0; const many = []; for (let i = 0; i < 300; i++) { const t = performance.now(); await run(1 / 60); many.push(performance.now() - t); } many.sort((a, b) => a - b); slow = many[285]; no(slow < LIMIT.think, `${many[150].toFixed(1)} ms of thinking a picture, the slow ones ${slow.toFixed(1)} (at most ${LIMIT.think})`);
console.log(bad.length ? `${bad.length} to repair` : "all good", `| memory ${Math.round(process.memoryUsage().rss / 1e6)} MB`); process.exit(bad.length ? 1 : 0);
