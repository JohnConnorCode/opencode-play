"""Record the storyteller for Spell, Read and Math, and check every recording by ear (Whisper).

Python 3.12 on an Apple silicon Mac:
  pip install mlx-audio faster-whisper kokoro-onnx==0.6.1 soundfile scipy
  python scripts/build-learn-voices.py --design     # once: invents the narrator, saves audio/learn/narrator.wav
  python scripts/build-learn-voices.py --speak      # records takes for every line that still needs a good one
  python scripts/build-learn-voices.py --listen     # checks the takes, keeps the good ones, writes the manifest
Repeat the last two until --listen reports no weak takes. They are separate so that only one model is
in memory at a time (about 2 GB).
Voice: Qwen3-TTS (Apache-2.0), designed with the 1.7B model and spoken by the 0.6B model. The narrator is synthetic; no real person was copied.
A recording is kept only if Whisper hears the right words in it, so slurred takes are redone.
"""
import argparse
import difflib
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

from kokoro_onnx.tokenizer import Tokenizer
import mlx.core as mx
import numpy as np
from scipy.signal import butter, resample_poly, sosfilt
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
OUT, REF = ROOT / 'audio' / 'learn' / 'voice', ROOT / 'audio' / 'learn' / 'narrator.wav'
REF_TEXT = "Hello, my friend! Are you ready for an adventure? Look, a tiny dragon is hiding behind that tree. Let's go and say hello!"
STYLE = ('A warm, bright, playful American woman in her early thirties reading a picture book aloud to a five year old boy. '
         'Crystal clear diction, natural and lively melody, gentle smile in the voice, relaxed pace, close studio microphone, no background noise.')
RATE = 24000
parser = argparse.ArgumentParser()
parser.add_argument('--design', action='store_true')
parser.add_argument('--speak', action='store_true')
parser.add_argument('--listen', action='store_true')
parser.add_argument('--work', type=Path, default=Path.home() / '.cache' / 'learn-voices', help='where raw takes wait')
parser.add_argument('--limit', type=int, help='try a small sample')
parser.add_argument('--round', type=int, default=0)
args = parser.parse_args()
tokenizer = Tokenizer()


def phones(text):
    return re.sub(r'[ˈˌː\s.,!?]', '', tokenizer.phonemize(text)).replace('ɚ', 'ɹ').replace('ɾ', 't')


def heard(model, samples, words=False):
    x = resample_poly(samples, 2, 3).astype(np.float32)
    x = np.concatenate([np.zeros(8000, np.float32), x, np.zeros(8000, np.float32)])
    parts, _ = model.transcribe(x, language='en', beam_size=1, temperature=0, max_new_tokens=12 + int(len(samples) / RATE * 7),
                                word_timestamps=words, condition_on_previous_text=False)
    parts = list(parts)
    return ' '.join(p.text.strip() for p in parts), [w for p in parts for w in (p.words or [])]


def match(want, got):
    return difflib.SequenceMatcher(None, phones(want), phones(got), autojunk=False).ratio() if got else 0


def master(x):
    """Trim, clear the mud, lift presence, and bring every line to the same strong level."""
    x = np.asarray(x, np.float64)
    e = np.sqrt(np.convolve(x * x, np.ones(240) / 240, 'same'))
    loud = np.flatnonzero(e > e.max() * .012)
    x = x[max(0, loud[0] - int(.03 * RATE)):loud[-1] + int(.12 * RATE)]
    x = sosfilt(butter(2, 75, 'highpass', fs=RATE, output='sos'), x)
    x = x + .22 * sosfilt(butter(1, [2600, 6500], 'bandpass', fs=RATE, output='sos'), x)
    e = np.sqrt(np.convolve(x * x, np.ones(1200) / 1200, 'same'))
    x = x * (10 ** (-17 / 20) / np.sqrt((e[e > e.max() * .15] ** 2).mean()))
    x = np.where(np.abs(x) > .6, np.sign(x) * (.6 + .3 * np.tanh((np.abs(x) - .6) / .3)), x)  # soft ceiling, never clips
    n = int(.006 * RATE)
    x[:n] *= np.linspace(0, 1, n)
    x[-n * 8:] *= np.linspace(1, 0, n * 8)
    return x.astype(np.float32)


def save(x, file, tempo=None):
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-']
    if tempo:
        cmd += ['-af', f'atempo={tempo}']
    subprocess.run(cmd + ['-c:a', 'libmp3lame', '-b:a', '96k', str(file)], input=x.tobytes(), check=True)


