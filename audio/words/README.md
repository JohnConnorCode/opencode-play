# Word Rocket voices

`Rocket · Warm` uses Kokoro's `af_heart` voice; `Rocket · Bright` uses `af_bella`.
These are synthetic speech recordings generated locally from the Apache-2.0
[Kokoro-82M v1.0 model](https://huggingface.co/hexgrad/Kokoro-82M).
They are not human recordings or voice clones made for this project.
The [voice inventory](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md)
identifies both voices and their source model.

The browser plays ordinary 24 kHz mono MP3 files, at 64 kbps. It downloads only
the requested clip, from this site's own host. No speech account, external audio
service, installed device voice, or model download is required for the stock
lessons. A first download still needs access to the site; this is not an offline
service worker. Subsequent requests may use the browser's normal cache.

Custom names use native browser speech. The grown-up picker lists the English
voices exposed by `speechSynthesis.getVoices()`, labels device versus online
voices, and updates when `voiceschanged` fires. Browser and OS voice inventories
can differ. A missing stock recording tries an available English native voice.
If both fail, the written clue and game remain usable.

`scripts/build-word-voices.py` reads the game's actual word, example, sight-word,
and sentence lists. It generates both packs and `data/word-voice-manifest.js`.
The model, voice embeddings, and Python packages are build tools; they are not
included in the deployed site. Use the pinned packages and model release in the
script's instructions. `manifest.json` records clip text, phonemes, duration,
size, and SHA-256 for review and deployment verification.

Short recordings are generated with three repetitions as context, then retain
one complete repetition using the model's phoneme timestamps. Letter-name
recordings are distinct from reading words, particularly letter A versus the
word “a.” Levels are balanced without clipping; short fades prevent clicks.
The original training/model attribution remains with the model authors;
Kokoro's model license is included in `KOKORO-LICENSE.txt`.

`words-voice.js` owns both media playback and native speech. Every new request
cancels the old one and resolves its completion promise as canceled. Bundled
clips reuse one audio element, retaining the playback permission established by
the child's tap. Playback finishes on the media or speech end event; download
and device-speech watchdogs recover if a request stalls. A recording that never
starts gets four seconds; playing recordings get their duration plus a margin.
Short device utterances get at least 4.5 seconds, while longer or slower lessons
get a larger allowance. Failure cancels playback and releases handlers and
timers before resolving. Late recording callbacks cannot end native fallback.

A correct spelling plays its final letter name, reads the completed word, then
advances and reads the next word. The word stays visible until its recording
finishes. Muted or failed audio still allows advancement. Stop, manual Next,
replay, a new activity, dialogs, blur, and hiding or leaving cancel the entire
sequence and invalidate late callbacks. Rewards are saved once before speech.
Preview remains explicitly requested and stops when Settings closes. Arrival,
idle time, and returning from a menu or background stay quiet.
