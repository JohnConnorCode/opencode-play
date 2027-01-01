# Learning adventure checks

## Verify before publishing

```sh
node scripts/check-learning.cjs
node scripts/check-learning.cjs --publish
```

The first command runs every test in this folder: the rules, then each page in a
real browser, one after the other. A new file belongs to it by itself. The second command runs every check and only
deploys to production Vercel after all pass. A failed or unavailable browser
check stops publication; publishing cannot use a partial group filter. Set
`PLAYWRIGHT_MODULE` to an installed package. Voice tests default to Chromium;
`WORD_VOICE_BROWSERS` explicitly selects additional installed engines. Passing
Chromium does not establish Firefox, Safari, or physical device acceptance.
Name a group for a focused local check: `rules`, `run`, `lesson`, `learn`,
`words`, `math`, `body` and so on, the first part of the file's name.

`tests/voice-recovery.cjs` reproduces blocked playback, stalled downloads, hung
short device utterances, late media callbacks during native fallback, Stop,
exactly-once completion, and adequate duration for long/slow speech. These are
controller contracts; the browser suites separately play and decode real MP3s.

## Spell, Read and Math

```sh
node --test tests/learn.cjs tests/number-memory.cjs
node tests/learn.browser.cjs [spell magic trip session missions match story pop feed ride snow same tower slips act catch road book hide rhyme start beats letter bridge jump share layout-spell layout-read layout-math solid sound swap tell sums keys report offline]
```

The first command checks the words, missions, stories, puzzles, facts, sound files
and that every spoken line has a recording. The second plays the games in a real
browser: whole quests, every story to an ending, every math level, the linked
adventure, five screen sizes, missing sound files and blocked storage. Name one or
more groups to run part of it. Set `CHROMIUM` to a browser path when the Playwright
package has none, and `LEARN_ARTIFACTS` for screenshots (default `/tmp/learn-qa`).

`swap` plays the Switch game and the words that come back, `session` plays a whole daily session with a word, a letter and a sum due, `tell` plays the two sentence games, `sums` checks that missed sums return,
`keys` plays the picture games by keyboard,
`report` reads the grown-up report full and empty, and
`offline` saves everything, cuts the connection and opens each page. `sw.js` runs only over https; add `?offline` to a
local address to try it. After any change run
`node scripts/stamp-offline.cjs`, or tablets keep the old version. A new page or script must be added to the list in `sw.js` (`tests/learn.cjs` checks this).

New words, missions, facts or spoken lines need a recording: see
`scripts/build-learn-voices.py`. Pictures come from `scripts/build-learn-art.py`
and sound effects from `scripts/build-learn-sounds.py`.

The world is real 3D (`learn-3d.js`, Three.js r128 in `vendor/`): each picture is inflated into a solid toy, and
`learn-stage.js` keeps the rules. `solid` checks turning the view, tapping toys and the painted version that takes
over without WebGL. The start screen's planet is `home-planet.js`; its signs repeat the cards below, which stay plain links.

## Try on a real phone or iPad

The checks run in Chrome on a Mac. These need a hand, in this order. About ten
minutes. Do them once with the ring switch off (silent), where there is one.

1. First sound. Close the browser fully, open `/spell?word=cat`, wait, touch the
   sky once. The instruction and "cat" are said, from the first word on.
2. Sound after a break. Lock the screen in the middle of a game, wait a minute,
   unlock, touch. The voice comes back.
3. Throw and drag. Math, Feed the dragon: throw the cookies. The page never
   scrolls, zooms or goes back.
4. Two hands. Rest a thumb on the glass and tap with the other hand. The tap counts.
5. Turn it. Turn the device in the middle of Tall tower. Nothing is cut off and
   the blocks are kept.
6. Smooth. Play five minutes. It stays quick and the device does not get hot.
7. No internet. On the Progress page press Save everything, then switch on
   airplane mode, open Spell, Read and Math again. Pictures and voice are there.
8. Watch him. Does he know what to do without help? Where does he stop?

Only in the newer version:

9. Act it out: flick, hold, swipe across, pull down. Each does what he meant.
10. Letter catch: a moving letter is easy to hit.
11. Word drum: the toy hops on the beats he hears, and two hands drum as one beat.
12. Same start: he hears that "ball" and "bear" begin the same.

## Home adventure launcher

```sh
node tests/home.browser.cjs
```

Uses the same Playwright setup described below. Checks all seven picture cards, native adventure links, 44-pixel controls, layouts from 320-pixel phones through landscape and desktop, valid progress and word-resume links, manual narration, keyboard/menu focus, paused camera drag, real touch pinch, quiet exits, hidden-page rendering, reduced motion, and WebGL loss/recovery. Missing graphics, speech, or storage must never block the learning adventures. Screenshots go to `/tmp/aury-home-qa`, or `HOME_ARTIFACTS`.

`home.js` owns the native launcher and shared progress. `home-scene.js` retains the real 3D space playground independently. Rendering stops while hidden or paused; the background caps at 15 frames per second and the playground at 30. Paused interactions show still visual feedback. Leaving, hiding, or blurring cancels sounds and queued effects. Card art is rendered from local geometry by `scripts/render-home-previews.cjs`; the body image inherits the atlas credits linked from the grown-up menu.

## Letter tracing (formerly Word Rocket)

Run the tracing checks with Node 18 or newer:

```sh
node --test tests/words-tracing.cjs
```

The browser check uses Playwright and starts its own local server. It verifies Play/Stop and picture-tap replay, stale audio callbacks, three-word flights, saved progress, repeated letters, all eight activities, every tracing letter, captured mouse and touch drags, canceled/outside/wrong drops, crew unlocks and selection, replay, reduced motion, and phone, tablet, and desktop layouts. It checks 3D press feedback and fallback behavior after WebGL context loss or without audio, storage, or WebGL. Speech is simulated so timing and queues can be checked without playing audio.

```sh
node tests/words.browser.cjs
```

If Playwright is already installed in another project, set `PLAYWRIGHT_MODULE` to that project's `node_modules/playwright` directory. Screenshots go to `/tmp/word-rocket-qa`, or the directory set in `WORDS_ARTIFACTS`.

The default voice uses bundled MP3 lesson recordings, with two selectable voices in **Settings → Speaking voice**. Native browser voices remain available, with a preview, saved selection, quality ranking, and a live English voice inventory. Custom names use native speech. See [voice sources and rebuilding](../audio/words/README.md). Tap **Hear the word** to play; the same button becomes **Stop audio** while audio is active. Tap the picture to replay a clue. Correct spelling reads the final letter, then the completed word, and advances with a spoken next-word clue. Stop, manual Next, replay, settings, navigation, backgrounding, and changing activities cancel both audio and automatic progression. Arrival and idle time stay quiet.

```sh
node tests/words-voice.browser.cjs
```

This check runs real MP3 playback in Chromium, Firefox, and WebKit without native voices, then verifies preview, speed, cancellation, delayed voice inventories, saved native selection, missing-clip fallback, canceled downloads, and 44-pixel phone/landscape/desktop settings. It decodes every shipped MP3 and checks duration, audible signal, and clipping. Native utterances are simulated to check routing and cancellation without claiming to test the OS speaker output. The full Words suite uses a controlled native voice to keep its game and timing checks deterministic.

Install the matching Playwright browsers first. To focus on one available engine, set `WORD_VOICE_BROWSERS=Chrome`, `Firefox`, or `Safari engine`; comma-separated names select multiple engines. The recording decode check always runs. A browser that cannot launch is a failed or unavailable browser check, never a playback pass.

Spelling has untimed flights of three distinct words. Completion automatically advances after the final letter and word finish, with a short viewing pause. The third word starts a new flight automatically. Stop leaves the completed word available for manual replay or Next. Muted and failed playback cannot trap a completed spelling. Replaying a word does not advance flight progress or award duplicate stars. Flight progress lasts for the visit. Earned stars, discovered words, crew selection, and settings stay on the device.

```sh
node tests/words-completion.browser.cjs
```

