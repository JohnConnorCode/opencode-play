"""Builds next/sounds/*.mp3: every noise of the app, from real recordings laid over each other, in one room and at one loudness.

    uv run --no-project --with numpy python scripts/build-sounds.py RAW [name …]

RAW is a folder with the unpacked recordings (none of them is in the project):
  sfx metal v2 fall scifi rpg creature baby penguin farm steam   opengameart.org, all CC0 except farm (CC-BY-SA 3.0): see next/sounds/credits.json
  commons   four recordings of commons.wikimedia.org, by their file names
  robotic   "Robotic Transformations" by Mekaal, opengameart.org       esc   clips of github.com/karolpiczak/ESC-50, by their file names
Loops hold their round plus 0.4 seconds of the next one; sound.js jumps back inside it, so nobody hears a seam.
"""
import glob, json, os, subprocess, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, RAW, OUT = 44100, sys.argv[1], os.path.join(ROOT, "next", "sounds")
rng = np.random.default_rng(3)
T = lambda s: np.arange(int(s * SR)) / SR
kept = {}


def raw(name):
    """A recording by "pack/file", without the silence before and after it."""
    if name not in kept:
        pack, file = name.split("/", 1)
        if pack == "fx": found = [os.path.join(ROOT, "audio/learn/fx", file + ".mp3")]
        else: found = sorted(f for f in glob.glob(f"{RAW}/{pack}/**/*", recursive=True) if os.path.isfile(f) and os.path.splitext(os.path.basename(f))[0].endswith(file))
        assert found, name
        x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", found[0], "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, dtype=np.float32).astype(float)
        x = x / np.abs(x).max(); loud = np.where(np.abs(x) > 0.012)[0]
        kept[name] = x if pack in ("esc", "fx") else x[max(0, loud[0] - 40): loud[-1] + 1]
    return kept[name]


def band(x, low=0, high=0, soft=0.35):
    """Only what lies between two pitches, with soft shoulders."""
    F, f = np.fft.rfft(x, len(x) + 2048), np.fft.rfftfreq(len(x) + 2048, 1 / SR) + 1e-3
    g = np.ones(len(f))
    if low: g /= 1 + (low / f) ** (2 / soft)
    if high: g /= 1 + (f / high) ** (2 / soft)
    return np.fft.irfft(F * g, len(x) + 2048)[: len(x)]


def ends(x, a=0.002, b=0.02):
    x = x.copy(); n, m = min(len(x), max(1, int(a * SR))), min(len(x), max(1, int(b * SR)))
    x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 2
    return x


def r(name, db=0, at=0, rate=1, low=0, high=0, start=0, long=0, a=0.001, b=0.03, back=False):
    """A piece of a recording: how loud, when, how fast, between which pitches."""
    x = raw(name)[int(start * SR):]
    if long: x = x[: int(long * SR)]
    if back: x = x[::-1]
    if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    x = ends(x, a, b); x = x / (np.abs(x).max() + 1e-9)
    if low or high: x = band(x, low, high)
    return x * 10 ** (db / 20), at


def tone(f, long, db=0, at=0, a=0.004, fall=5, parts=((1, 1),), to=None, wob=0, wide=0):
    """A sung or blown tone: f may slide to `to`; parts are (times f, loudness)."""
    t = T(long); k = t / long; hz = f * (to / f) ** k if to else np.full(len(t), float(f))
    if wob: hz = hz * (1 + wide * np.sin(2 * np.pi * wob * t))
    p = 2 * np.pi * np.cumsum(hz) / SR
    x = sum(v * np.sin(m * p) for m, v in parts if f * m < 15000)
    return ends(x * np.exp(-fall * k), a, 0.02) * 10 ** (db / 20), at


def bell(f, long=0.9, db=0, at=0, hard=0.5):
    """A small struck bar of metal: the higher its parts, the sooner they are gone."""
    t = T(long); x = sum(v * np.exp(-t / (long * s)) * np.sin(2 * np.pi * f * m * t + i) for i, (m, v, s) in enumerate([(1, 1, .24), (1.003, .35, .2), (2.756, .42 * hard, .1), (5.404, .3 * hard, .045), (8.93, .16 * hard, .02)]) if f * m < 16000)
    return ends(x, 0.0008, 0.04) * 10 ** (db / 20), at


def low(f, to, long, db=0, at=0):
    """The body of a blow: a deep tone that falls."""
    t = T(long); hz = to + (f - to) * np.exp(-t * 26); x = np.sin(2 * np.pi * np.cumsum(hz) / SR) * np.exp(-t * 5.2 / long)
    return ends(x, 0.001, 0.03) * 10 ** (db / 20), at


def drop(f, long=0.12, db=0, at=0, up=2.1):
    """One bubble: a ringing hollow in water; its tone climbs as it closes."""
    t = T(long); return ends(np.sin(2 * np.pi * np.cumsum(f * up ** (t / long)) / SR) * np.exp(-t * 5 / long), 0.003, 0.02) * 10 ** (db / 20), at


