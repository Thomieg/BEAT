# BEAT: rules for every session

BEAT is a set of fast arcade games that teach USMLE Step 1 and Step 2 CK. The player is Tyler, a med student, and players like him. Right now the focus is **the heart only**: new games stay on cardio until Tyler says otherwise.

## Stack and layout

- Vite + TypeScript, plain Canvas 2D and DOM. No game engine yet: the current games are canvas-and-HTML quizzes with hand-tuned feel, and a port to Phaser would mean rewriting them. Reach for Phaser for a new game that needs sprites, physics, tilemaps or a camera (the knight game, for example).
- One page per game: `sinus-surfer/`, `strip-shredder/`, `spark-runner/`, `murmur-hero/`, `vasc-taxi/`, and the menu at `index.html`. Each page loads `src/games/<id>/game.ts` and `style.css`.
- `src/shared/ecg.ts` is the one ECG engine (rhythm shapes, beat model, still strips for cards) and `src/shared/rider.ts` is the snowboarder. Sinus Surfer and Strip Shredder both use them, so a strip fix lands in both games.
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
- Art is original. Never copy Sketchy, Boards and Beyond, or any other product's characters or look.
- US spelling ("practice", "color", "hemolysis").

## Controls (same in every game)

- Answers: keys **1 / 2 / 3** or tap/click the option. Always exactly 3 options at the bottom. Exception: Strip Shredder, where the 3 options are tags you ride into.
- **P** or **Esc** pauses. Tapping the main strip or stage pauses too, except where it is a game action (below).
- **M** toggles sound. Sound is synthesized with Web Audio. If Tyler uploads real CC0 clips, add them as separate audio files.
- Sinus Surfer: during play **Space** only controls the snowboarder: tap to jump, hold to float (nose grab). Tapping or holding the strip does the same on a phone.
- Strip Shredder: the whole screen is the strip. Tap/Space = jump, tap in the air = boost, hold = float. Tags come in 3 lanes (on the line, one jump, jump + boost or float). Diagnosis tags first, then the patient's story and drug tags; the right drug converts the strip to the next patient. Wrong tag or a missed right one costs a life. Pause is the on-screen button, P or Esc.

## Feel rules (Tyler asked for each of these, keep them)

- **Endless, like Magic Tiles or the Chrome dino game.** 3 lives, a timer that shrinks as saves rise, tiers that unlock with saves.
- **Never pause the game on a miss.** A miss writes a short note to the log under the controls ("**Drug** doesn't work for X. Why. Use **Y**"). Tapping a bold term opens a bottom-sheet card.
- **Never cover the strip on a save.** A save turns the trace into a small rainbow wave and speeds the strip up.
- **3 in a row** = the big rainbow (3 strands, glowing border, "N in a row!" banner, about 2.8 s, whee sound). In Sinus Surfer a stick-figure snowboarder rides one smoothed solid-blue line with spring-follow and launches off QRS ramps: tap = jump, tap in the air = spin and BIG AIR ×N, hold = HANG TIME float. Style points show on game over.
- **Flowy and smooth.** No hit-stop, no freeze frames, no ride extensions: Tyler rejected all three.
- Every game must work on an iPhone and on desktop. Test both (for example iPhone 13 and 1280×860 in Playwright).
- Settings and best scores live in localStorage under each game's own prefix: `rr-` (Sinus Surfer, kept from its old name Rhythm Rescue), `sr-` (Spark Runner), `mh-` (Murmur Hero), `ss-` (Strip Shredder), `vt-` (Vasc Taxi). Don't rename them or players lose their scores.

## Vasc Taxi (3D)

- The one 3D game: three.js (`npm i three`), not Canvas 2D. Tyler asked for it to be 3D, third person, whole-body vasculature (an exception to the heart-only focus).
- Road map: `src/data/vasc-taxi/arteries.ts` (each artery's junctions as `[left, middle, right]` lanes), `veins.ts` (`into` + two `decoys` for each MERGE sign), `organs.ts` (drop-offs, tier, first draining vein). `tests/vasc-taxi.test.ts` checks every organ is reachable from the aortic valve and drains back to the right atrium.
- Route logic (no rendering) is in `src/games/vasc-taxi/route.ts`; `game.ts` builds the tunnels one junction ahead.
- Tyler asked for Crazy Taxi-style driving (2026-12-20): free steering, not picking options. Phone: floating joystick anywhere on the road (x steers, up gas, down brake). Desktop: arrows/WASD, Space or Shift drifts. Walls bounce you with a speed loss. The tunnel mouth you drive into at a fork is the answer (nearest open lane). This game is the exception to "3 options at the bottom".
- HUD Tyler asked for: destination at the very top in big green, current vessel under it in white. Keep the UI simple.
- Forks (Tyler, 2026-12-21): no wall or lanes to line up in. The vessel swells and ends in 2–3 round tube openings with glowing rims (a red X on a closed one), and each tube's name floats above it as a label that fades in as you drive closer.

## Medical content rules

- Every fact should be one Tyler could meet on a Step 1 or Step 2 CK question.
- Anything uncertain gets flagged instead of guessed: `flag` on a Spark Runner card, `UWORLD_FLAGS` in Murmur Hero. Flags show in the game.
- Sinus Surfer rhythm cards live in `src/data/sinus-surfer/rhythms.ts`; the strip picture in each card is drawn by the game engine, and a rhythm can set `lead` (Brugada shows V1). Strip Shredder reuses these cards plus the Sinus Surfer patients; its own tag text and wrong-tag lists are in `src/data/strip-shredder/diagnoses.ts`.
- Content open for a UWorld check: Sinus Surfer treatments (reviewed 2026-12-20, calcium in digoxin toxicity flagged); Spark Runner conduction speeds, ventricular escape 20–40 vs 30–40, new LBBB/Sgarbossa, procainamide vs ibutilide for pre-excited AF; Murmur Hero MS with amyl nitrite and squatting, PDA with handgrip, ASD and innocent murmur with leg raise, VSD with squatting.

## Working loop

Ask for one change, build it, play it on a phone and desktop, get Tyler's feedback, commit. Keep PRs small and say how to play the build.