def listener():
    from faster_whisper import WhisperModel
    return WhisperModel('small.en', device='mps', compute_type='float16')


if args.design:
    from mlx_audio.tts.utils import load_model
    ears = listener()
    tts = load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit')
    best = None
    for seed in range(5):
        mx.random.seed(seed)
        x = np.array(next(iter(tts.generate_voice_design(text=REF_TEXT, language='English', instruct=STYLE))).audio)
        text, _ = heard(ears, x)
        score, rate = match(REF_TEXT, text), len(REF_TEXT.split()) / (len(x) / RATE)
        print(seed, round(score, 3), f'{len(x) / RATE:.1f}s {rate:.2f} words/s', text, flush=True)
        sf.write(REF.with_name(f'narrator-{seed}.wav'), x, RATE)
        rank = score - abs(rate - 2.3) * .1
        if best is None or rank > best[0]:
            best = (rank, x, seed)
    sf.write(REF, best[1], RATE)
    print('kept', best[2])
    sys.exit()

LIST = r'''
const {list}=require("./data/learn-words.js"),{MISSIONS,STORIES,tokens}=require("./data/learn-read.js"),lines=require("./data/learn-lines.js"),{numberWord}=require("./learn-logic.js");
const short=new Set(list.map(x=>x.w)),long=new Set();
for(let i=0;i<=100;i++) short.add(numberWord(i));
const say=t=>{long.add(t);tokens(t).forEach(w=>short.add(w))};
MISSIONS.forEach(m=>say(m.t));
Object.values(STORIES).forEach(s=>Object.values(s.pages).forEach(p=>{say(p.t);(p.go||[]).forEach(g=>say(g[0]));if(p.ask)say(p.ask[0])}));
Object.values(require("./data/learn-facts.js")).forEach(say);
Object.values(lines).flat().forEach(t=>/\s/.test(t)?long.add(t):short.add(t));
console.log(JSON.stringify({short:[...short],long:[...long],spell:list.map(x=>x.w)}));
'''
data = json.loads(subprocess.check_output(['node', '-e', LIST], cwd=ROOT))
normal = lambda t: re.sub(r'\s+', ' ', re.sub(r'[.,!?]', '', t.lower())).strip()
LETTERS = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'ay bee see dee ee eff jee aitch eye jay kay ell em en oh pee cue are ess tee you vee double-you ex why zee'.split()))
catalog = {}
for t in data['long']:
    catalog.setdefault(normal(t), {'say': t})
for t in data['short']:
    catalog.setdefault(normal(t), {'say': t[0].upper() + t[1:] + '.', 'word': t})
# Alone, these come out as another word. A spelling that sounds the same reads better.
for w, sounds_like in {'hole': 'Whole.', 'llamas': 'Lahmas.', 'fell': 'Fehl.', 'drank': 'Drangk.'}.items():
    if w in catalog:
        catalog[w]['say'] = sounds_like
for c, sound in LETTERS.items():
    catalog['@letter:' + c] = {'say': f'{c}.', 'word': sound, 'letter': True}