def air(long, db=0, at=0, low=300, high=3000, shape=(0.3, 1.5), to=None, beat=0, deep=0):
    """Moving air. shape: when it is loudest (0 to 1), and how sharply; to: (low, high) at its end; beat: how often it flutters."""
    t = T(long); k = t / long; n = rng.standard_normal(len(t)); x = band(n, low, high)
    if to: x = x * (1 - k) + band(n, *to) * k
    top, sharp = shape; e = np.where(k < top, k / max(top, 1e-3), (1 - k) / (1 - top)) ** sharp
    if beat: e = e * (1 - deep * (0.5 + 0.5 * np.cos(2 * np.pi * beat * t)))
    x = x * e; return ends(x / np.abs(x).max(), 0.002, 0.02) * 10 ** (db / 20), at


def reed(notes, long, db=0, at=0, bright=1700, a=0.03, wob=0):
    """A horn: some reeds together, full of overtones, through a mouth."""
    t = T(long); x = np.zeros(len(t))
    for i, f in enumerate(notes):
        p = f * t + (0.0012 * f * np.sin(2 * np.pi * wob * t + i) if wob else 0); x += 2 * ((p + i * 0.37) % 1) - 1
    x = band(np.tanh(x * 0.9), 180, bright, 0.5); e = np.minimum(1, t / a) * np.minimum(1, (long - t) / 0.07)
    return x * e / np.abs(x).max() * 10 ** (db / 20), at


def string(f, long, db=0, at=0, damp=0.996):
    """A plucked string (Karplus and Strong)."""
    n, m = int(long * SR), int(SR / f); x = np.zeros(n + m); x[:m] = rng.uniform(-1, 1, m)
    for i in range(m, n, m): x[i:i + m] = damp * 0.5 * (x[i - m:i] + np.concatenate([x[i - m:i][1:], [x[i - 1]]]))
    return x[:n] * 10 ** (db / 20), at


def chord(notes, long):
    """An electric guitar: the strings together through an amplifier that is a little too loud."""
    x = sum(string(f, long, 0, 0, 0.998)[0] for f in notes); return band(np.tanh(x * 1.6), 90, 3600) * np.linspace(1, 0, len(x)) ** 0.7, 0


def mix(layers, long=0):
    n = max(int(at * SR) + len(x) for x, at in layers); y = np.zeros(max(n, int(long * SR)))
    for x, at in layers: y[int(at * SR): int(at * SR) + len(x)] += x
    return y


def room(x, db=-20, long=0.22, high=4200):
    """The same small hall round everything."""
    n = rng.standard_normal(int(long * SR)) * np.exp(-T(long) * 7 / long); n[: int(0.006 * SR)] = 0; w = band(n, 220, high); m = len(x) + len(w); y = np.pad(x, (0, len(w)))
    v = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(w, m), m); v *= np.abs(x).max() / (np.abs(v).max() + 1e-9) * 10 ** (db / 20) * 2
    return y + v


def loudness(x, w=0.08):
    """How loud its loudest moment is to an ear (dB, A-weighted)."""
    n = len(x); f = np.fft.rfftfreq(n, 1 / SR) + 1e-6; g = 1.2589 * (12194 ** 2 * f ** 4) / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2))
    y = np.fft.irfft(np.fft.rfft(x) * g, n) ** 2; k = int(w * SR); c = np.concatenate([[0], np.cumsum(np.pad(y, (0, k)))]); return 10 * np.log10((c[k:] - c[:-k]).max() / k + 1e-12)


def hissing(x):
    """How much of it lies above 5 kHz, against the rest (dB). Small ears hear up there far better than ours."""
    p, f = np.abs(np.fft.rfft(x)) ** 2, np.fft.rfftfreq(len(x), 1 / SR); return 10 * np.log10(p[f > 5000].sum() / p[(f > 150) & (f < 5000)].sum() + 1e-9)


def save(name, x, db):
    x = x - x.mean(); high = 9000
    while hissing(x) > -3 and high > 3500: x = band(x, 0, high, 0.6); high *= 0.85
    x = ends(x, 0.0008, 0.004) if name not in LOOPS else x; x = x * 10 ** ((db - loudness(x)) / 20); top = 0.84
    if np.abs(x).max() > top: x = np.tanh(x / top) * top  # Only the very tip of a hard blow is rounded.
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-q:a", "5", os.path.join(OUT, name + ".mp3")], input=x.astype(np.float32).tobytes(), check=True)
    return len(x) / SR, np.abs(x).max(), loudness(x)


def ring(x, long):
    """A round of `long` seconds without a seam, and 0.4 seconds more of the next."""
    n, f = int(long * SR), int(0.5 * SR); x = np.resize(x, max(len(x), n + f)); y = x[f: n + f].copy(); k = np.linspace(0, np.pi / 2, f); y[-f:] = y[-f:] * np.cos(k) + x[:f] * np.sin(k); return np.concatenate([y, y[: int(0.4 * SR)]])


BIG, MID, SOFT, TINY = -15, -18, -22, -26
A = {}  # name: (loudness, layers, room)


