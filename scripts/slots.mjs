/* One of a few places on this machine, whoever asks: const leave = await slot("plays", 3); ... leave();
   Nobody begins while this machine is far too busy, while less than 30 % of the memory or 11 GB of the disk is free, or while the Mac's own pause file (Claude's look queue) is fresh. A place whose holder has gone is free again. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const PAUSE = path.join(os.homedir(), ".claude/backlogs/logs/.look-pause"), rest = (ms) => new Promise((f) => setTimeout(f, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
const room = () => { if (os.loadavg()[0] > os.cpus().length * 2.5) return false; const s = fs.statfsSync("."), p = fs.statSync(PAUSE, { throwIfNoEntry: false }); return s.bavail * s.bsize > 11e9 && !(p && Date.now() - p.mtimeMs < 9e5) && (process.platform !== "darwin" || +execFileSync("sysctl", ["-n", "kern.memorystatus_level"], { encoding: "utf8" }) >= 30); };
export async function slot(name, most) {
  const dir = path.join(os.tmpdir(), "aury-" + name); fs.mkdirSync(dir, { recursive: true });
  for (;; await rest(400 + Math.random() * 500)) {
    if (!room()) continue;
    for (let i = 0; i < most; i++) {
      const f = path.join(dir, String(i));
      try { fs.writeFileSync(f, String(process.pid), { flag: "wx" }); const leave = () => fs.rmSync(f, { force: true }); process.once("exit", leave); return leave; } catch { try { if (!alive(parseInt(fs.readFileSync(f, "utf8")) || 0)) fs.rmSync(f, { force: true }); } catch { /* The other one has just left. */ } }
    }
  }
}
