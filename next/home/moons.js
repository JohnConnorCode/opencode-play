/* The places that are a page of their own beside this app: the earlier games. at: which place of his world (home.js) it is, page: what it opens. The first ones are small worlds too, reached with the rocket (space.js).
   The new ones (to, in games.js) come one at a time, each when it is finished: then the place on his world opens the new one, and the small moon still opens the earlier one, by the name it has from then on (old). Nothing he had goes away. The races, the garage and the Earth keep the place on his world; what is new beside them (game: the race with the numbers, the garage of the robots, the globe with the animals) hangs up here. */
export const MOONS = [{ id: "moon-body", name: "Body", old: "Old body", page: "body", to: "body", at: "body" }, { id: "moon-earth", name: "Earth", game: "Animal globe", page: "earth", to: "earth", at: "earth" }, { id: "moon-planets", name: "Planets", old: "Old planets", page: "solar", to: "planets", at: "planets" }, { id: "moon-rolling", name: "Rolling lab", old: "Old rolling lab", page: "ramps", to: "lab", at: "lab" }, { id: "moon-races", name: "Races", game: "Number race", page: "run", to: "race", at: "races" }, { id: "moon-garage", name: "Garage", game: "Robot garage", page: "garage", to: "garage", at: "garage" }];
export const PAGES = { ...Object.fromEntries(MOONS.filter((m) => !m.old).map((m) => [m.at, m.page])), math: "numbers", read: "read", spell: "spell", letters: "words", blocks: "math", stories: "story-robot" };
/** The finished site knows them without .html; a plain folder does not. */
export const pageOf = (page) => new URL(page + (location.protocol === "https:" ? "" : ".html"), location.origin + "/").href;
/** Off to that page. */
export const visit = (page, search = "") => location.assign(pageOf(page.page || page) + search);
const HAD = new Set();
/** Its files, fetched before he touches it. */
export function fetched(page) {
  if (HAD.has(page) || typeof fetch !== "function" || !globalThis.document?.createElement) return; HAD.add(page);
  fetch(pageOf(page)).then((r) => r.text()).then((t) => { for (const [, u] of t.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+\.(?:js|css))"/g)) fetch(new URL(u, pageOf(page)), { priority: "low" }).catch(() => {}); }).catch(() => HAD.delete(page));
}