def add(name, db, *layers, hall=-22):
    flat = []
    for one in layers: flat += one if isinstance(one, list) else [one]
    A[name] = (db, flat, hall)


bells = lambda notes, step, long=0.9, db=0, at=0, hard=0.5: [bell(f, long, db, at + i * step, hard) for i, f in enumerate(notes)]
G5, A5, B5, C6, D6, E6, G6, C5, E5 = 784, 880, 988, 1047, 1175, 1319, 1568, 523, 659

# ---------- the robot: steel, motors, air ----------
add("click", SOFT, r("v2/switch_02"), r("metal/metal_hit_04", -9, 0.012, low=900), hall=-26)
add("lock", MID, r("metal/metal_close_01", rate=0.86), r("sfx/metal_03", -3, 0.02), low(120, 60, 0.2, -4, 0.01), r("sfx/switch_02", -6, 0.09))
add("stomp", BIG, r("sfx/slam_03", rate=0.8), low(96, 38, 0.36, 2), r("v2/metal_hit_01", -9, 0.004, rate=0.8), r("fall/rock_falling_02", -20, 0.12, low=700), hall=-17)
add("clunk", MID, r("sfx/metal_10", rate=0.9), r("metal/metal_slam_01", -6), low(110, 55, 0.2, -5), hall=-18)
add("pop", MID, r("sfx/plop_02"), drop(330, 0.09, -2, 0.004, 3), hall=-24)
add("grab", SOFT, r("metal/metal_sheet_05", rate=1.1, high=5000), r("sfx/metal_02", -10, 0.01), hall=-24)
add("creak", SOFT, r("esc/door_wood_creaks_1-51805-D-33", start=2.55, long=0.85, a=0.08, b=0.12, low=250, high=5200), hall=-20)
add("ratchet", SOFT, r("v2/switch_01", rate=1.15), r("metal/metal_hit_01", -10, 0.006, low=1500), hall=-28)
add("power", MID, r("sfx/switch_02", -6), r("scifi/misc_03", -2, 0.03, long=1.0, b=0.2, low=90), tone(110, 0.95, -9, 0.05, 0.2, 0.6, ((1, 1), (2, .5), (3, .3), (4, .2)), to=440), bell(C6, 0.6, -10, 0.92), bell(G6, 0.7, -10, 1.02))
add("horn", BIG, reed((185, 233, 277), 0.72, bright=1500), r("esc/car_horn_1-17124-A-43", -9, 0.01, rate=0.8, long=0.66, a=0.03, b=0.08), hall=-15)
add("toot", MID, reed((392, 494), 0.13, bright=2600, a=0.012), reed((392, 494), 0.26, at=0.19, bright=2600, a=0.012), hall=-16)
add("hiss", SOFT, r("v2/air_02", rate=1.1, low=1100, high=8500, long=0.7, a=0.01, b=0.4), hall=-24)
add("lever", MID, r("v2/door_05", rate=0.9), r("sfx/metal_04", -8, 0.075, high=4200), r("metal/metal_slam_01", -6, 0.07), low(130, 70, 0.14, -7, 0.075))
add("thud", MID, r("v2/wood_hit_01"), low(105, 46, 0.26, 0), r("v2/stones_01", -20, 0.05))
add("knock", SOFT, r("metal/wood_hit_07", high=2600), low(210, 150, 0.08, -10), hall=-20)
add("ding", MID, bell(G5, 1.1), r("sfx/bell_02", -20, low=3000))
add("star", MID, bells((G5, B5, D6), 0.085, 0.8, -3), bell(G6, 1.4, 0, 0.27), bell(G5, 1.2, -8, 0.27), r("rpg/item_gem_04", -17, 0.3), hall=-15)
add("beep", MID, tone(660, 0.1, fall=0.8, parts=((1, 1), (3, .28), (5, .1)), a=0.006), tone(990, 0.15, 0, 0.13, fall=1.4, parts=((1, 1), (3, .28), (5, .1)), a=0.006), hall=-19)
add("crane", SOFT, tone(520, 0.9, -4, 0, 0.08, 0.8, ((1, 1), (2, .5), (3, .25), (7, .12)), to=190, wob=31, wide=0.012), r("esc/door_wood_creaks_1-51805-B-33", -9, 0.35, start=3.2, long=0.6, a=0.1, b=0.1))
add("spin-up", SOFT, air(0.8, 0, 0, 300, 1400, (0.75, 1.6), (900, 5200)), tone(180, 0.75, -9, 0, 0.1, 0, ((1, 1), (2, .4)), to=760))
add("pulse", SOFT, tone(196, 0.26, a=0.05, fall=2.5, parts=((1, 1), (2, .35), (3, .1))), hall=-18)
add("clank", MID, r("sfx/metal_05", high=6000), r("metal/metal_hit_03", -4), hall=-18)
add("clink", SOFT, r("metal/metal_hit_02", -2, high=7000), r("sfx/metal_04", -7, rate=1.35), hall=-22)
add("pling", SOFT, r("metal/metal_hit_02", rate=0.8, high=7500), bell(1760, 0.4, -12), hall=-22)
add("rattle", MID, r("rpg/item_coins_02", rate=0.72, high=6500), r("metal/metal_falling_01", -7, long=0.6, b=0.3, rate=0.95, high=6500), hall=-20)
add("screw", MID, r("sfx/tools_05", rate=1.05, high=7000), r("metal/metal_hit_05", -8, 0.4), hall=-22)
add("unscrew", MID, r("sfx/tools_05", rate=0.92, back=True, high=7000), hall=-22)
add("skid", MID, tone(1250, 0.42, -6, 0, 0.02, 1.5, ((1, 1), (1.31, .7), (2, .3)), to=980, wob=57, wide=0.02), air(0.45, 0, 0, 700, 2600, (0.15, 1)), hall=-20)
add("steps", MID, [z for i in range(4) for z in (r("v2/footstep_wood_02", -2 * (i % 2), i * 0.15), r("metal/metal_hit_05", -13, i * 0.15 + 0.01), low(120, 60, 0.12, -4, i * 0.15))])
add("step", SOFT, r("v2/footstep_02", high=3800), low(95, 50, 0.13, -5), hall=-26)
add("slot", MID, r("metal/metal_close_01", rate=1.12), r("v2/switch_02", -3, 0.05), hall=-21)
add("kick", BIG, r("sfx/hit_03"), low(150, 55, 0.2, -1))
add("boom", BIG, low(92, 30, 0.75, 3), r("scifi/explosion_01", -5, rate=0.85, high=1800), r("fall/rock_falling_03", -15, 0.1), hall=-14)
add("rumble", MID, air(1.3, 0, 0, 45, 210, (0.35, 0.8), beat=11, deep=0.55), r("fall/rock_falling_01", -10, 0.1, rate=0.6, high=1600), low(80, 44, 0.3, -5, 1.0))
add("guitar", MID, chord((82.4, 123.5, 164.8, 207.7, 246.9), 1.1), hall=-18)

