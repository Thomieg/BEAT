# Hungry Little Void

A one-thumb 3D phone game. You are a small hole that eats a pea, then the picnic, then the garden, and so on up to the universe, which turns out to be a crumb on a bigger picnic.

Plain JS modules and three.js r170, no build step. Serve the folder with any static server and open `index.html`.

- `game.js`: loop, steering, spawning, eating, powers, rival, transitions, HUD, menus, saving
- `props.js`: every edible thing, modelled from simple shapes
- `worlds.js`: world list, ground shader, the warp that swallows a world
- `data.js`: powers, fusions, permanent upgrades, skins, goals
- `sound.js`: synthesised sound effects and music

`window.hungryVoid` exposes `step`, `draw` and `IN` so a bot can play it headless. Pacing knobs: `GROW` and the hunger line in `step()`.
