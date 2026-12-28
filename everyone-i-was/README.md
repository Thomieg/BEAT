# Everyone I Was

A story puzzle game (three.js r170, no build step). Serve the folder and open index.html.

- `engine.js` the rules, no drawing. `levels.js` the rooms. `story.js` every word. `draw.js` the 3D. `sound.js` the audio. `main.js` the flow and input.
- `solutions.js` is written by `node tools/check.js write`, which also proves each room is solvable and needs every self it allows. Run it after changing a room.
- `node tools/play.cjs 390 844 0 7 /tmp/out` plays rooms 0 to 7 in a real browser and saves pictures (needs Playwright).
- `tools/gen.js` and `tools/genall.js` search for new rooms.