# ---------- wood ----------
add("wood", MID, r("metal/wood_hit_08", rate=0.92), r("metal/wood_hammer_01", -4), hall=-20)
add("crate", MID, r("sfx/wooded_box_open", rate=0.9), r("esc/door_wood_creaks_1-51805-H-33", -9, 0.02, long=0.4, b=0.1, high=4000), r("metal/wood_misc_06", -3, 0.22), hall=-19)
add("fit", MID, r("metal/wood_close_02"), r("v2/switch_02", -4, 0.035), hall=-22)
add("lift", TINY, r("metal/wood_hit_05", rate=1.2), hall=-26)
add("tap", SOFT, r("metal/wood_hit_09", high=4500), hall=-24)
add("open", MID, r("metal/wood_falling_01", rate=0.95), r("metal/wood_slam_02", -3, 0.12), hall=-18)
add("gate", MID, r("esc/door_wood_creaks_1-51805-D-33", -2, start=2.4, long=0.7, rate=1.15, a=0.08, b=0.1, low=250, high=4800), r("metal/wood_misc_09", -4, 0.42), hall=-19)
add("roll", MID, r("metal/wood_falling_05", rate=0.72), low(130, 85, 0.1, -8, 0.02), low(130, 85, 0.1, -9, 0.3), low(130, 80, 0.12, -8, 0.6))
add("wood-up", SOFT, r("metal/wood_misc_05", rate=1.05), r("metal/wood_hit_06", -5, 0.05), hall=-22)
add("wood-down", MID, r("metal/wood_slam_01", rate=0.9), r("metal/wood_hammer_02", -2), low(140, 78, 0.14, -4), hall=-19)
add("wood-back", SOFT, r("metal/wood_hit_03", high=4200), r("metal/wood_hit_05", -4, 0.06), hall=-22)
add("wood-tap", SOFT, r("metal/wood_hit_05"), low(330, 300, 0.05, -10), hall=-23)
add("spin", MID, [r("metal/wood_hit_09", -i * 0.55, t) for i, t in enumerate(np.cumsum([0.0] + [0.05 * 1.13 ** j for j in range(13)]))], air(0.9, -14, 0, 400, 2200, (0.1, 1)), hall=-22)
add("bump", MID, low(180, 92, 0.24), r("sfx/plop_01", -6), r("metal/wood_hit_07", -11), hall=-23)
add("thump", MID, r("sfx/door_close_04"), low(120, 62, 0.2, -1), hall=-20)
add("snap", MID, r("metal/wood_cracking_03"), r("sfx/switch_01", -3, 0.004), low(240, 150, 0.06, -8), hall=-22)
add("crack", MID, r("metal/wood_cracking_01"), r("fall/wood_breaking_04", -4, 0.03), hall=-22)
add("tack", SOFT, r("metal/wood_hit_05"), r("sfx/metal_02", -9, 0.004), hall=-24)
add("tiptap", SOFT, [r("sfx/switch_01", -3 * (i % 2), 0.62 + i * 0.15, rate=1.3 + 0.15 * (i % 2)) for i in range(8)], hall=-26)
add("scurry", SOFT, [r("sfx/switch_01", -4 * (i % 3 == 1), t, rate=1.5 + 0.2 * (i % 3)) for i, t in enumerate((0, .045, .085, .14, .175, .22, .27, .30, .35, .385))], hall=-28)

