"""Shared MP3 rendering for the existing Word Rocket and Body Explorer voices."""
import hashlib
import lameenc
import numpy as np


def record(kokoro, entry, voice, file):
    text = entry.get('phonemes') or kokoro.tokenizer.phonemize(entry['text'])
    if entry.get('short'):
        # Give short utterances context, then retain one complete repetition.
        stem = kokoro.tokenizer.known(text.rstrip('.?!'))
        repeated = f'{stem}. {stem}. {stem}.'
        samples, rate, timings = kokoro.create_timed(repeated, voice, speed=.86, is_phonemes=True, trim=True)
        start = 2 * (len(stem) + 2)
        chosen = timings[start:start + len(stem)]
        assert len(chosen) == len(stem), (entry, timings)
        samples = samples[max(0, int((chosen[0].start - .035) * rate)):int((chosen[-1].end + .11) * rate)]
    else:
        samples, rate = kokoro.create(text, voice, speed=.92, is_phonemes=True, sentence_pause=.18)
    assert np.isfinite(samples).all() and len(samples) / rate > .12, entry
    peak = np.max(np.abs(samples))
    assert peak > .01, f'{entry}: silent recording'
    audible = samples[np.abs(samples) > peak * .015]
    gain = min(.86 / peak, .12 / np.sqrt(np.mean(audible ** 2)), 3)
    samples = samples * gain
    fade = min(int(rate * .005), len(samples) // 2)
    samples[:fade] *= np.linspace(0, 1, fade)
    samples[-fade:] *= np.linspace(1, 0, fade)
    samples = np.concatenate([np.zeros(int(.025 * rate)), samples, np.zeros(int(.065 * rate))])
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(64)
    encoder.set_in_sample_rate(rate)
    encoder.set_channels(1)
    encoder.set_quality(2)
    pcm = (np.clip(samples, -1, 1) * 32767).astype(np.int16).tobytes()
    file.write_bytes(encoder.encode(pcm) + encoder.flush())
    return {'text': entry['text'], 'phonemes': text, 'seconds': round(len(samples) / rate, 3), 'bytes': file.stat().st_size, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()}
