# Splat Gecko

One-thumb 3D arcade game. Pull the gecko like a rubber slingshot, let go, splat, and climb the house ahead of the vacuum.
Plain JS modules and three.js r170, no build step. Serve the folder and open `index.html`.

- `gecko.js`: the gecko. Mesh grown from a distance field at load, 11 spring bones, legs laid along curves in the vertex shader. Skins are at `SKINS`.
- `props.js`: every object, merged into one mesh each. `rooms.js`: the seven rooms and what hangs in them.
- `game.js`: flinging, rooms, bugs, cat, vacuum, camera. Tuning is at the top; the vacuum's speed is in `stepVac`, fling power in `flight`.
- `sound.js`: all sounds and music, made in code.
- `window.splat` lets a test script drive the game (`hold`, `step`, `fling`, `reset`).
