# BEAT: rules for every session

BEAT is a set of fast arcade games that teach USMLE Step 1 and Step 2 CK. The player is Tyler, a med student, and players like him. Right now the focus is **the heart only**: new games stay on cardio until Tyler says otherwise.

## Stack and layout

- Vite + TypeScript, plain Canvas 2D and DOM. No game engine yet: the current games are canvas-and-HTML quizzes with hand-tuned feel, and a port to Phaser would mean rewriting them. Reach for Phaser for a new game that needs sprites, physics, tilemaps or a camera (the knight game, for example).
- One page per game: `sinus-surfer/`, `strip-shredder/`, `spark-runner/`, `murmur-hero/`, `vasc-taxi/`, and the menu at `index.html`. Each page loads `src/games/<id>/game.ts` and `style.css`.
- `src/shared/ecg.ts` is the one ECG engine (rhythm shapes, beat model, still strips for cards). `rider.ts` is the character (surf and snow outfits), `art.ts` the hearts and drug icons, `sheet.ts` the study cards, `sound.ts` the synth and music loop. Sinus Surfer and Strip Shredder both use all of them, so a fix lands in both games.
- `src/data/<id>/` holds all medical content. **Never put medical facts in game code.** Tyler edits these files and checks them against UWorld.
- `src/shared/` has the fonts, the "‹ BEAT" home link styles and offline (PWA) support. Every page imports `src/shared`.
- The `game.ts` files were ported from single-file prototypes and start with `// @ts-nocheck`. When you change one a lot, add types as you go. Data files are fully typed: a typo in a drug id or card link fails `npm run typecheck`.
- `knight/` is the Knight's Bestiary, a separate Godot 4 project. The web app's tooling (Vite, tsconfig, tests) must never include it, and web changes don't touch it.
- `base: './'` in `vite.config.ts` keeps all links relative, so the same build runs on GitHub Pages, itch.io or an app wrapper.

## Commands

- `npm run dev`: local dev server
- `npm test`: content checks (`tests/content.test.ts`), such as every answer existing, every `[[card|text]]` link resolving, every flag pointing at a real fact
- `npm run build`: type check + production build into `dist/`

## Look: ECG paper

- Off-white paper `#f8f2e7`, red grid (`#f1cdc6` small boxes, `#e39c94` big boxes), black ink `#1d1a18` traces, red accent `#c41e2c`, dim text `#6e6158`, green for right answers `#1f7a4a`.
- Fonts: Barlow Condensed for headings, numbers and buttons; Barlow for body text. Both are bundled (no Google Fonts at runtime).
- Strips are drawn like real paper: 1 mm and 5 mm boxes at 25 mm/s, a calibration pulse, a lead label.
- **Sinus Surfer and Strip Shredder are full-screen posters** (2026-12-25, after Tyler liked the look of Ejection Fraction and Wall Stress). The canvas fills the page, the trace is the landscape, and everything has a thick ink outline.
  - Sinus Surfer = surf poster: ECG-paper sky, red-ink sea under the trace, sun that sinks as stability runs out, rain for unstable patients. Title font Shrikhand, yellow `#ffc93c` for action buttons.
  - Strip Shredder = ski poster: blue sky, the trace is a snow ridge printed with the red grid, storm at dusk for unstable patients or after a wrong pick. Title font Bowlby One, navy ink `#141b3c`.
  - The trace must stay readable: ink line with a light edge, pale backgrounds behind it, true 25 mm/s in Sinus Surfer and on Strip Shredder's small monitor. Point pop-ups go under the wave, not over the strip.
- Art is original. Never copy Sketchy, Boards and Beyond, or any other product's characters or look.
- US spelling ("practice", "color", "hemolysis").

## Controls (same in every game)

- Answers: keys **1 / 2 / 3** or tap/click the option. Always exactly 3 options at the bottom. Exception: Strip Shredder, where the 3 options are tags you ride into.
- **P** or **Esc** pauses. Tapping the main strip or stage pauses too, except where it is a game action (below).
- **M** toggles sound. Sound is synthesized with Web Audio. If Tyler uploads real CC0 clips, add them as separate audio files.
- Collect 10 hearts (on Sinus Surfer rides, on Strip Shredder arcs and rails) to win back a life, or +50 style at full lives.
- Sinus Surfer: during play **Space** only controls the snowboarder: tap to jump, hold to float (nose grab). Tapping or holding the strip does the same on a phone.
- Strip Shredder: the whole screen is the strip. Tap/Space = jump, tap in the air = boost, hold = float. Tags sit at random heights: diagnoses are signs on poles, drugs are capsules. Landing on a rail grinds it. Diagnosis tags first, then the patient's story and drug tags; the right drug converts the strip to the next patient. Wrong tag or a missed right one costs a life. Pause is the on-screen button, P or Esc. 3 right in a row curls the strip into a rainbow loop-de-loop that he rides around (Tyler's ask).

## Feel rules (Tyler asked for each of these, keep them)

