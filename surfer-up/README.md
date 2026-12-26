# Surfer Up

An endless 3D game made from Tyler's Surfer Up video: a penguin on a saucer slides over wet rooftops, a snow farm and an acid castle. Not a medical game.

Play it by serving this folder (`npx serve surfer-up`) and opening `index.html`. No build step.

- `worlds.js`: the three worlds, the set pieces in each one, and the shared kitchen, toilet and pipe rooms. Add a level by adding a function to a world's `chunks` and its name to `order`.
- `build.js`: materials (including the wet-floor mirror), models, and the builder that worlds.js uses.
- `tex.js`: all textures, skies and saucer designs, painted in code.
- `game.js`: movement, camera, trail, scoring, menus, controls.
- `sound.js`: synthesized effects and the surf-rock loop.
- `three.module.min.js`: three.js r170 (MIT).

## Gut Run and Kidney Run

Two study runs on the same engine. One patient per lap: surf the organ, spot the finding, dive into one of three toilets for the diagnosis, then steer into one of three pills for the treatment.

- `gut.js` and `kid.js` build each segment. `b.cs.find` (from the patient) decides which lesion is drawn.
- `cases.js` and `kidcases.js` hold all the medicine: patients, clues, answers, explanations. `dx[0]` and `rx[0]` are correct; the game shuffles them. **Written from memory. Check every line against UWorld.**
- A wrong diagnosis costs one saucer and never stops the ride. A right one wins one back. A wrong treatment only drops the combo. Missed patients come back after two others and carry over between games.
- Fish, tricks and full loops fill the bar for a rainbow rush. Tap as a wave lifts you to catch it.
- Tubes are round. The sim runs on a flat strip (x = metres around the wall, y = height off it) and `bent()` / `rollUp()` in `game.js` roll it into a tube, so you can ride the ceiling. Set `b.round` through `tube()` in `gut.js`. Keep x free to grow past one lap; compare positions with `off()` or `turn()`.
- The first run teaches one thing at a time (`TIPS` in `game.js`).
- Keys 1, 2, 3 (or the buttons) steer to an answer.
