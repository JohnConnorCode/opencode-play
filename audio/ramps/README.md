# Rolling Lab voices

Warm and Bright are locally generated synthetic recordings using Kokoro-82M
v1.0 and its af_heart/af_bella voices. The shared [source and Apache 2.0 license
page](../words/credits.html) gives the model attribution. No voice account or
installed device voice is needed. Only the requested MP3 downloads.

`scripts/build-ramps-voices.py` reads the actual questions and observations from
`ramps.js`. It uses the pinned environment documented in
`scripts/build-word-voices.py` and the shared `scripts/voice_assets.py` encoder:
24 kHz mono MP3, 64 kbps, balanced signal and short fades. Model files stay outside
the deployed site. `manifest.json` records text, phonemes, duration, size, and SHA-256.

```sh
python scripts/build-ramps-voices.py --models /path/to/model-files
python scripts/build-ramps-voices.py --catalog-only
```

Playback uses the existing `words-voice.js` cancellation owner. Nothing speaks
on arrival, prediction, release, observation, or completion. Hear reads the
question before a result, then the observation. Stop, a new trial, changing a
ramp, opening navigation, backgrounding, and leaving cancel requested audio.
