// The child who only follows voice and hand (alone.mjs), at one step of the ladder: LEVEL=1…4.
import alone from "./alone.mjs";
export default (p) => { p.app.keep.setLevel("know", +p.env.LEVEL); return alone(p); };
