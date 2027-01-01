/* The page of the garage (garage.html): he plays with the toys, nothing is asked. A finger anywhere, pulled: the toy goes that way. A tap on the ground: it goes there. A tap on the toy:
   it changes its shape. One button changes its shape. Every star is counted aloud, as far as he likes. The field itself: garage-world.js. */
(function () {
  "use strict";
  const { $, el, get, put, say, sfx, hush } = window.Learn, R = window.LearnRun, S = window.LessonScene, Hand = window.Hand, { T, clamp } = S, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fx = S.show(), at = new T.Vector3(), noise = (name, vol, rate) => window.Noise?.play(name, vol, rate);
  let store = R.clean(get("learn-run", {})), toy = null, yard = null, stars = 0, tricks = 0, turn = 0, number = null;
  const stage = window.BigStage($("scene"), step);
  if (!stage) return void ($("sorry").hidden = false);
  const level = R.level(store.points), mine = R.toys(level).filter((k) => S.toys[k]), keys = {}, rest = (ms) => new Promise((done) => setTimeout(done, ms));
  let name = mine.includes(store.toy) ? store.toy : mine[0], place = Math.floor(Math.random() * S.road.NAMES.length);

  // ---------- the voice counts ----------
  async function tell(parts) { const me = ++turn; for (const p of parts) if ((await say(p)) === "canceled" || me !== turn) return; }
  function star(s) {
    const n = ++stars;
    $("count").querySelector("b").textContent = n;
    $("count").setAttribute("aria-label", `${n} ${n === 1 ? "star" : "stars"}`);
    $("count").classList.remove("up"); void $("count").offsetWidth; $("count").classList.add("up");
    sfx("note", n);
    tell(R.name(n));
    // The number itself jumps out of the star.
    if (number) stage.free(number.h);
    const h = S.road.sign(n, 1.5, "#ffcb2e", 99);
    h.position.set(s.x, s.y + 0.8, s.z);
    stage.scene.add(h);
    stage.shine(h);
    number = { h, y: s.y + 0.8, t: 0 };
    S.road.forget(); // Each number is made once and thrown away again.
  }
  const on = {
    star, ten() { yard.party(90); sfx("cheer"); sfx("win"); toy.trick || trick(); }, crash() { sfx("boom"); }, squash() { sfx("boing"); toy.thump(0.8); }, ball() { sfx("pop"); }, bump() { sfx("boing"); },
    jump() { sfx("whoosh"); }, land() { sfx("land"); }, build() { sfx("whoosh"); }, fresh() { sfx("magic"); }, dig() { sfx("boom"); },
  };

  // ---------- toys, colours, places ----------
  function make(shape = 0) {
    pull = null;
    toy = S.toys[name](store.paint[name]);
    toy.snap(shape);
    toy.onclick = (at) => sfx("clack", Math.round(at * 10));
    toy.onland = (m) => { yard.puff(26); sfx("land"); noise("stomp", 0.6); if (m) { at.copy(yard.sit.position).y += 1.6; fx.ring(at); fx.sparks(at, 40); } if (m && toy.proud === "roar") sfx("roar"); };
    toy.onfire = () => sfx(toy.noise);
    stage.shine(toy.group);
    return toy;
  }
  const save = () => { store = { ...R.clean(get("learn-run", {})), toy: name, paint: store.paint }; put("learn-run", store); };
  function pick(k, color) {
    const old = toy, shape = toy.want;
    if (color) store.paint = { ...store.paint, [k]: color };
    name = k;
    save();
    make(shape);
    yard.swap(toy);
    stage.free(old.group);
    yard.puff(30);
    sfx("pop");
    trick();
    shelf();
  }
  function shelf() {
    // Only what he has, and nothing while it is only one: a grey 2, 4, 6, 8 says nothing to him, and a new toy comes to him at the finish line.
    $("toys").replaceChildren(...R.GIFTS.filter((g) => mine.length > 1 && mine.includes(g.toy)).map((g) => {
      return el("button", { class: "toy", type: "button", "aria-label": g.toy, "aria-pressed": String(name === g.toy), onclick: () => (name === g.toy ? trick() : pick(g.toy)) }, el("img", { src: `models/previews/toy-${g.toy}.jpg`, alt: "" }));
    }));
    const paints = R.paints(level);
    $("paints").replaceChildren(...paints.map((c) => el("button", { type: "button", style: `background:${c}`, "aria-label": `Colour ${c}`, "aria-pressed": String(store.paint[name] === c), onclick: () => pick(name, c) })));
  }
  async function go(to) {
    $("veil").classList.remove("off");
    await rest(calm ? 0 : 340);
    if (yard) stage.free(yard.group);
    place = (to + S.road.NAMES.length) % S.road.NAMES.length;
    make(toy?.want || 0);
    yard = S.yard(S.road.NAMES[place], toy, on);
    stage.show(yard.group, yard.place);
    mark.visible = false;
    $("veil").classList.add("off");
  }

  // ---------- what he does ----------
  // One trick after the other, so that each touch shows something else.
  function trick() {
    if (toy.trick || (toy.m > 0 && toy.m < 1) || yard.air) return;
    const l = toy.tricks[toy.m ? "bot" : "car"], t = l[tricks++ % l.length];
    toy.do(t);
    if (!["fire"].includes(t)) sfx({ honk: "robot", dig: "engine", punch: "whoosh", bite: "munch", egg: "magic", roar: "roar", stomp: "boom", dance: "robot" }[t] || (toy.wheels ? "boing" : "whoosh"));
  }
  // The full show: servos, a flash, sparks, and dust.
  function change() {
    if (yard.air || !toy.change(undefined, 1)) return;
    sfx("robot");
    noise("servo", 0.7);
    noise("power", 0.4);
    at.copy(yard.sit.position).y += 1.6;
    fx.flash(at);
    fx.sparks(at, 30, 0.7);
    yard.puff(30);
  }
  $("trick").onclick = trick;
  // The lever. A short touch: he changes all by himself. Pulled: only as far as the finger goes, forwards and back, as slowly as he likes.
  const knob = $("change"), slot = $("lever");
  let pull = null, pulled = false, shown = -1;
  knob.onclick = () => (pulled ? (pulled = false) : change());
  knob.addEventListener("pointerdown", (e) => {
    if (pull || !yard) return;
    try { knob.setPointerCapture(e.pointerId); } catch (_) {}
    pulled = false;
    pull = { id: e.pointerId, y: e.clientY, m: toy.m, long: Math.max(40, slot.clientHeight - knob.clientHeight || 0) };
  });
  knob.addEventListener("pointermove", (e) => {
    if (pull?.id !== e.pointerId || yard.air) return;
    if (!pulled && Math.abs(pull.y - e.clientY) > 8) { pulled = true; yard.stop(); sfx("robot"); }
    if (pulled) toy.pull = clamp(pull.m + (pull.y - e.clientY) / pull.long, 0, 1);
  });
  const free = (e) => { if (pull?.id === e.pointerId) pull = toy.pull = null; };
  knob.addEventListener("pointerup", free);
  knob.addEventListener("pointercancel", (e) => { free(e); pulled = false; });
  $("place").onclick = () => { sfx("magic"); go(place + 1); };
  // Where his finger points: on the toy, or a place on the ground. Above the hills it means: that way.
  const mark = new T.Mesh(new T.TorusGeometry(0.9, 0.12, 10, 36), new T.MeshBasicMaterial({ color: "#ffcb2e", transparent: true, opacity: 0.9, toneMapped: false }));
  mark.rotation.x = Math.PI / 2;
  stage.scene.add(mark);
  stage.scene.add(fx.group);
  const canvas = $("scene");
  // A finger anywhere: pulled, the toy goes that way (next/engine/pull.js); a tap on the ground sends it there; a tap on the toy changes its shape.
  let way = [0, -1], pulls = 0;
  const onGround = ([x, y]) => { const e = stage.camera.getWorldDirection(eye), k = y / Math.max(0.45, -e.y), n = Math.hypot(x, k) || 1; return [x / n, k / n]; };
  const drive = window.Pull.on(canvas, {
    off: () => !yard,
    start() { pulls++; yard.held = false; Hand.off(); if (Math.abs(yard.v) < 1) sfx(toy.m ? "whoosh" : toy.go); },
    tap(e) {
      if (Hand.lay > Hand.RESTS) return; // A thumb that lay there and lifts is no tap.
      const ray = stage.ray({ clientX: e.x, clientY: e.y }), { origin: o, direction: d } = ray;
      if (ray.distanceSqToPoint(yard.sit.position.clone().setY(yard.sit.position.y + 1.3)) < 2.6) return change();
      const far = d.y < -0.04 ? -o.y / d.y : 60;
      yard.to(o.x + d.x * far, o.z + d.z * far);
      drive.finger.go = 0;
      if (Math.abs(yard.v) < 1) sfx(toy.m ? "whoosh" : toy.go);
    },
  });
  const WAYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  addEventListener("keydown", (e) => {
    if (e.target.closest?.("button, a")) return;
    if (WAYS[e.key]) keys[e.key] = true; else if (e.key === " ") trick(); else if (e.key === "Enter") change(); else return;
    e.preventDefault();
  });
  addEventListener("keyup", (e) => { if (WAYS[e.key]) { delete keys[e.key]; if (!Object.keys(keys).length) yard?.stop(); } });

  // ---------- what there is to do ----------
  // The hand shows it and the voice says it, one thing at a time: the lever, a star, he himself. Later the next one, when nothing has happened for a while.
  const CAR = { Fizz: "dragon", Zip: "plane", Chomp: "car" }, eye = new T.Vector3(), seen = (x, y, z) => { eye.set(x, y, z).project(stage.camera); return [((eye.x + 1) / 2) * innerWidth, ((1 - eye.y) / 2) * innerHeight]; };
  const near = () => yard.stars.filter((s) => { const [x, y] = seen(s.x, s.y, s.z); return !s.gone && s.y < 2 && x > 40 && x < innerWidth - 40 && y > 100 && y < innerHeight * 0.66; }).sort((a, b) => Math.hypot(a.x - yard.x, a.z - yard.z) - Math.hypot(b.x - yard.x, b.z - yard.z))[0];
  const LEVER = () => [() => { const r = knob.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, ["turn", "into", "a", toy.want ? CAR[toy.name] || "truck" : "robot"]];
  const STAR = () => { const s = near(); return s ? [() => (s.gone ? null : seen(s.x, s.y, s.z)), ["get", "the", "star"]] : LEVER(); };
  const HIM = () => [() => seen(yard.sit.position.x, yard.sit.position.y + 1.3, yard.sit.position.z), ["tap", "the", toy.want ? "robot" : CAR[toy.name] || "truck"]];
  // First the pull: the hand goes down on the field and draws the way. It comes back only when he is stuck.
  const PULL = () => { const t0 = performance.now(); return [() => { const k = Math.min(1, ((performance.now() - t0) % 1800) / 1200); return [innerWidth * (0.42 + 0.3 * k), innerHeight * (0.72 - 0.18 * k)]; }, ["pull", "this", "way"]]; };
  const TURNS = [PULL, STAR, LEVER, HIM];
  let shows = 0, still = 0, idle = 0;
  function nudge() { const [where, line] = TURNS[shows++ % TURNS.length](); Hand.on(where); tell(line); }
  addEventListener("pointerdown", () => { Hand.off(); still = 0; }, true);

  function step(dt) {
    if (!yard) return;
    if (stage.frames && !document.documentElement.dataset.ready) document.documentElement.dataset.ready = "garage";
    window.Noise?.engine(Math.abs(yard.v) > 0.5 && toy.wheels && toy.m < 0.5 ? Math.abs(yard.v) : null);
    fx.step(dt);
    const f = drive.step(dt);
    if (f.held) way = onGround(f.dir);
    if (f.held || yard.hand) yard.pull(way[0], way[1], f.go);
    still = f.held || Math.abs(yard.v) > 0.5 || toy.trick ? 0 : still + dt;
    // Eight quiet seconds, and help comes; it goes again after a moment.
    if (idle && (idle -= dt) <= 0) { idle = 0; Hand.off(); }
    if (still > (shows ? 8 : 1.5) && $("veil").classList.contains("off") && !document.hidden) { still = 0; idle = 4; nudge(); }
    const held = Object.keys(keys);
    if (held.length) { const [x, z] = held.reduce((s, k) => [s[0] + WAYS[k][0], s[1] + WAYS[k][1]], [0, 0]); if (x || z) yard.to(yard.x + x * 8, yard.z + z * 8); }
    yard.step(dt, calm);
    if (toy.m !== shown) slot.style.setProperty("--m", (shown = toy.m).toFixed(3));
    yard.camera(stage.camera, stage.shape, dt);
    stage.light(yard.x, yard.z - 2);
    const goal = yard.goal, far = goal ? Math.hypot(goal.x - yard.x, goal.z - yard.z) : 0;
    mark.visible = far > 1.6;
    if (goal) { mark.position.set(goal.x, yard.ramp(goal.x, goal.z) + 0.12, goal.z); mark.scale.setScalar(1 + (calm ? 0 : Math.sin(yard.clock * 7) * 0.09)); }
    if (number) {
      number.t += dt;
      const f = number.t / 1.5, k = Math.min(1, f * 5) * (1 + 0.25 * Math.sin(Math.PI * clamp(f * 3, 0, 1))) * (1 - clamp((f - 0.75) / 0.25, 0, 1));
      number.h.position.y = number.y + f * 1.7;
      number.h.scale.setScalar(Math.max(0.001, k));
      if (f >= 1) { stage.free(number.h); number = null; }
    }
  }
  shelf();
  go(place);
  addEventListener("pagehide", () => { turn++; hush(); });
  window.garagePage = { get yard() { return yard; }, get toy() { return toy; }, get stars() { return stars; }, get frames() { return stage.frames; }, get shows() { return shows; }, change, trick, go };
})();