- **Endless, like Magic Tiles or the Chrome dino game.** 3 lives, a timer that shrinks as saves rise, tiers that unlock with saves.
- **Never pause the game on a miss.** A miss writes a short note to the log under the controls ("**Drug** doesn't work for X. Why. Use **Y**"). Tapping a bold term opens a bottom-sheet card.
- **Never cover the strip on a save.** A save turns the trace into a small rainbow wave and speeds the strip up.
- **3 in a row** = the big rainbow (3 strands, "N in a row!" banner; no border now that the games are full screen, about 2.8 s, whee sound). In Sinus Surfer the surfer rides one smoothed solid-blue line with spring-follow and launches off QRS ramps: tap = jump, tap in the air = spin and BIG AIR ×N, hold = HANG TIME float. Style points show on game over.
- **Rounds change shape in Sinus Surfer.** Every few saves comes either a twin (same strip, different patient, different drug) or a flip (you hold the drug, the 3 options are strips; `src/data/sinus-surfer/flips.ts`).
- **Speed.** Strip Shredder's slope speeds up at most 20%, and hitboxes are generous on the right answer and small on the wrong ones.
- **Flowy and smooth.** No hit-stop, no freeze frames, no ride extensions: Tyler rejected all three.
- Every game must work on an iPhone and on desktop. Test both (for example iPhone 13 and 1280×860 in Playwright).
- Settings and best scores live in localStorage under each game's own prefix: `rr-` (Sinus Surfer, kept from its old name Rhythm Rescue), `sr-` (Spark Runner), `mh-` (Murmur Hero), `ss-` (Strip Shredder), `vt-` (Vasc Taxi). Don't rename them or players lose their scores.

## Vasci-Taxi (3D)

- Shown as **Vasci-Taxi** (Tyler, 2026-12-21; the name may still change). Only the visible name changed: the folder `vasc-taxi/`, ids and the `vt-` prefix stay. The name appears in `index.html` (hub card) and `vasc-taxi/index.html` (title and header).
- The one 3D game: three.js (`npm i three`), not Canvas 2D. Tyler asked for it to be 3D, third person, whole-body vasculature (an exception to the heart-only focus).
- The map (Tyler, 2026-12-21): a real 3D layout of the major arteries in `src/data/vasc-taxi/arteries.ts` (body coordinates in cm: x = patient's left, y = superior, z = anterior). Each artery starts on its parent (`from` + `o`, or the parent's end) and traces `pts`; an artery with `organs` ends in a drop-off. Anterior is the ceiling wherever it can be, so the celiac, SMA and IMA leave through the roof of the abdominal aorta and the renals out the sides. Keep branch directions anatomically true when adding vessels. `organs.ts` has the drop-offs (tier, first draining vein for the card), `veins.ts` the drainage chain shown on cards. `tests/vasc-taxi.test.ts` checks every organ is reachable, every branch starts on its parent and every organ drains to the right atrium.
- Map logic (no rendering) is in `src/games/vasc-taxi/route.ts`; `game.ts` samples each vessel into a tube with a rolling frame and cuts holes where branches leave (a shader discards the wall inside each branch's capsule).
- Driving (Tyler asked for Crazy Taxi feel, 2026-12-20, then a free-roam map, 2026-12-21): you drive on the inside wall of each tube and steer around it (the camera rolls with you). Steer over a mouth as you pass it to take it; at a fork the opening you're lined up with wins. No right/wrong lanes and no lives: a 90 s clock, each drop-off adds time. At an organ the taxi drops O2 and turns around; hold brake (or tap ↺) to U-turn anywhere. Next fares favor nearby organs so the aorta isn't driven every time. Vessels are big (Tyler: "going too fast for how small it is"): `RADIUS`/`SCALE` in arteries.ts set the size. Branch mouths are funnels (wide at the wall, narrowing over a few lengths) and steering toward a mouth just ahead pulls you onto it. Phone: floating joystick plus a hold-to-DRIFT button for the other thumb; desktop: arrows/WASD, Space drifts. Drifting (Tyler, 2026-12-21, "more like Crazy Taxi"): the cab slides sideways with sparks, a meter charges blue then orange, and letting go gives a short boost. Other red blood cells yell at you in speech bubbles while you drift and whenever you drift into a branch (+$1); their lines are in `src/data/vasc-taxi/yells.ts`. Hub icon: an original wheel with branching-artery spokes and a red-cell hub. This game is the exception to "3 options at the bottom".
- HUD Tyler asked for: destination at the very top in big green, current vessel under it in white. Keep the UI simple. Each mouth's name floats over it as you approach; GPS (glowing green mouth) only after a wrong organ or 30 s, unless set to always.

## Medical content rules

- Every fact should be one Tyler could meet on a Step 1 or Step 2 CK question.
- Anything uncertain gets flagged instead of guessed: `flag` on a Spark Runner card, `UWORLD_FLAGS` in Murmur Hero. Flags show in the game.
- Sinus Surfer rhythm cards live in `src/data/sinus-surfer/rhythms.ts`; the strip picture in each card is drawn by the game engine, and a rhythm can set `lead` (Brugada shows V1). Strip Shredder reuses these cards plus the Sinus Surfer patients; its own tag text and wrong-tag lists are in `src/data/strip-shredder/diagnoses.ts`. What a wrong drug does on the monitor (new rhythm, BP, one-line note, optional `flag`) is in `src/data/strip-shredder/consequences.ts`. Missed patients come back 2 to 3 patients later until saved, and the list carries over to the next game (`ss-review`).
- Content open for a UWorld check: the `why` lines in Sinus Surfer `flips.ts` (written from memory); Sinus Surfer treatments (reviewed 2026-12-20, calcium in digoxin toxicity flagged); Spark Runner conduction speeds, ventricular escape 20–40 vs 30–40, new LBBB/Sgarbossa, procainamide vs ibutilide for pre-excited AF; Murmur Hero MS with amyl nitrite and squatting, PDA with handgrip, ASD and innocent murmur with leg raise, VSD with squatting.

## Working loop

Ask for one change, build it, play it on a phone and desktop, get Tyler's feedback, commit. Keep PRs small and say how to play the build.
