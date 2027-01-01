"""The voice of the new build. Uses the storyteller's recordings that are there, records what is missing, and writes next/sounds/words.json.

    python scripts/build-next-voices.py --map               only the list: which line is which recording, and what is missing
    python scripts/build-next-voices.py --speak [--takes 4]  records takes of what is missing (Qwen3-TTS, the narrator of build-learn-voices.py)
    python scripts/build-next-voices.py --listen            listens to them (Whisper), keeps the best of each, writes the list
Speaking and listening are separate, so only one model is in memory at a time (about 1 GB). Needs mlx-audio, faster-whisper, kokoro-onnx, soundfile, scipy.
"""
import argparse, difflib, hashlib, json, re, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT, REF, RATE, GOOD = ROOT / "next/sounds/voice", ROOT / "audio/learn/narrator.wav", 24000, .84
REF_TEXT = "Hello, my friend! Are you ready for an adventure? Look, a tiny dragon is hiding behind that tree. Let's go and say hello!"
p = argparse.ArgumentParser(); p.add_argument("--map", action="store_true"); p.add_argument("--speak", action="store_true"); p.add_argument("--listen", action="store_true"); p.add_argument("--takes", type=int, default=4); p.add_argument("--model", default="mlx-community/Qwen3-TTS-12Hz-0.6B-Base-8bit"); p.add_argument("--overflow", type=float, default=0, help="stop when the Mac has written more than so many GB of memory to its disk; what is recorded stays"); p.add_argument("--again", default="", help="lines to record anew, with | between them"); p.add_argument("--only", default="", help="record and listen to these lines only, with | between them"); p.add_argument("--work", type=Path, default=Path.home() / ".cache/next-voices")
args = p.parse_args()
key = lambda t: re.sub(r"[^a-z0-9' ]", "", t.lower()).strip()  # As sound.js looks for it.
name = lambda k: hashlib.sha256(("next:" + k).encode()).hexdigest()[:12]
want = json.loads(subprocess.check_output(["node", str(ROOT / "scripts/next-lines.mjs")]))
text = (ROOT / "data/learn-voice-manifest.js").read_text(); both = json.loads(text[text.index("{"): text.rindex("}") + 1]); old = both["clips"]; slow = {key(k): v for k, v in both["slow"].items()}; there = {key(k).replace(" ", ""): v for k, v in old.items() if not k.startswith("@")}
# What the model must read so that the word comes out right. Short words alone are easily swallowed: it says them twice, and the clearer one is kept.
SAY = {"tip": "Tip.", "cog": "Cog.", "jet": "Jet."}
again = {key(x) for x in args.again.split("|") if x}
clips, todo = {}, {}
for t in want["words"] + want["lines"]:
    k = key(t); have = there.get(k.replace(" ", ""))
    if have and k not in again: clips[k] = have
    elif (OUT / f"{name(k)}.mp3").exists() and k not in again: clips[k] = "n/" + name(k)
    else:
        for w in k.split(): clips.setdefault(w, there.get(w)) if there.get(w) else None  # Until it is recorded it is said word by word (sound.js, takes).
        todo[k] = {"say": SAY.get(k) or (t if " " in t else t[0].upper() + t[1:] + "."), "word": " " not in t}
only = {key(x) for x in args.only.split("|") if x}
if only: todo = {k: v for k, v in todo.items() if k in only}
def write():
    clips.update({"~" + k: slow[k] for k in list(clips) if k in slow})  # The same word once more, spoken slowly.
    file = ROOT / "next/sounds/words.json"; clips.update({k: v for k, v in json.loads(file.read_text()).items() if k not in clips and ((OUT / f"{v[2:]}.mp3") if v.startswith("n/") else ROOT / f"audio/learn/voice/{v}.mp3").exists()})  # What has a voice keeps it: single words are also said where the list does not find them.
    file.write_text(json.dumps(dict(sorted(clips.items())), separators=(",", ":")) + "\n"); print(f"{sum(k[0] != '~' for k in clips)} lines have a voice; missing: {', '.join(k for k in todo if k not in clips) or 'none'}")

def overflow(): return float(re.search(r"used = ([\d.]+)M", subprocess.check_output(["sysctl", "vm.swapusage"], text=True))[1]) / 1024

