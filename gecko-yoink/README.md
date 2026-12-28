# Gecko Yoink

One-thumb 3D arcade game. Throw the gecko overhand into a maze on the floor, then drag him home with treats stuck to him while robot vacuums chase.
Plain JS modules and three.js r170, no build step. Serve the folder and open `index.html`. A sibling of `splat-gecko/`; the shared files are copies, with changes.

- `gecko.js`: the gecko. `walk()` is the sticky step (feet stay glued, stretch, pop loose), `spin()` the tumble in the air. Skins are at `SKINS`.
- `props.js`: every object, including treats, robots, the paw and the five kinds of maze wall. `rooms.js`: floors, wallpaper and furniture.
- `game.js`: maze building, throw (`flick`, `throwHim`), drag (`maze`), robots, paw, scoring. Tuning is at the top.
- `sound.js`: all sounds and music, made in code.
- `window.yoink` lets a test script drive the game (`hold`, `step`, `throwHim`, `reset`).
