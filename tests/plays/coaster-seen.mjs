// The roller coaster on one screen size: what he chooses from is whole, big and apart; nothing covers it; on the ride the train stays in view and the camera stays out of the ground.
import { Raycaster } from "../../next/engine/three.js";
import { solver } from "./coaster-first.mjs";
export default async (p) => {
  const { app, stage, run, tap, edges, log, wide, high } = p, s = solver(p), w = () => app.now.w, found = new Set();
  app.keep.data.seen["gus:coaster"] = 1;
  if (p.env.N) app.keep.put("gus", "coaster", +p.env.N);
  app.go("home"); await run(0.3); app.go("it"); await run(0.3); // Opened again: no example runs beside what he does here.
  const whole = (name, b, low = 2) => { if (b.left < 2 || b.top < 2 || b.right > wide - 2 || b.bottom > high - low) found.add(`${name} cut off (${Math.round(b.left)} ${Math.round(b.top)} ${Math.round(wide - b.right)} ${Math.round(high - b.bottom)})`); return b; };
  const over = (a, b, by = 4) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > by && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > by;
  const onScreen = (name, at) => { const [x, y] = stage.spot(at); if (x < 8 || y < 8 || x > wide - 8 || y > high - 8) found.add(`${name} off the screen (${Math.round(x)} ${Math.round(y)})`); };
  const smallest = { thing: 999 };
  for (let k = 0; k < 3; k++) {
    await s.until(s.asked); await run(1.2);
    const items = w().tray.items.filter((x) => !x.gone), boxes = items.map((it) => whole("the " + it.name, edges(it.mesh), 24));
    boxes.forEach((b, i) => { const size = Math.max(b.right - b.left, b.bottom - b.top); smallest.thing = Math.min(smallest.thing, Math.round(size)); if (size < 64 || Math.min(b.right - b.left, b.bottom - b.top) < 30) found.add(`the ${items[i].name} only ${Math.round(b.right - b.left)} × ${Math.round(b.bottom - b.top)}`); boxes.forEach((c, j) => j > i && over(b, c) && found.add(`${items[i].name} and ${items[j].name} overlap`)); });
    const rider = w().riders().find((r) => r.car === k + 1 && !r.seat), r = whole("the passenger " + rider.word, edges(rider.mesh));
    for (const b of boxes) if (over(b, r)) found.add(`a thing covers the passenger ${rider.word}`);
    onScreen("the free seat", w().nodes[k + 1].localToWorld(s.V(0.56, 0.9, 0)));
    const c = stage.spot(w().goal.body.localToWorld(s.V())), d = stage.spot(w().goal.body.localToWorld(s.V(0.6, 0, 0))), half = Math.abs(d[0] - c[0]);
    if (c[0] - half < 2 || c[0] + half > wide - 2 || c[1] - half < 2) found.add("the star cut off"); if (half < 12) found.add("the star only " + Math.round(half * 2));
    // One tap: the one that stands in front is whole too, and covers neither the passenger nor the others.
    const one = items[k % 3]; await tap(s.mid(one)); await run(3); // Named, leaned twice, and standing.
    const big = whole("the " + one.name + " in front", edges(one.mesh), 24);
    if (over(big, r, 22)) found.add(`the ${one.name} in front covers the passenger by ${Math.round(Math.min(big.bottom, r.bottom) - Math.max(big.top, r.top))}`); boxes.forEach((b, i) => { if (items[i] === one) return; const hid = Math.max(0, Math.min(big.right, b.right) - Math.max(big.left, b.left)) * Math.max(0, Math.min(big.bottom, b.bottom) - Math.max(big.top, b.top)) / ((b.right - b.left) * (b.bottom - b.top)); if (hid > 0.25) found.add(`the ${one.name} in front hides ${Math.round(hid * 100)}% of the ${items[i].name}`); });
    await s.choose({ pull: k === 1 });
  }
  await s.until(() => w().phase() === "lever" && !w().busy()); await run(1);
  const knob = stage.spot(w().knob()); if (knob[1] > high - 40 || knob[0] < 40 || knob[0] > wide - 40) found.add("the lever's knob at " + knob.slice(0, 2).map(Math.round));
  await s.lever();
  // Every tenth of a second of the ride: from the camera a straight look at points on every car, past all the rails, posts, ribs, trees, hills and bears.
  const ray = new Raycaster(), V = s.V, shares = [], beside = {};
  let hidden = 0, n = 0, chase = 0;
  while (w().phase() === "ride" && n < 600) {
    await run(0.1); if (++n < 5 || w().phase() !== "ride") continue; // The first moment the camera is still on its way.
    const cam = stage.camera.position, shot = w().shot(), train = new Set(w().train); for (const o of w().nodes) o.traverse((x) => train.add(x));
    const solid = []; stage.place.group.traverseVisible((o) => { if (o.isMesh && !train.has(o) && o.material.depthWrite) solid.push(o); });
    stage.scene.updateMatrixWorld();
    let seen = 0, all = 0, x0 = 1e9, x1 = -1e9;
    for (const car of w().nodes) for (const [x, y] of [[-0.7, 0.9], [0.7, 0.9], [0, 0.4], [0, 1.5]]) {
      const at = car.localToWorld(V(x, y, 0.3)), [sx, sy, sz] = stage.spot(at); if (sz > 1 || sx < 0 || sy < 0 || sx > wide || sy > high) continue; // Beside the screen: near the camera the train is longer than it.
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); const to = at.sub(cam), far = to.length(); ray.set(cam, to.normalize()); ray.far = far - 0.3; all++; if (!ray.intersectObjects(solid, false).length) seen++;
    }
    hidden = seen < 2 ? hidden + 1 : 0; if (hidden === 4) found.add(`the train is out of sight at ${(n / 10).toFixed(1)} s (${shot})`);
    shares.push(all ? seen / all : 0); if (shot === "chase") chase++;
    if (shot === "lift" || shot === "loop" || shot === "splash") (beside[shot] ||= []).push((x1 - x0) / wide);
    if (cam.y < 0.3) found.add(`the camera is in the ground at ${(n / 10).toFixed(1)} s`);
  }
  shares.sort((a, b) => a - b);
  const often = shares[Math.floor(shares.length * 0.15)], middle = shares[Math.floor(shares.length / 2)], widths = Object.fromEntries(Object.entries(beside).map(([k, v]) => [k, +v.sort((a, b) => a - b)[Math.floor(v.length / 2)].toFixed(2)]));
  if (often < 0.4 || middle < 0.75) found.add(`the train is hidden: half the time ${middle.toFixed(2)} or less, ${often.toFixed(2)} often`);
  if (!beside.lift || Object.values(widths).some((x) => x < 0.5)) found.add("from beside the train is small: " + JSON.stringify(widths));
  if (chase < n * 0.4) found.add(`only ${chase} of ${n} moments with them on the rail`);
  for (const f of found) console.log("SEEN", f);
  console.log("SEEN", found.size ? "" : "all whole"); log("smallest thing", smallest.thing, "points | train seen", often.toFixed(2), middle.toFixed(2), "| width from beside", JSON.stringify(widths), "| on the rail", chase, "of", n);
};
