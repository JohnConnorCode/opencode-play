"""Real recordings for the games: animals, weather, machines and quiet world backgrounds.

Source: ESC-50 (https://github.com/karolpiczak/ESC-50), only clips its LICENSE file marks
CC0. Needs numpy, soundfile and ffmpeg. For each sound it fetches several takes, keeps the
cleanest single event, trims, fades, levels to one loudness and writes audio/learn/fx/*.mp3.
"""
import concurrent.futures as cf
import csv
import io
import json
from pathlib import Path
import re
import subprocess
import sys
import urllib.request

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'audio' / 'learn' / 'fx'
RAW = 'https://raw.githubusercontent.com/karolpiczak/ESC-50/master/'
# name: (class in the LICENSE file, longest seconds, loop?)
WANT = {
    'dog': ('Dog', 1.3, 0), 'rooster': ('Rooster', 2.6, 0), 'pig': ('Pig', 1.4, 0), 'cow': ('Cow', 2.4, 0),
    'frog': ('Frog', 1.4, 0), 'cat': ('Cat', 1.5, 0), 'hen': ('Hen', 1.8, 0), 'bee': ('Insects (flying)', 1.8, 0),
    'sheep': ('Sheep', 1.8, 0), 'baby': ('Laughing', 2.0, 0), 'thunder': ('Thunderstorm', 4.0, 0),
    'helicopter': ('Helicopter', 2.4, 0), 'train': ('Train', 2.8, 0), 'bus': ('Car horn', 1.0, 0),
    'truck': ('Engine', 2.0, 0), 'plane': ('Airplane', 3.0, 0), 'fireworks': ('Fireworks', 2.2, 0),
    'clock': ('Clock alarm', 1.6, 0), 'bell': ('Church bells', 3.0, 0), 'splash': ('Water drops', 0.8, 0),
    'door': ('Door knock', 1.2, 0), 'police': ('Siren', 2.4, 0), 'clap': ('Clapping', 2.6, 0),
    'bird': ('Chirping birds', 2.0, 0), 'crow': ('Crow', 1.4, 0), 'saw': ('Hand saw', 1.4, 0),
    'rain': ('Rain', 5, 1), 'waves': ('Sea waves', 5, 1), 'fire': ('Crackling fire', 5, 1),
    'birds': ('Chirping birds', 5, 1), 'crickets': ('Crickets', 5, 1), 'wind': ('Wind', 5, 1),
}


def get(path):
    with urllib.request.urlopen(RAW + path, timeout=40) as r:
        return r.read()


free, credit, group = {}, {}, None
for line in get('LICENSE').decode().splitlines():
    head = re.match(r'\d+ - (.+):', line)
    if head:
        group = head.group(1)
    clip = re.match(r'- \[(.+?)\.ogg\]: clip derived from (.+?) \((http\S+?)\) by (.+?) \[CC0\]\s*$', line.strip())
    if clip:
        free.setdefault(group, []).append(clip.group(1))
        credit[clip.group(1)] = clip.groups()[1:]
files = {row['filename'].rsplit('-', 1)[0]: row['filename'] for row in csv.DictReader(io.StringIO(get('meta/esc50.csv').decode()))}
SR = 44100


def envelope(x):
    n = SR // 50
    x = x[:len(x) // n * n].reshape(-1, n)
    return np.sqrt((x ** 2).mean(1) + 1e-12)


def event(x, longest):
    """The loudest separate sound in a take, and how clearly it stands out."""
    e = envelope(x)
    peak = int(e.argmax())
    floor = np.percentile(e[e > 1e-5], 15) if (e > 1e-5).any() else 1e-6
    gate = max(e[peak] * .06, floor * 1.6)
    a = b = peak
    quiet = 0
    while a > 0 and peak - a < longest * 50 and (e[a - 1] > gate or e[max(0, a - 6):a].max() > gate):
        a -= 1
    while b < len(e) - 1 and b - a < longest * 50 and (e[b + 1] > gate or e[b + 1:b + 7].max() > gate):
        b += 1
    a, b = max(0, a - 1), min(len(e), b + 3)
    clean = 20 * np.log10(e[peak] / max(floor, 1e-5))
    return x[a * SR // 50:b * SR // 50], clean, (b - a) / 50


def take(name):
    group, longest, loop = WANT[name]
    best = None
    for clip in free.get(group, [])[:7]:
        if clip not in files:
            continue
        x, rate = sf.read(io.BytesIO(get('audio/' + files[clip])), dtype='float32')
        if x.ndim > 1:
            x = x.mean(1)
        if np.abs(x).max() < .02 or (np.abs(x) > .995).mean() > .002:
            continue  # silent or clipped
        if loop:
            e = envelope(x)
            if (e < 2e-4).mean() > .02:
                continue
            score, piece = -np.std(20 * np.log10(e)), x
        else:
            piece, clean, seconds = event(x, longest)
            if seconds < .15:
                continue
            score = min(clean, 45) - (10 if seconds > longest else 0)
        if best is None or score > best[0]:
            best = (score, piece, clip)
    if not best:
        return name, None, 0
    score, x, clip = best
    if loop:  # Fold the end over the start so the background never clicks.
        n = SR
        ramp = np.sin(np.linspace(0, np.pi / 2, n))
        body = x[:-n].copy()
        body[:n] = body[:n] * ramp + x[-n:] * ramp[::-1]
        x = np.concatenate([body, body[:n]])  # 4 s that repeat, plus overlap: see bed() in learn-core.js.
    else:
        up, down = int(.006 * SR), min(len(x) // 3, int(.18 * SR))
        x = x.copy()
        x[:up] *= np.linspace(0, 1, up)
        x[-down:] *= np.linspace(1, 0, down) ** 1.5
    e = envelope(x)
    loud = np.sqrt((e[e > e.max() * .1] ** 2).mean())
    x = x * min((.045 if loop else .16) / loud, .89 / np.abs(x).max())
    raw = io.BytesIO()
    sf.write(raw, x, SR, format='WAV', subtype='PCM_16')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '-', '-af', 'highpass=f=60', '-b:a', '128k', str(OUT / f'{name}.mp3')], input=raw.getvalue(), check=True)
    return name, clip, round(float(score), 1)


OUT.mkdir(parents=True, exist_ok=True)
with cf.ThreadPoolExecutor(6) as pool:
    done = list(pool.map(take, sys.argv[1:] or WANT))
print([(n, s) for n, c, s in done])
book = OUT / 'credits.json'
old = json.loads(book.read_text()) if book.exists() else {}
book.write_text(json.dumps(old | {n: dict(zip(('title', 'url', 'by'), credit[c])) for n, c, _ in done if c}, indent=1, ensure_ascii=False) + '\n')
print('missing:', [n for n, c, _ in done if not c])