# ---------- things on their own ----------
add("snip", MID, [z for t in (0.36, 0.72, 1.1, 1.46) for z in (r("rpg/blade_03", 0, t, high=8000), r("v2/metal_06", -5, t + 0.07))], hall=-24)
add("drum", BIG, [z for i in range(6) for z in (low((196, 147)[i % 2], (118, 88)[i % 2], 0.3, 0, 0.215 + i * 0.293), r("metal/wood_hit_07", -7, 0.215 + i * 0.293), air(0.1, -19, 0.215 + i * 0.293, 900, 5000, (0.02, 2)))], hall=-17)
add("fan", SOFT, air(2.3, 0, 0, 160, 1500, (0.4, 0.8), beat=17, deep=0.55), tone(96, 2.2, -13, 0, 0.5, 0.3, ((1, 1), (2, .6), (3, .3)), to=101), hall=-26)
add("whirr", SOFT, air(2.7, -2, 0, 300, 1900, (0.35, 0.8), beat=13, deep=0.6), tone(330, 2.7, -8, 0, 0.5, 0.6, ((1, 1), (2, .25), (3, .2)), to=290, wob=6, wide=0.006), hall=-24)
add("flap", MID, [air(0.24, -abs(i - 4) * 1.4, 0.16 + i * 0.27, 170, 2400, (0.25, 1.3)) for i in range(9)], hall=-24)
add("flutter", TINY, air(0.7, 0, 0, 900, 5200, (0.4, 0.8), beat=23, deep=0.95), hall=-26)
add("rustle", SOFT, r("sfx/paper_03", high=9000), r("sfx/paper_01", -3, 0.34), hall=-26)
add("paper", SOFT, r("sfx/paper_04", high=9000), r("rpg/book_01", -3, 0.5), hall=-26)
add("scribble", SOFT, [r("sfx/paper_02", -2 * (i % 2), 0.3 + i * 0.17, start=0.05 + 0.03 * (i % 4), long=0.15, a=0.03, b=0.05, low=1500, high=8000, rate=1.1 + 0.12 * (i % 2)) for i in range(10)], hall=-28)
add("zip", MID, [air(0.012, -3 + 3 * i / 60, 0.3 + 0.75 * (i / 60) ** 0.8, 1500 + 40 * i, 8000, (0.1, 1.5)) for i in range(60)], tone(240, 0.7, -14, 0.32, 0.05, 0, ((1, 1), (2, .5), (3, .4)), to=640), hall=-26)
add("sizzle", SOFT, air(1.5, -5, 0.25, 3200, 11000, (0.25, 0.7)), [air(0.012, -3 - 9 * rng.random(), 0.3 + 1.25 * rng.random(), 2500, 9000, (0.05, 2)) for _ in range(55)], hall=-28)
add("swish", SOFT, air(0.3, 0, 0, 700, 3600, (0.55, 1.6), (1800, 8500)), hall=-24)
add("whoosh", SOFT, air(0.62, 0, 0, 180, 1100, (0.5, 1.7), (260, 2600)), hall=-22)
add("slide", SOFT, air(1.0, 0, 0, 260, 2400, (0.25, 1.1), (200, 1300)), hall=-22)
add("puff", SOFT, air(0.2, 0, 0, 220, 2300, (0.04, 2)), low(150, 90, 0.08, -8), hall=-26)
add("steam", SOFT, r("v2/air_01", long=1.15, a=0.06, b=0.6, low=700, high=9000), hall=-22)
add("chuff", MID, air(0.21, 0, 0, 130, 1500, (0.12, 1.4)), low(95, 60, 0.12, -7), hall=-19)
add("whistle", MID, r("steam/steamwhistle_0", start=0.1, long=0.3, a=0.03, b=0.05, high=6000), r("steam/steamwhistle_0", 1, 0.36, start=0.4, long=0.75, rate=0.84, a=0.03, b=0.3, high=6000), hall=-14)
add("brake", SOFT, r("esc/door_wood_creaks_1-51805-B-33", 0, rate=1.9, start=3.0, long=1.1, a=0.08, b=0.35, low=700, high=6500), air(0.5, -12, 0, 1500, 6000, (0.2, 1)), hall=-20)
add("chain", MID, r("rpg/chain_03", high=8000), r("rpg/chain_01", -4, 0.22, rate=0.85, high=8000), hall=-22)
add("sparks", SOFT, r("scifi/misc_11", high=9000), [air(0.01, -4 - 8 * rng.random(), 0.05 + 0.45 * rng.random(), 3000, 11000, (0.05, 2)) for _ in range(20)], hall=-24)
add("lamps", SOFT, r("sfx/switch_02"), r("sfx/switch_02", -2, 0.22, rate=0.92), tone(120, 1.1, -13, 0.23, 0.05, 2.5, ((1, 1), (2, .9), (3, .5), (4, .4), (6, .2))), hall=-19)
add("grow", MID, air(0.7, -3, 0, 60, 260, (0.6, 1), beat=14, deep=0.4), r("fall/rock_falling_03", -14, 0.1, high=2600), drop(260, 0.1, -4, 0.62, 3), bells((C6, E6, G6), 0.08, 0.9, -5, 0.68), hall=-17)
add("brr", MID, [r("sfx/switch_01", -2 * (i % 2), i * 0.043 + 0.006 * rng.random(), rate=1.05 + 0.1 * (i % 2)) for i in range(17)], tone(150, 0.75, -9, 0, 0.05, 0.6, ((1, 1), (2, .7), (3, .5), (4, .25)), wob=23, wide=0.12), hall=-26)
add("slip", MID, tone(1500, 0.38, 0, 0, 0.02, 0.8, ((1, 1), (2, .12), (3, .08)), to=430), air(0.4, -14, 0, 1200, 5000, (0.3, 1)), hall=-19)
add("shovel", MID, r("v2/stones_02"), r("rpg/stones_02", -4, 0.05, rate=0.9), r("metal/metal_sheet_05", -11), low(110, 60, 0.12, -7), hall=-24)
A["dig"] = A["shovel"]

