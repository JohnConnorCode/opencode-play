"""Temporary recordings of the words of the reading lesson, in the voice of the app's (synthetic) narrator.

They are STAND-INS. Letter sounds are never made here: until a person records them the lesson plays plain tones.
A parent records the real ones; scripts/use-recordings.py
puts them in audio/path/ and takes their names out of STAND_IN or LATER in learn-path.js.
The words of LATER come from the Mac's own voice: they are only heard when a grown-up looks ahead (lesson.html?step=2).
  uv run --no-project --with numpy python scripts/build-stand-in-sounds.py      (needs ffmpeg)
"""
import json, re, subprocess, tempfile
from pathlib import Path
import numpy as np

ROOT, RATE = Path(__file__).resolve().parent.parent, 24000
OUT = ROOT / 'audio' / 'path'
CLIPS = json.loads(re.search(r'LearnVoice = (\{.*\});?\s*$', (ROOT / 'data/learn-voice-manifest.js').read_text(), re.S)[1])['clips']


def word(w):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', ROOT / f'audio/learn/voice/{CLIPS[w]}.mp3', '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def cut(w, a, b):
    return word(w)[int(a * RATE):int(b * RATE)]


def join(a, b, ms=14):
    n = min(int(ms / 1000 * RATE), len(a), len(b))
    t = np.linspace(0, np.pi / 2, n)
    return np.concatenate([a[:-n], a[-n:] * np.cos(t) + b[:n] * np.sin(t), b[n:]])


def level(x, db):
    return x * 10 ** (db / 20) / np.sqrt((x ** 2).mean() + 1e-12)


# Held for a second: the same steady piece again and again, each time joined where the wave repeats itself.
def hold(x, seconds, noise=False):
    out, ms = x.copy(), 30 if noise else 24
    n = int(ms / 1000 * RATE)
    while len(out) < seconds * RATE:
        off = 0
        if not noise:
            tail, best = out[-n:], -9
            for o in range(0, max(1, len(x) - 2 * n), 2):
                c = float(np.dot(tail, x[o:o + n]) / (np.linalg.norm(tail) * np.linalg.norm(x[o:o + n]) + 1e-9))
                if c > best:
                    best, off = c, o
                if o > RATE / 90:
                    break
        out = join(out, x[off:], ms)
    return out[:int(seconds * RATE)]


tap = word('tap')
SOUNDS = {
    'sit': word('sit'),
    'tap': tap,
    'nap': join(level(hold(cut('nest', .025, .085), .13), -18), tap[int(.085 * RATE):], 20),
    'tin': join(word('ten')[:int(.088 * RATE)], word('fin')[int(.055 * RATE):], 14),
    'tip': join(join(word('ten')[:int(.088 * RATE)], word('ship')[int(.238 * RATE):int(.405 * RATE)], 14), tap[int(.27 * RATE):], 16),
    'pit': join(word('pig')[int(.02 * RATE):int(.072 * RATE)], word('sit')[int(.185 * RATE):], 12),
    'pan': word('pan'),
    'ant': word('ant'),
    'pin': join(word('pig')[int(.02 * RATE):int(.072 * RATE)], word('fin')[int(.055 * RATE):], 12),
    'sip': join(word('sit')[:int(.265 * RATE)], tap[int(.235 * RATE):], 16),
}
SOUNDS['pip'] = join(join(word('pig')[int(.02 * RATE):int(.072 * RATE)], word('ship')[int(.238 * RATE):int(.405 * RATE)], 14), tap[int(.27 * RATE):], 16)


# The lines of the first book and of the missions: its words one after another, without the silence around each.
def bare(x):
    loud = np.flatnonzero(np.abs(x) > .02 * np.abs(x).max())
    return level(x[loud[0]:loud[-1] + 1], -20)


for line in [l for part in re.findall(r'const (?:BOOK|TODO) = \[(.*?)\];', (ROOT / 'data/reading-words.js').read_text()) for l in part.split('", "')]:
    said = np.zeros(0, np.float32)
    for w in line.strip('".').lower().split():
        said = np.concatenate([said, bare(SOUNDS[w] if w in SOUNDS else word(w)), np.zeros(int(.07 * RATE), np.float32)])
    SOUNDS[re.sub(r'[^a-z]+', '-', line.strip('"').lower()).strip('-')] = said
del SOUNDS['pip']
OUT.mkdir(parents=True, exist_ok=True)
later = re.search(r'const LATER = \[(.*?)\];', (ROOT / 'learn-path.js').read_text(), re.S)[1].replace('"', '').split(',')
for w in [w.strip() for w in later if len(w.strip()) > 2]:  # Never a letter: its sound only comes from a person.
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['say', '-v', 'Samantha', '-r', '120', '-o', f'{tmp}/w.aiff', w.strip('.') + '.'], check=True)
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{tmp}/w.aiff', '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    SOUNDS[re.sub(r'[^a-z]+', '-', w.lower()).strip('-')] = bare(np.frombuffer(raw, np.float32).copy())
missing = {re.sub(r'[^a-z]+', '-', n.lower()).strip('-') for part in re.findall(r'const (?:STAND_IN|LATER) = \[(.*?)\];', (ROOT / 'learn-path.js').read_text(), re.S) for n in re.findall(r'"(.*?)"', part)}
for name, x in SOUNDS.items():
    if name not in missing:
        continue  # A person recorded it.
    x = np.clip(x, -.98, .98).astype(np.float32)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '96k', OUT / f'{name}.mp3'], input=x.tobytes(), check=True)
    print(name, f'{len(x) / RATE:.2f}s')
