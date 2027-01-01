/* The places outside, in the order in which the round gates lead through them; from the last one it goes home. */
export const PLACES = { beach: () => import("../places/beach.js"), ice: () => import("../places/ice.js"), jungle: () => import("../places/jungle.js"), moon: () => import("../places/moon.js") };
const RING = Object.keys(PLACES);
/** Where the gate of a place leads. */
export const after = (name) => RING[RING.indexOf(name) + 1] || "home";
/** Where the next trip goes, when he was here last. */
export const next = (last) => RING[(RING.indexOf(last) + 1) % RING.length];
