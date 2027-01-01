// The child alone (alone.mjs) at the level where the card is a whole line: first the actor, then its place.
import alone from "./alone.mjs";
export default async (p) => { p.app.keep.setLevel("read", 7); await alone(p); };
