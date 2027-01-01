/* The whole app is one page with one stage. A game or the home place is opened on it, played, and taken off again; the next one is fetched while he still plays this one. */
import { Stage } from "./engine/stage.js";
import { Touch } from "./engine/touch.js";
import { Sound } from "./engine/sound.js";
import { Keep } from "./engine/keep.js";
import { Ui } from "./engine/ui.js";
import { Answer } from "./engine/answer.js";
import { Bits } from "./engine/bits.js";
import { Guide } from "./engine/guide.js";
import { GAMES } from "./games.js";

const LOADS = { home: () => import("./home/home.js"), space: () => import("./home/space.js"), ...Object.fromEntries(Object.entries(GAMES).map(([id, g]) => [id, g.load])) };
export { LOADS as GAMES };
export class App {
  constructor({ stage, touch, sound, keep, ui, games = LOADS }) {
    Object.assign(this, { stage, touch, sound, keep, ui, games, film: stage.film });
    touch.app = this; this.answer = new Answer(this);
    let since = 0, last = -99;
    stage.canvas.addEventListener("pointerdown", () => (last = stage.time));
    // His stars stand on the way home, in every game: what he won is never gone.
    stage.steps.add(() => { const h = this.home, n = keep.data.stars; if (h && h.stars !== n) { h.count?.(n); h.stars = n; } });
    // Minutes count only while he really plays: a touch within the last 40 seconds.
    stage.steps.add((dt, time) => { since += dt; if (since > 10) { if (time - last < 40 && this.id && this.id !== "home") this.keep.minutes(this.id, since); since = 0; } });
  }
  /** What flies: dust, sparks, drops. One for the whole app. */
  get bits() { return (this.flies ||= new Bits(this.stage)); }
  /** Says and shows him what to do now: one goal at a time (engine/guide.js). */
  get guide() { return (this.guides ||= new Guide(this)); }
  async go(id, how) {
    const turn = (this.turn = {});
    this.opening = id;
    const game = (await this.games[id]().catch((e) => { this.stage.iris.open(); throw e; })).default;
    performance.mark("fetched " + id);
    await this.work?.catch(() => {}); // What is still being built is finished first, and then taken off like any other.
    if (this.turn !== turn) return; // He went somewhere else meanwhile.
    this.leave();
    // What was just about to happen in the old game happens now, and then it is quiet for good.
    await new Promise((f) => setTimeout(f));
    if (this.turn !== turn) return;
    this.leave();
    this.id = id;
    this.home = id === "home" ? null : this.ui.button({ icon: "home", label: "Home", place: "left top", on: () => this.go("home", { from: id }) }); // One touch, from everywhere.
    if (id === "home") this.ui.button({ icon: "bars", label: "For grown-ups: his progress", place: "right top", hold: 900, tell: "Grown-ups: hold", on: () => location.assign(new URL(location.href.includes("/next/") ? "grownups/index.html" : "grownups", location.href)) }); // Not a link of this version's folder: the address in the bar counts.
    this.stage.room = { left: 0, right: 0, top: 0, bottom: 0 };
    try { this.now = await (this.work = game.open(this, how)); } catch (e) { if (id !== "home" && this.turn === turn) this.go("home"); throw e; } // Never a dead screen.
    if (this.turn !== turn) return; // The next one takes it off.
    performance.mark("built " + id);
    const he = this.now?.robot?.group.position; this.stage.iris.open(he && he.clone().setY(he.y + 1.3));
    dispatchEvent(new CustomEvent("opened", { detail: id }));
    globalThis.requestAnimationFrame?.(() => requestAnimationFrame(() => { if (this.turn === turn) document.documentElement.dataset.ready = id; })); // Its first picture is drawn: whoever takes pictures of it waits for this (tests/core.browser.cjs).
  }
  /** Where he may go from here: its files are fetched a little after this place stands, while he plays. */
  ahead(id, how) { const turn = this.turn; setTimeout(() => { if (this.turn === turn) this.games[id]?.().then((m) => m.default.ahead?.(how || {}, this)).catch(() => {}); }, 1200); }
  leave() {
    this.now?.close?.();
    this.now = null;
    this.guides?.clear(); this.touch.clear(); this.answer.clear(); if (this.flies) this.flies.list.length = 0;
    this.film.stop();
    this.sound.quiet();
    if (this.stage.place) this.stage.place.sing = null; // The old place stays to be seen until the new one stands, but it says nothing more.
    this.ui.clear();
  }
}
/** No 3D here: the first version of the app, and the other pages, as links. */
function flat(e) { document.body.classList.add("flat"); const m = document.createElement("main"); m.innerHTML = `<h1>Aury's Space</h1><p>This device cannot show the 3D world right now. Closing other pages and opening this one again often helps.</p>${[["run", "Races"], ["garage", "Garage"], ["numbers", "Math"], ["read", "Read"], ["spell", "Spell"], ["words", "Letters"], ["math", "Blocks"], ["story-robot", "Stories"], ["solar", "Planets"], ["body", "Body"], ["ramps", "Rolling lab"], ["earth", "Earth"], ["before", "The first version"], ["grownups", "For grown-ups"]].map(([to, name]) => `<a href="/${to}">${name}</a>`).join("")}`; document.body.append(m); console.warn(String(e)); return null; }
export function start(first = "home") {
  performance.mark("started");
  addEventListener("unhandledrejection", (e) => { if (e.reason?.left) e.preventDefault(); }); // What still waited when he left a game ends without a word.
  let stage; try { stage = new Stage(document.getElementById("stage")); } catch (e) { return flat(e); }
  const app = new App({ stage, touch: new Touch(stage), sound: new Sound(), keep: new Keep(), ui: new Ui(document.getElementById("ui"), stage) });
  const [id, who] = location.hash.slice(1).split("/"); app.go(LOADS[id] ? id : first, who && { who }); // #workshop/rex: with that robot.
  return app;
}
