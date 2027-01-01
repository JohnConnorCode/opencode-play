/* The standard (STANDARD.md) as a gate: scripts/next-release.mjs runs it before it builds anything. node --test tests/next-standard.mjs
   What an older screen still owes stands in next-owed.json, a number for each file. It may fall, never rise; a new file starts at zero. After a repair: LOWER=1 node --test tests/next-standard.mjs writes the lower numbers down. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "../next"), owedFile = path.join(import.meta.dirname, "next-owed.json"), read = (f) => fs.readFileSync(path.join(root, f), "utf8"), list = (dir) => fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".js")).map((f) => `${dir}/${f}`);

const OUTSIDE = [ // What a screen never makes for itself, and where the kit has it.
  [/new (?:WebGLRenderer|Scene|PerspectiveCamera|OrthographicCamera)\b/g, "its own renderer, scene or camera (stage.js)"],
  [/new (?:Directional|Point|Spot|Hemisphere|Ambient|RectArea)Light\b/g, "its own lamp (stage.js)"],
  [/new (?:Mesh\w*|Shader|RawShader)Material\b/g, "its own paint (paint.js)"],
  [/addEventListener\("(?:pointer|touch|mouse|click|wheel)/g, "its own listener for his finger (touch.js)"],
  [/\b(?:setInterval|requestAnimationFrame)\(/g, "its own clock (stage.steps, film)"],
  [/new (?:InstancedMesh|BatchedMesh)\b/g, "raw instances (many.js)"],
  [/new Raycaster\b/g, "its own hit test (answer.js)"],
  [/new Audio\b|speechSynthesis/g, "its own sound (sound.js)"],
  [/\bc: "#[0-9a-fA-F]{3,8}"/g, "a colour of its own (colors.js)"],
  [/new (?:Box|Sphere|Cylinder|Cone|Torus|Plane)Geometry\b/g, "a raw shape (shape.js)"],
];
const owes = (text) => { const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1"), out = {}; for (const [what, name] of OUTSIDE) { const n = [...code.matchAll(what)].length; if (n) out[name] = n; } return out; };
test("every screen stands on the one kit; what older ones still owe only gets less", () => {
  const owed = fs.existsSync(owedFile) ? JSON.parse(fs.readFileSync(owedFile, "utf8")) : {}, now = {}, more = [];
  for (const f of [...list("home"), ...list("models"), ...list("games"), ...list("places"), ...list("things")]) { const o = owes(read(f)), n = Object.values(o).reduce((a, b) => a + b, 0); if (n) now[f] = n; if (n > (owed[f] || 0)) more.push(`${f} owes ${n}, before it was ${owed[f] || 0}: ${Object.entries(o).map(([k, v]) => `${v}× ${k}`).join(", ")}`); }
  if (process.env.LOWER && (!more.length || !fs.existsSync(owedFile))) fs.writeFileSync(owedFile, JSON.stringify(now, null, 1) + "\n");
  assert.deepEqual(more, []);
});
test("never under two real points for a point, on any screen and however slow the device is", async () => {
  Object.assign(globalThis, { document: { createElement: () => ({}) } }); const { dots } = await import("../next/engine/stage.js");
  for (const [name, own, wide, high] of [["iPad", 2, 820, 1180], ["iPad lying", 2, 1180, 820], ["iPad Pro 13", 2, 1032, 1376], ["iPad mini", 2, 744, 1133], ["iPhone", 3, 390, 844], ["iPhone lying", 3, 844, 390], ["small iPhone", 2, 320, 568], ["laptop", 2, 1440, 900]]) assert.ok(dots(own, wide, high) >= 2, name);
  assert.equal(dots(3, 390, 844), 3);
  assert.equal(dots(1, 1280, 800), 1.5);
  assert.equal(dots(1, 3840, 2160), 1);
  assert.ok(!/dpr|ratio|dots/.test(read("engine/stage.js").match(/const STEPS = .*/)[0]), "a slower step takes sharpness away"); assert.match(read("engine/stage.js"), /antialias: true/);
});
test("every place and every thing has a name, and every name has a voice", async () => {
  const said = JSON.parse(read("sounds/words.json")), key = (s) => s.toLowerCase().replace(/[^a-z0-9' ]/g, "").trim(), { names } = JSON.parse(execFileSync(process.execPath, [path.resolve(root, "../scripts/next-lines.mjs")], { encoding: "utf8" }));
  for (const f of list("models")) for (const x of [(await import(path.join(root, f))).default].flat()) assert.ok(x.name, f + " has no name");
  assert.deepEqual(names.filter((n) => !said[key(n)]), []);
});
