#!/usr/bin/env python3
"""Checks a person's recordings (scripts/record-server.py keeps them) and builds the good ones into the app.

    uv run --no-project --with numpy python scripts/use-recordings.py            only checks
    uv run --no-project --with numpy python scripts/use-recordings.py --build    good ones into audio/path/ and out of
        STAND_IN and LATER in learn-path.js; the others into the folder "again", and the page asks for them once more

It hears whether a recording is silent, cut off, overloaded, too short or too long; not whether it is the right word.
"""
import json, os, re, shutil, subprocess, sys, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
TAKES = Path(os.environ.get('AURY_TAKES') or Path.home() / 'Documents' / 'Aury recordings')
LIST = Path(os.environ.get('AURY_LIST') or ROOT / 'learn-path.js')
OUT = Path(os.environ.get('AURY_OUT') or ROOT / 'audio' / 'path')
NEXT = Path(os.environ.get('AURY_NEXT') or ROOT / 'next' / 'sounds')
SOUNDS = {*'abcdefghijklmnopqrstuvwxyz', 'sh', 'ch', 'th', 'ng'}
HELD = {*'aeiousflrmnvz', 'sh', 'th'}  # Sounds he holds; the other sounds are one short burst.


def slug(n):
    return re.sub(r'[^a-z]+', '-', n.lower()).strip('-')


def faults(name, file):
    try:
        with wave.open(str(file)) as w:
            rate, x = w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
    except (wave.Error, EOFError):
        return ['not a whole file'], 0
    step = rate // 100
    if len(x) < step * 5:
        return ['empty'], 0
    loud = np.sqrt((x[:len(x) // step * step].reshape(-1, step) ** 2).mean(1))
    top = loud.max()
    if top < .02:
        return ['silent'], 0
    on = np.flatnonzero(loud > top * .1)
    long, bad = (on[-1] - on[0] + 1) / 100, []
    # The page leaves 60 ms of quiet after the sound and 20 ms before it. Loud there: the tape began or ended in the middle.
    if loud[-4:-1].mean() > top * .25:
        bad.append('cut off at the end')
    flat = np.abs(x) >= np.abs(x).max() * .999
    if (flat[:-3] & flat[1:-2] & flat[2:-1] & flat[3:]).sum() > rate * .002:
        bad.append('overloaded: too close or too loud')
    low, high = (1.0, 8) if name.endswith('.') else (.6, 4.9) if name in HELD else (.01, .5) if len(name) == 1 or name == 'ch' else (.18, 1.8)
    if not low <= long <= high:
        bad.append('too short' if long < low else 'too long')
    return bad, long


def main():
    code = LIST.read_text()
    left = [n for part in re.findall(r'const (?:STAND_IN|LATER) = \[(.*?)\];', code, re.S) for n in re.findall(r'"(.*?)"', part)]
    good, again = [], []
    for n in left:
        file = TAKES / (slug(n) + '.wav')
        if file.exists():
            bad, long = faults(n, file)
            (again if bad else good).append(n)
            if bad:
                print(f'AGAIN {n}  {", ".join(bad)}  ({long:.2f} s)')
    print(f'{len(good)} good, {len(again)} again, {len(left) - len(good) - len(again)} not there yet')
    if '--build' not in sys.argv:
        return
    for n in good:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', TAKES / (slug(n) + '.wav'), '-ac', '1', '-ar', '44100', '-b:a', '96k', OUT / (slug(n) + '.mp3')], check=True)
    def shorter(m):
        return m[1] + ', '.join(f'"{n}"' for n in re.findall(r'"(.*?)"', m[2]) if n not in good) + '];'
    # The new app plays the letters among them too: next/engine/sound.js.
    letters = NEXT / 'letters.json'
    if letters.exists():
        mine = [n for n in good if n in SOUNDS]
        (NEXT / 'letters').mkdir(exist_ok=True)
        for n in mine:
            shutil.copy(OUT / (slug(n) + '.mp3'), NEXT / 'letters' / (n + '.mp3'))
        letters.write_text(json.dumps(sorted({*json.loads(letters.read_text()), *mine})) + '\n')
    if good:
        LIST.write_text(re.sub(r'(const (?:STAND_IN|LATER) = \[)(.*?)\];', shorter, code, flags=re.S))
    for n in again:
        (TAKES / 'again').mkdir(exist_ok=True)
        (TAKES / (slug(n) + '.wav')).replace(TAKES / 'again' / (slug(n) + '.wav'))


if __name__ == '__main__':
    main()