if args.speak:
    if args.overflow and overflow() > args.overflow: print(f"not started: {overflow():.1f} GB of overflow"); sys.exit(75)
    import mlx.core as mx, mlx.nn as nn, soundfile as sf
    from types import SimpleNamespace
    from mlx_audio.tts.utils import load_model
    args.work.mkdir(parents=True, exist_ok=True); mx.set_cache_limit(64 * 1024 ** 2)
    tts = load_model(args.model, lazy=True); ref = mx.array(sf.read(REF, dtype="float32")[0]); order = sorted(todo, key=lambda k: len(todo[k]["say"]))
    # Half of the 2 GB is never needed here. The table with a row for every word of every language: only the rows of our words are read, from the file.
    file = Path(args.model) / "model.safetensors"
    if file.exists():
        with open(file, "rb") as h: size = int.from_bytes(h.read(8), "little"); spot = json.loads(h.read(size))["talker.model.text_embedding.weight"]
        if spot["dtype"] == "BF16":
            table = np.memmap(file, dtype=np.uint16, mode="r", offset=8 + size + spot["data_offsets"][0], shape=tuple(spot["shape"]))
            class Rows(nn.Module):
                def __call__(self, ids): each, where = np.unique(np.array(ids), return_inverse=True); return mx.array(np.array(table[each])).view(mx.bfloat16)[mx.array(where.reshape(ids.shape))]
            tts.talker.model.text_embedding = Rows()
    # The ear that hears the narrator takes 2 GB for a moment: it does so once ever, and what it heard is kept as a file.
    kept, hear = args.work / "narrator.codes.npy", tts.speech_tokenizer.encode
    def once(sound):
        if not kept.exists(): heard = hear(sound); mx.eval(heard); np.save(kept, np.array(heard)); del heard
        tts.speech_tokenizer.encoder_model = SimpleNamespace(); mx.clear_cache(); return mx.array(np.load(kept))
    tts.speech_tokenizer.encode = once
    # The library makes the sound of the narrator's sample and of the new line in one piece, 10 seconds at a time: 4 GB. Here a second at a time, after a little of what came before.
    def sound(codes, narrator, step=8, before=24):
        mouth = tts.speech_tokenizer.decoder; mouth.reset_streaming_state(); line = mx.concatenate([narrator[..., -before:], mx.transpose(mx.stack(codes, axis=1), (0, 2, 1))], axis=2); out = []
        for at in range(0, line.shape[-1], step): wav = mouth.streaming_step(line[..., at: at + step]).reshape(-1); mx.eval(wav); out.append(np.array(wav)); mx.clear_cache()
        mouth.reset_streaming_state(); return mx.array(np.concatenate(out)[before * tts.speech_tokenizer.decode_upsample_rate:])
    tts._decode_icl_generated_codes = sound
    for take in range(args.takes):
        for at in range(0, len(order), 4):
            if args.overflow and overflow() > args.overflow: print(f"stopped in take {take + 1}: {overflow():.1f} GB of overflow; the voice took at most {mx.get_peak_memory() / 1024 ** 3:.2f} GB"); sys.exit(75)
            group = [k for k in order[at: at + 4] if not (args.work / f"{name(k)}-{take}.npy").exists()]
            if not group: continue
            mx.random.seed(take * 1000 + at + 7); texts = [todo[k]["say"].replace(".", "!") if take % 2 and todo[k]["word"] else todo[k]["say"] for k in group]; parts = [[] for _ in group]
            for r in tts.batch_generate(texts=texts, ref_audio=ref, ref_text=REF_TEXT, lang_code="English", temperature=.65, max_tokens=int(24 + max(len(t.split()) for t in texts) * 9)): parts[r.sequence_idx].append(np.array(r.audio).reshape(-1))
            for k, s in zip(group, parts):
                if s: np.save(args.work / f"{name(k)}-{take}.npy", np.concatenate(s).astype(np.float32))
            mx.clear_cache()
        print("take", take + 1, "of", args.takes, f"at most {mx.get_peak_memory() / 1024 ** 3:.2f} GB", flush=True)
elif args.listen:
    from faster_whisper import WhisperModel
    from kokoro_onnx.tokenizer import Tokenizer
    from scipy.signal import butter, resample_poly, sosfilt
    ears, sounds = WhisperModel("small.en", device="cpu", compute_type="int8"), Tokenizer()
    phones = lambda t: re.sub(r"[ˈˌː\s.,!?]", "", sounds.phonemize(t.lower())).replace("ɚ", "ɹ").replace("ɾ", "t")

    def master(x):
        """Trimmed, the mud out, a little presence, every line equally loud: as all the storyteller's recordings."""
        x = np.asarray(x, np.float64); e = np.sqrt(np.convolve(x * x, np.ones(240) / 240, "same")); loud = np.flatnonzero(e > e.max() * .012); x = x[max(0, loud[0] - int(.03 * RATE)): loud[-1] + int(.12 * RATE)]
        x = sosfilt(butter(2, 75, "highpass", fs=RATE, output="sos"), x); x = x + .22 * sosfilt(butter(1, [2600, 6500], "bandpass", fs=RATE, output="sos"), x); e = np.sqrt(np.convolve(x * x, np.ones(1200) / 1200, "same")); x = x * (10 ** (-17 / 20) / np.sqrt((e[e > e.max() * .15] ** 2).mean()))
        x = np.where(np.abs(x) > .6, np.sign(x) * (.6 + .3 * np.tanh((np.abs(x) - .6) / .3)), x); n = int(.006 * RATE); x[:n] *= np.linspace(0, 1, n); x[-n * 8:] *= np.linspace(1, 0, n * 8); return x.astype(np.float32)

    def judge(k, x):
        if len(x) < .15 * RATE or np.abs(x).max() < .02: return 0, x, ""
        x = master(x); y = resample_poly(x, 2, 3).astype(np.float32); y = np.concatenate([np.zeros(8000, np.float32), y, np.zeros(8000, np.float32)]); heard = " ".join(s.text.strip() for s in ears.transcribe(y, language="en", beam_size=1, temperature=0, condition_on_previous_text=False)[0])
        say, seconds, n = todo[k]["say"], len(x) / RATE, len(todo[k]["say"].split()); score = difflib.SequenceMatcher(None, phones(say), phones(heard), autojunk=False).ratio() if heard else 0
        return score * (.6 if seconds > 1.1 + n * .75 or seconds < n * .13 else 1), x, heard

    OUT.mkdir(parents=True, exist_ok=True)
    for k in todo:
        best = max((judge(k, np.load(f)) for f in sorted(args.work.glob(f"{name(k)}-*.npy"))), key=lambda r: r[0], default=(0, None, "")); print(f"{'  ' if best[0] >= GOOD else '? '}{k}: {best[0]:.2f} “{best[2]}”")
        if best[0] >= GOOD: subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "96k", str(OUT / f"{name(k)}.mp3")], input=best[1].tobytes(), check=True); clips[k] = "n/" + name(k)
    write()
else: write()