name = lambda key: hashlib.sha256(('qwen:' + key).encode()).hexdigest()[:12]
OUT.mkdir(parents=True, exist_ok=True)
state = OUT / 'takes.json'
takes = json.loads(state.read_text()) if state.exists() else {}
GOOD = .86
args.work.mkdir(parents=True, exist_ok=True)
todo = [k for k in catalog if takes.get(k, {}).get('score', 0) < GOOD or not (OUT / f'{name(k)}.mp3').exists()]
todo.sort(key=lambda k: len(catalog[k]['say']))
if args.limit:
    todo = todo[::max(1, len(todo) // args.limit)][:args.limit]

if args.speak:
    from mlx_audio.tts.utils import load_model
    print(len(catalog), 'lines;', len(todo), 'to record', flush=True)
    mx.set_cache_limit(256 * 1024 ** 2)
    tts = load_model('mlx-community/Qwen3-TTS-12Hz-0.6B-Base-8bit')
    ref = mx.array(sf.read(REF, dtype='float32')[0])
    todo = [k for k in todo if not (args.work / f'{name(k)}-{args.round}.npy').exists()]
    at = 0
    while at < len(todo):
        # Small groups: bigger ones took 11 GB of memory and starved the rest of the Mac.
        size = 4 if len(catalog[todo[at]]['say']) < 45 else 2
        group = todo[at:at + size]
        mx.random.seed(args.round * 1000 + at)
        # Single words that came out badly get a different run at it: "Cat!" instead of "Cat."
        texts = [catalog[k]['say'].replace('.', '!') if args.round % 2 and 'word' in catalog[k] else catalog[k]['say'] for k in group]
        sounds = [[] for _ in group]
        longest = max(len(t.split()) for t in texts)
        for r in tts.batch_generate(texts=texts, ref_audio=ref, ref_text=REF_TEXT, lang_code='English', temperature=.65, max_tokens=int(24 + longest * 9)):
            sounds[r.sequence_idx].append(np.array(r.audio).reshape(-1))
        for k, s in zip(group, sounds):
            if s:
                np.save(args.work / f'{name(k)}-{args.round}.npy', np.concatenate(s).astype(np.float32))
        mx.clear_cache()
        at += size
        print(f'  {min(at, len(todo))}/{len(todo)}', flush=True)
    sys.exit()

ears = listener()


def judge(key, x):
    """How sure are we that this take says the line? Returns score and word start times."""
    entry = catalog[key]
    if len(x) < .15 * RATE or np.abs(x).max() < .02:
        return 0, x, None
    x = master(x)
    seconds, want = len(x) / RATE, entry.get('word', entry['say'])
    count = len(re.findall(r"[a-z']+", want.lower()))
    text, words = heard(ears, x, words='word' not in entry)
    score = max(match(want, text), 1.0 if entry.get('letter') and re.sub(r'[^a-z]', '', text.lower()) == entry['say'][0].lower() else 0)
    if seconds > 1.1 + count * .75 or seconds < count * .13:
        score *= .6  # rambling or swallowed
    starts = None
    if 'word' not in entry:
        clean = lambda t: re.sub(r"[^a-z']", '', t.lower())
        ours = [w for w in re.split(r'[\s-]+', re.sub(r"[^a-z' -]", ' ', want.lower())) if re.search('[a-z]', w)]
        theirs = [(clean(w.word), max(0, w.start - .5)) for w in words if clean(w.word)]
        starts = [None] * len(ours)
        for tag, a, b, c, d in difflib.SequenceMatcher(None, ours, [w for w, _ in theirs], autojunk=False).get_opcodes():
            if b - a == d - c:
                for i in range(b - a):
                    starts[a + i] = theirs[c + i][1]
        known = [(i, s) for i, s in enumerate(starts) if s is not None]
        starts = [round(float(s), 2) for s in np.interp(range(len(ours)), *zip(*known))] if len(known) > len(ours) * .6 else None
    return score, x, starts


for i, k in enumerate(todo):
    for file in sorted(args.work.glob(f'{name(k)}-*.npy')):
        score, x, starts = judge(k, np.load(file))
        file.unlink()
        if score > takes.get(k, {}).get('score', 0):
            save(x, OUT / f'{name(k)}.mp3')
            if k in data['spell']:
                save(x, OUT / f'{name(k)}s.mp3', .62)
            takes[k] = {'score': round(score, 2), 'seconds': round(len(x) / RATE, 2), **({'times': starts} if starts else {})}
    if i % 100 == 0:
        state.write_text(json.dumps(takes, ensure_ascii=False))
        print(f'  {i}/{len(todo)}', flush=True)
state.write_text(json.dumps(takes, ensure_ascii=False))
weak = sorted((v['score'], k) for k, v in takes.items() if v['score'] < GOOD and k in catalog)
print('weak takes:', len(weak), weak[:60])
if not args.limit:
    clips = {k: name(k) for k in catalog if k in takes}
    keep = set(clips.values()) | {c + 's' for c in clips.values()}
    for old in OUT.glob('*.mp3'):
        if old.stem not in keep:
            old.unlink()
    pack = {'clips': clips, 'slow': {k: name(k) + 's' for k in data['spell'] if k in clips}, 'times': {k: takes[k]['times'] for k in clips if takes[k].get('times')}}
    (ROOT / 'data' / 'learn-voice-manifest.js').write_text('/* Generated by scripts/build-learn-voices.py. */\nwindow.LearnVoice = ' + json.dumps(pack, ensure_ascii=False, separators=(',', ':')) + ';\n')
    home = normal(json.loads(subprocess.check_output(['node', '-p', 'JSON.stringify(require("./data/learn-lines.js").home)'], cwd=ROOT)))
    if home in clips:
        (ROOT / 'audio' / 'learn' / 'home.mp3').write_bytes((OUT / f'{clips[home]}.mp3').read_bytes())
    print('manifest:', len(clips), 'clips,', len(pack['times']), 'with word timing; missing', [k for k in catalog if k not in clips])