# ---------- water ----------
add("plop", MID, drop(300, 0.14, up=3), r("sfx/splash_01", -13, 0.03, rate=1.3), hall=-24)
add("bloop", MID, drop(190, 0.17, 0, 0.35, 2.4), drop(270, 0.15, -2, 0.62, 2.4), drop(230, 0.16, -1, 1.2, 2.4), hall=-23)
add("bubble", SOFT, [drop(260 + 420 * rng.random(), 0.06 + 0.05 * rng.random(), -6 * rng.random(), 0.45 + 1.5 * rng.random()) for _ in range(26)], hall=-24)
add("bubbles", SOFT, [drop(380 + 900 * (i / 30) * rng.random() + 200 * rng.random(), 0.05 + 0.05 * rng.random(), -7 * rng.random(), 0.2 + 1.7 * (i / 30)) for i in range(30)], hall=-24)
add("splosh", MID, r("sfx/splash_01", rate=0.78), r("sfx/splash_02", -4, 0.2, rate=0.9), [drop(260 + 300 * rng.random(), 0.08, -9, 0.1 + 0.4 * rng.random()) for _ in range(6)], hall=-23)
add("splash", MID, r("fx/splash", -2), r("sfx/splash_02", 0, 0.01, rate=0.85), [drop(340 + 400 * rng.random(), 0.07, -10, 0.15 + 0.4 * rng.random()) for _ in range(6)], hall=-22)
add("pour", SOFT, r("esc/pouring_water_1-118559-A-17", 0, 0.2, start=1.75, long=1.8, a=0.15, b=0.5, high=8000), hall=-26)
add("slurp", MID, r("esc/drinking_sipping_1-37226-A-29", 0, 0.75, start=1.5, long=0.85, a=0.08, b=0.12, low=250, high=7000), hall=-28)

# ---------- ice, sand, glass, bells ----------
add("clack", MID, r("sfx/hit_01"), r("v2/glass_04", -5, rate=0.55), r("metal/wood_hit_02", -6), low(170, 120, 0.08, -8), hall=-19)
add("shatter", MID, r("fall/glass_breaking_06", high=9500), hall=-19)
add("icicle", SOFT, bell(2093, 0.9, 0, 0, 0.8), r("v2/glass_01", -14), hall=-16)
add("shell", SOFT, bell(1568, 0.6, 0, 0, 0.7), r("v2/glass_04", -13), hall=-19)
add("crumble", SOFT, r("fall/rock_falling_03", rate=1.25, low=500), r("rpg/stones_02", -4, 0.12, rate=1.3, low=600), hall=-28)
add("lamp", SOFT, bell(E6, 0.7), r("v2/switch_01", -12), hall=-20)
add("tick", TINY, bell(A5, 0.28, 0, 0, 0.3), hall=-24)
add("ting", SOFT, bell(1760, 1.4, 0, 0.12, 0.7), bell(1760, 0.8, -9, 1.0, 0.7), hall=-18)
add("chime", MID, bells((C5, E5, G5), 0.17, 1.4, 0, 0, 0.35), hall=-14)
add("shine", SOFT, bells((C6, E6, G6, 2093, 2349, G6 * 2), 0.075, 0.8, -3, 0, 0.35), hall=-13)
add("sparkle", SOFT, bells((G6, 2093, 2637), 0.05, 0.6, -3, 0, 0.35), hall=-15)
add("tada", MID, reed((262, 330, 392), 0.13, -4, 0.3, 2200, 0.012), reed((262, 330, 392, 523), 0.62, -2, 0.5, 2400, 0.02, 5), bells((C6, E6, G6), 0.03, 1.1, -7, 0.5), hall=-14)
add("boing", MID, r("sfx/spring_01"), hall=-22)

