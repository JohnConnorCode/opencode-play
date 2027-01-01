# Math Meadow speech

120 locally generated MP3 recordings cover every whole number from 0 to 100 and
all spoken lesson segments in `math-lessons.js`. The Meadow · Warm voice uses
Kokoro's `af_heart` voice. These are synthetic recordings from the Apache-2.0
[Kokoro-82M v1.0 model](https://huggingface.co/hexgrad/Kokoro-82M), not voice clones.

The shared `words-voice.js` player handles recordings, native fallback, completion
promises, and cancellation. Math owns the sequence of lesson segments. A new tap,
Stop, puzzle change, menu, hidden page, or navigation cancels the whole sequence.
Arrival stays quiet. Build taps speak the new quantity, and crossing ten explains
the exchange. Each recording is fetched from this site's own host; an installed
OS voice is unnecessary. The 3D scene and native controls work when audio fails.

Generate with `scripts/build-math-voices.py --models /path/to/pinned-model-files`.
The build tools are documented in `scripts/build-word-voices.py`; no model ships
to the browser. The manifest records text, duration, bytes, and SHA-256 for every
clip. `--catalog-only` checks the actual lesson and number coverage without loading
the speech model. Short numbers use phoneme timestamps to keep one complete
utterance. Levels are normalized, with brief fades to prevent clicks.
