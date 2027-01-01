# Body Explorer voices

Warm and Bright use the same Kokoro-82M v1.0 model and af_heart/af_bella voices
as [Word Rocket](../words/README.md). The shared [source and license page](../words/credits.html)
includes the model attribution and Apache 2.0 license. These are synthetic
recordings generated locally, not human recordings or custom voice clones.

`scripts/build-body-voices.py` reads `body.js` directly. It includes all thirteen
organ introductions, challenge questions, experiment steps, heart chambers, and
air-sac exploration. Each step explains the current action without repeating
the organ introduction. The browser downloads only the requested MP3 from the
site. No installed device voice, speech account, or model download is required.

Use the pinned build environment and model release in `scripts/build-word-voices.py`:

```sh
python scripts/build-body-voices.py --models /path/to/model-files
python scripts/build-body-voices.py --catalog-only
```

`manifest.json` records text, phonemes, duration, size, and SHA-256 for all clips.
Both builders share `scripts/voice_assets.py` for balanced, unclipped 24 kHz mono
MP3 encoding at 64 kbps. The build model and packages are not deployed.

`body-voice.js` adapts the existing `words-voice.js` player to the Body Explorer
controls. Voice and slower playback preferences stay on the device when storage
is available. Requested speech owns one player; Stop, choosing another part,
advancing an experiment, opening navigation, blur, and leaving the page cancel
playback and invalidate old callbacks. Failed recordings can use an English
device voice; a visible notice explains failure if neither source can play.