# ---------- voices ----------
add("snore", MID, r("esc/snoring_1-53444-A-28", start=3.05, long=1.75, a=0.15, b=0.2, high=5000), hall=-28)
add("peep", MID, r("baby/Peeps", long=0.44, b=0.02, low=1200), hall=-22)
add("quack", MID, r("farm/Mudchute_duck_2", 0, 0.24, long=0.27, b=0.05, high=7000), r("farm/Mudchute_duck_2", -1, 0.9, start=0.29, long=0.3, b=0.05, high=7000), hall=-24)
add("yip", MID, r("creature/barking_01", 0, 0.62, rate=1.3), r("creature/barking_01", -1, 0.95, rate=1.42), hall=-22)
add("seal", MID, r("fx/dog", rate=0.74, long=0.3, low=220, high=3200), r("fx/dog", -1, 0.42, rate=0.7, long=0.3, low=220, high=3200), hall=-18)
add("squeak", MID, tone(760, 0.12, 0, 0.34, 0.015, 0.5, ((1, 1), (2, .5), (3, .3)), to=1500), tone(1500, 0.14, -2, 0.46, 0.005, 1, ((1, 1), (2, .5), (3, .3)), to=700), tone(840, 0.1, -1, 1.1, 0.015, 0.5, ((1, 1), (2, .5), (3, .3)), to=1600), tone(1600, 0.13, -3, 1.2, 0.005, 1, ((1, 1), (2, .5), (3, .3)), to=760), hall=-24)
add("dog", MID, r("fx/dog", 0, 0.22), r("fx/dog", -1, 0.87, rate=1.04), hall=-22)
for name in ("cat", "cow", "hen", "pig", "sheep", "rooster", "bell", "clap", "bus", "plane", "train", "truck", "door"): add(name, MID, r("fx/" + name, a=0.005, b=0.08), hall=-26)
add("frog", MID, r("fx/frog", a=0.005, b=0.08, low=200), hall=-26)

add("roar", MID, r("creature/roar_02", rate=0.84, high=4200, b=0.12), r("rpg/creature_roar_02", -2, 0.06, rate=0.8, high=2600, b=0.15), tone(66, 0.95, -8, 0.05, 0.08, 1.6, ((1, 1), (2, .7), (3, .45), (4, .3)), to=50, wob=17, wide=0.05), hall=-14)
add("dino", MID, r("fx/cow", rate=0.52, start=0.12, long=0.8, a=0.06, b=0.3, high=1100), hall=-12)
add("maa", MID, r("commons/Herd_of_goats_bleating", start=4.36, long=0.68, a=0.02, b=0.12, low=350, high=7500), hall=-24)
add("trumpet", MID, r("commons/Elephant_voice_-_trumpeting", a=0.01, b=0.12, low=210), hall=-20)
add("gull", SOFT, r("commons/Gulls_above_the_street_at_dawn", start=36.72, long=1.06, a=0.04, b=0.18, low=1050, high=7000), hall=-24)
# A zebra: two calls of a donkey, a little higher. Three small children giggle: one laugh, three voices.
add("bray", MID, r("commons/BremerLoch-Esel", start=2.55, long=0.87, rate=1.2, a=0.02, b=0.1, low=260, high=8000), hall=-22)
add("giggle", SOFT, [r("fx/baby", db, at, rate=rate, start=0.09, long=0.66, a=0.02, b=0.1, low=420, high=7500) for db, at, rate in ((0, 0, 1.08), (-3, 0.13, 1.27), (-2, 0.42, 1), (-4, 0.55, 1.2))], hall=-20)
# Children on the big dive: one shout that climbs, then two that hold, out of a playground.
add("wheee", MID, [r("commons/Douzen_kids_on_playground", db, at, rate=rate, start=start, long=long, a=0.03, b=0.22, low=620, high=6500) for db, at, rate, start, long in ((0, 0, 1.06, 1.2, 0.42), (-2, 0.26, 1.24, 30.88, 0.94), (-3, 0.34, 1.12, 35.84, 0.8), (-5, 0.2, 1.4, 30.95, 0.86))], hall=-18)
# An apple: the skin cracks, then the crisp inside. A propeller engine that does not start: two coughs, a last one, a puff.
add("crunch", MID, r("fall/breaking_02", rate=1.7, low=700, long=0.16), r("fall/rock_breaking_02", -5, 0.035, rate=1.9, low=1300, long=0.2), [air(0.012 + 0.02 * rng.random(), -9 - i, 0.06 + i * 0.03 + 0.02 * rng.random(), 1800, 8000, (0.2, 1.2)) for i in range(7)], hall=-30)
add("cough", MID, [x for at, rate, long in ((0, 1.05, 0.24), (0.36, 0.94, 0.24), (0.86, 0.78, 0.36)) for x in (r("esc/engine_1-50661-A-44", 0, at, rate=rate, start=0.4 + at, long=long, a=0.008, b=0.13, low=55, high=2300), low(120 * rate, 55, 0.16, -3, at))], air(0.55, -8, 1.2, 260, 1700, (0.1, 1.7)), hall=-22)