This focused regression uses real Warm/Bright MP3s without native speech. It verifies the final-letter/word/next-word order, slow playback, repeated letters, every flight boundary, cancellation during speech and after speech, manual Next without a second advance, once-only rewards, muted and missing audio, one reused media element, and end-driven native-speech callbacks. It also checks 25 actual 3D word clues, persistent slot elements, completion without moving controls, and 44-pixel targets at five phone/landscape/desktop sizes including long names. Set `WORD_COMPLETION_ORIGIN` to verify the deployment and `WORD_COMPLETION_ARTIFACTS` to choose a screenshot directory.

The space world, picture tile, rocket, letter blocks, and slots share one local 3D scene in `words-scene.js`. The blocks sit beneath native accessible controls, so taps, keyboard input, and drags use the same learning rules. Motion can be paused and respects reduced motion; hidden pages stop rendering. Regular HTML letters, pictures, and controls return when WebGL is unavailable or lost. No CDN or network asset is needed. Edit `words-scene.source.js`, then rebuild with Three.js 0.185.1 and esbuild 0.28.2 installed:

```sh
node scripts/build-words-scene.cjs
```

Alternatively, set `WORDS_BUILD_MODULES` to an existing `node_modules` directory containing those packages. The build copies Three's MIT license to `words-scene.LICENSE.txt`. The generated bundle is checked in so running the app requires no build step.

## Solar system and Earth checks

```sh
node tests/space.browser.cjs
```

This check starts a local server and uses the same `PLAYWRIGHT_MODULE` option. It covers both 3D pages and the deep-Earth entry point: touch zoom across labels, camera flights that stay outside the globe, quiz scoring, saved continent progress, cancelable speech and tours, quiet activity completion with narration enabled, day/night lighting, photo credits and slideshow controls, keyboard dialogs, context recovery, unavailable textures/audio, reduced motion, and reachable guide and camera controls from 320 to 1280 pixels.

Three.js 0.128.0 and its matching OrbitControls are served locally from `vendor/`, with the MIT license beside them. Earth uses the existing local textures; both Earth entry points share `earth.js`. Guides and location maps work without the external Wikipedia, Commons, or map-tile services. Photo galleries and street-level tiles still need those services. Voice starts only when requested; automatic narration is an optional setting.

## Body Explorer checks

```sh
node tests/body.browser.cjs
node tests/body-resilience.browser.cjs
```

Body Explorer includes Warm and Bright MP3 voices without requiring a device
speech engine. **Voice settings** below the organ guide saves the voice and
slower playback choice. Device speech remains an option when English voices
are available. Organ introductions, challenge clues, current experiment steps,
heart chambers, and air-sac exploration use the actual lesson text. Advancing
a step stops narration; the next clip plays only when Hear is tapped.

```sh
node tests/body-voice.browser.cjs
```

This check uses real MP3 playback with no English device voices and with no
speech API. It covers both packs, saved speed and voice, stale callbacks,
Stop, changing organs, advancing steps, navigation, backgrounding, missing
recordings, native fallback, retry, 44-pixel phone controls, and all 120 MP3s'
decoded duration, audible signal, clipping, and SHA-256. Screenshots go to
`/tmp/body-voice-qa`, or `BODY_VOICE_ARTIFACTS`. Set `BODY_VOICE_ORIGIN` for the
same checks against a published deployment. The 3D checks use a controlled
English device voice; see [recording sources and rebuilding](../audio/body/README.md).

Uses the same Playwright setup and starts a local server. It checks real 3D organ picking, large organ close-ups, heart/lung cutaways, interrupted camera travel, the lung teammate during blood flow, lung expansion and opposing arm muscles, pause/rotation, cancelable speech, every part, saved discoveries, three-question challenges, once-per-question rewards, the shared wallet/activity log, 320-pixel phone controls, sticky dialog closing, reduced motion, and WebGL loss/recovery or unavailable speech/storage. The illustrated SVG view keeps the parts and learning activities usable if WebGL fails.

