/* Run before every release: node scripts/stamp-offline.cjs
   Names the offline set after what is in it, so tablets fetch the new one together. */
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.resolve(__dirname, ".."), file = path.join(root, "sw.js");
const files = (sw) => [...sw.slice(sw.indexOf("FIRST = ["), sw.indexOf("];")).matchAll(/"(\/[^"]*)"/g)].map(([, p]) => (p === "/" ? "index.html" : p.includes(".") ? p : p + ".html"));
function release(sw) {
  const hash = crypto.createHash("sha256").update(sw.replace(/RELEASE = "[^"]*"/, ""));
  for (const f of files(sw)) hash.update(fs.readFileSync(path.join(root, f)));
  return hash.digest("hex").slice(0, 10);
}
module.exports = { files, release };
if (require.main === module) {
  const sw = fs.readFileSync(file, "utf8"), id = release(sw);
  fs.writeFileSync(file, sw.replace(/RELEASE = "[^"]*"/, `RELEASE = "${id}"`));
  console.log("Offline set", id);
}
