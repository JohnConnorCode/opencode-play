// The body, played by a child who is alone (planets-kit.mjs). Only the names of the things stand here, for what a fault is called.
import { playsAlone } from "./planets-kit.mjs";
const NAMES = ["zip", "mouth", "heart", "brain", "lungs", "stomach", "liver", "kidneys", "bladder", "intestines", "spleen", "pancreas", "eyes", "nerves", "muscles", "bones", "apple", "carrot", "water", "bone", "flag", "skull", "ribs", "hips", "arm", "leg", "foot"];
export const name = (app) => { const v = app.now.see(); return [...NAMES.flatMap((k) => { try { const p = v.at(k); return p ? [[k, p]] : []; } catch (_) { return []; } }), ...(v.hand ? [["hand", v.hand()]] : [])]; };
// Where three float out for a question: three different ones, and the right one once among them.
export const also = (app) => { const v = app.now.see(), c = v.choices || []; if (v.q && c.length && (c.length !== 3 || new Set(c).size !== 3 || c.filter((k) => k === v.q.answer).length !== 1)) return `the three of a question are ${c.join(", ")}, asked is ${v.q.answer}`; };
export default playsAlone("body", name, also);