Body Explorer uses the existing local Three.js and OrbitControls plus the matching GLTFLoader. The detailed local atlas downloads as gzip when native browser decompression is supported, otherwise as standard GLB. Sources, license attribution, and reproducible build commands are in `models/README.md`. Picture buttons are rendered from the same geometry, and the checks cover lit normals, 13 parts, picture answers, spoken clues, urinary flow, isolation, slow rotation, and atlas download failure/retry. Facts link to NIH sources in each part's **More to discover** section. The licensed atlas uses BodyParts3D and Human Reference Atlas geometry; movement, color, and timing are teaching adaptations; experiments advance only when requested. Stars reward the first correct answer to each of thirteen discoveries. Replaying and tapping parts do not earn additional stars.

The resilience check reproduces corrupt gzip, stalled requests and response bodies, slow streamed downloads, incomplete models, actions during loading, backgrounding during motion, duplicate rendering, keyboard audio cancellation, real touch pinch/drag, manual camera interruption, stale or invalid saved progress, and rejected storage writes. It shortens only the 20-second download watchdog in its test fixture. The production watchdog resets with each response or received chunk, allowing slow downloads to continue while recovering from a stalled connection. Failed gzip delivery automatically tries the standard GLB; failure of both paths leaves the picture view and manual retry available. Model installation validates every organ and releases geometry after a failed attempt. Requested picture-view poses transfer to 3D without delayed motion or speech. Organ selection batches visual changes into one frame, even with motion disabled; the idle viewer rests. Stars remain for the visit if saving fails.

Choosing an organ picture keeps its neighbors visible in the body and keeps the current camera position. **In the body** restores the complete frame; **Close-up** deliberately opens the selected organ. Once in a close-up, choosing another part replaces that close-up. Heart and lung close-ups offer **See chambers** or **See airways**. Experiments frame the relevant body parts and highlight their teammates. Camera travel stops when the child turns the model or makes another choice. Drag or pinch the model, use the camera buttons, or focus the canvas and use arrow keys, `+`, `-`, and `Home`. Reduced motion shows the final view and experiment state immediately.

The phone opening view enlarges the head and torso; **Whole body** restores the complete frame. **Show / hide parts** contains thirteen picture switches with eye icons, On/Off state, and accessible labels. Each switch changes the actual anatomy in 3D and picture view; the latest choices survive graphics loss and recovery. Muscles start hidden so they do not obscure the organs. Toggling visibility does not award stars or record a discovery. **Just this part** hides surroundings, and **Turn slowly** rotates only when requested. The viewer rests between interactions. Mobile experiments use a selected-organ picture, name, 44-pixel Hear button, and 48-pixel Play button below the model. Step explanations appear after an experiment starts; the full text lessons remain below. Body teams and optional view controls fold into the visibility panel on phones. The canvas has more room, with no label overlays or experiment card covering it. Challenges use organ pictures and a manual **Hear the clue** button. The model has a recoverable download state, compressed delivery, and a standard GLB compatibility path.

Breathing, circulation, bone movement, and muscle movement also have direct picture buttons. The two breathing pictures show air direction, lung size, and diaphragm position; movement pictures show bent and straight arms. Circulation pictures show the route's source and destination. Tapping any picture runs that exact 3D step; Play still advances sequentially. Keyboard focus stays on a replayed step. Hidden selected parts disable both Play and picture steps. A requested lesson reveals its needed teammates and keeps unrelated hidden parts hidden. Starting, replaying, and completing steps never automatically speaks or earns stars. The same controls work in picture fallback and transfer the latest requested pose to restored 3D. Text lessons remain available below.

The mobile/context acceptance check runs separately:

```sh
PLAYWRIGHT_MODULE=/path/to/playwright node tests/body-mobile.browser.cjs
```

It verifies all thirteen mesh-level On/Off switches, unchanged camera position when selecting pictures, explicit close-ups, keyboard toggles, cancellation of real bundled audio without native speech, no visibility-based progress rewards, disabled actions for hidden parts, WebGL fallback/recovery with the latest layer choices, idle rendering, and 320-pixel phone, portrait, landscape, and desktop layouts. It also verifies all ten direct picture choices against real lung/arm poses, projected forearm/hand vertices, touch and keyboard replay, current-step audio cancellation, teammate visibility, rapid animation interruption, picture fallback/recovery, and model/step-button framing in five viewports. Screenshots go to `/tmp/body-mobile-qa`; set `BODY_MOBILE_ARTIFACTS` to change it. Set `BODY_MOBILE_ORIGIN` to run the same checks against the published site.