# Gus's presents: his siren (two notes, high and low, like a fire engine far away) and the paint that splashes on him.
add("siren", SOFT, [reed((587, 588.6) if i % 2 == 0 else (440, 441.3), 0.31, -2, i * 0.3, bright=1500, a=0.02) for i in range(8)], hall=-14)
add("spray", MID, r("sfx/splash_01", -2, 0.02, rate=1.15), air(0.75, -3, 0, 900, 6500, (0.12, 1.3), to=(500, 3000)), [drop(420 + 500 * rng.random(), 0.07, -9, 0.15 + 0.5 * rng.random()) for _ in range(9)], hall=-22)

LOOPS = {  # name: (loudness, seconds of a round, the sound itself)
    "servo": (-20, 2, lambda n: mix([(band(np.resize(raw("v2/loop_machine_03"), n), 160, 4200), 0), (tone(131, n / SR, -7, 0, 0.001, 0, ((1, 1), (2, .8), (3, .5), (4, .5), (6, .3), (8, .35)), wob=9, wide=0.004)[0], 0)])),
    "engine": (-20, 3, lambda n: band(np.resize(raw("esc/engine_1-50661-A-44"), n), 45, 1900)),
    "buzz": (-20, 2, lambda n: band(np.resize(raw("esc/insects_1-46938-A-7"), n), 140, 5000)),
    "waves": (-20, 4, lambda n: np.resize(raw("fx/waves"), n)),
    "wind": (-20, 4, lambda n: band(np.resize(raw("fx/wind"), n), 60, 2500)),
    "rain": (-20, 4, lambda n: np.resize(raw("fx/rain"), n)),
    "jet": (-18, 3, lambda n: mix([(band(rng.standard_normal(n), 45, 520) * (1 + 0.25 * np.sin(2 * np.pi * 11 * np.arange(n) / SR)), 0), (band(rng.standard_normal(n), 700, 4200) * 0.16, 0)])),
    "birds": (-20, 4, lambda n: band(np.resize(raw("fx/birds"), n), 1500, 0)),
}

CREDITS = {  # Whom we thank. CC0 asks for nothing; we say it all the same.
    "Metal, wood, water, glass, switches, creatures": ("rubberduck", "opengameart.org/users/rubberduck", "CC0"),
    "Steam whistle": ("bart", "opengameart.org/content/steam-whistle", "CC0"),
    "Chicks": ("Technopeasant", "opengameart.org/content/baby-animals-sounds-pack", "CC0"),
    "Donkey": ("Jürgen Howaldt", "commons.wikimedia.org/wiki/File:BremerLoch-Esel.ogg", "Public domain"),
    "Children on a playground": ("stephan", "commons.wikimedia.org/wiki/File:Douzen_kids_on_playground.ogg", "Public domain"),
    "Goats": ("stephan", "commons.wikimedia.org/wiki/File:Herd_of_goats_bleating.ogg", "Public domain"),
    "Elephant": ("தகவலுழவன்", "commons.wikimedia.org/wiki/File:Elephant_voice_-_trumpeting.ogg", "CC0"),
    "Gulls": ("earthcalling", "commons.wikimedia.org/wiki/File:Gulls_above_the_street_at_dawn.ogg", "Public domain"),
    "Duck": ("Secretlondon", "opengameart.org/content/farm-animals", "CC BY-SA 3.0"),
    "Creaking hinge": ("kyles", "freesound.org/people/kyles/sounds/51805", "CC0"),
    "Car horn": ("cognito perceptu", "freesound.org/people/cognito%20perceptu/sounds/17124", "CC0"),
    "Engine": ("BoilingSand", "freesound.org/people/BoilingSand/sounds/50661", "CC BY"),
    "Flies": ("galeku", "freesound.org/people/galeku/sounds/46938", "CC0"),
    "Pouring": ("antwash", "freesound.org/people/antwash/sounds/118559", "CC0"),
    "Sipping": ("sagetyrtle", "freesound.org/people/sagetyrtle/sounds/37226", "CC0"),
    "Snoring": ("Brotherprovisional", "freesound.org/people/Brotherprovisional/sounds/53444", "CC BY"),
}

want = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, "credits.json"), "w") as f: json.dump({k: {"by": b, "url": "https://" + u, "licence": l} for k, (b, u, l) in CREDITS.items()}, f, indent=1)
for name, (db, layers, hall) in A.items():
    if layers and (not want or name in want):
        s, top, real = save(name, room(mix(layers), hall), db); print(f"{name} {s:.2f}s top {top:.2f} {real:.1f}", end="; ")
for name, (db, long, f) in LOOPS.items():
    if not want or name in want: s, top, real = save(name, ring(f(int((long + 0.5) * SR)), long), db); print(f"{name} loop {s:.2f}s top {top:.2f} {real:.1f}", end="; ")
print()