## Rolling Lab

```sh
node tests/ramps-physics.cjs
node tests/ramps.browser.cjs
```

The direct physics checks cover all allowed height/surface settings, identical
ball assumptions, finish times, color swaps, exact ties, energy bounds, continuous
segment transitions, stable final rest, and rejected invalid inputs. The model
uses solid spheres rolling without slipping with a separate loss term for rolling
resistance. Felt is a more dissipative surface in this model, not a claim about
static friction slowing every ball. The landing mat is identical in both lanes
and starts after the finish line.

The focused browser acceptance checks actual lit 3D geometry and aligned ramp
surfaces, keyboard predictions, rolling/pause/resume, manual motion, quiet
completion, native controls from 320-pixel portrait to landscape and desktop,
44-pixel targets, saved preferences, real Warm/Bright audio without device speech,
Stop and stale callbacks, navigation interruption, failed audio/retry, reduced
motion, and interactive picture fallback with manual WebGL/script recovery.
All included MP3s are checked against actual lesson text and SHA-256 metadata,
then decoded for duration, signal and clipping. Screenshots go to
`/tmp/rolling-lab-qa`, or `RAMPS_ARTIFACTS`; set `RAMPS_ORIGIN` to verify a deployment.

There are no scores, stars, streaks, timers, autoplay, or background effects.
Only the requested experiment moves. Reduced motion defaults to **Step through
the motion**. The folded grown-up guide includes voice preferences, model
assumptions, sources, and an eight-trial notebook of predictions and observations.
The notebook records experiments; it does not claim that a correct guess proves
understanding. Storage failure keeps the notebook usable for the visit.

Home and Adventures both link to the lab. Its Home picture is rendered from the
same geometry with `scripts/render-ramps-preview.cjs`, using an existing local
server URL. See [voice sources and rebuilding](../audio/ramps/README.md).

## Counting blocks (formerly Math Meadow)

```sh
node --test tests/math-lessons.cjs
node tests/math-advanced.browser.cjs
node tests/math.browser.cjs
```

Math now opens with **Build**, using numbers through 100. Old 1–5/1–10 caps
upgrade to this range; an explicit grown-up choice in the current version saves
5, 10, 20, 50, or 100. Build connects numerals to actual quantities: each long
block contains ten real 3D unit cubes. Adding the tenth one exchanges ones for
a ten; removing a one from a full ten reverses the exchange. The child can change
an incorrect attempt and choose Check. Patterns use steps of 2, 5, and 10. Count,
More, Add, and Take use structured quantities above ten, with visibly faded
subtracted cubes. Small ranges keep the original individual apples.

The direct curriculum check covers every mode and range, quantity conservation,
unambiguous answers, boundaries, and pattern steps. The advanced browser check
uses the real rendered meshes and real MP3s without native speech: building 100,
regrouping, mistakes, limits, repeat rewards, all modes, mobile/landscape/desktop
controls, projected quantities, orbit/reset, idle rendering, navigation and audio
cancellation, WebGL loss/restoration, missing recordings, saved settings, old
settings migration, and blocked storage. It decodes all 120 clips and rejects
silence, clipping, or malformed audio. Set `MATH_ADVANCED_ORIGIN` for a deployed
site and `MATH_ADVANCED_ARTIFACTS` for screenshots. The legacy suite separately
selects small-number lessons and controlled native speech to check individual
counting, subtraction to zero, keyboard and raycast answers, fallback recovery,
shared progress, and report compatibility.

[Voice sources and rebuilding](../audio/math/README.md) documents the portable
recordings. The shared voice player serves stock numbers and lesson segments
from the site's own host. No installed device voice is needed. Every new action
cancels the previous sequence, and entry stays quiet. 3D drag turns the blocks;
Reset restores the view. Rendering rests after interaction and respects reduced
motion. If graphics fail, the same controls operate a picture of tens and ones.
