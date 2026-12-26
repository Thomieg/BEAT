# Surfer Up

An endless 3D game made from Tyler's Surfer Up video: a penguin on a saucer slides over wet rooftops, a snow farm and an acid castle. Not a medical game.

Play it by serving this folder (`npx serve surfer-up`) and opening `index.html`. No build step.

- `worlds.js`: the three worlds, the set pieces in each one, and the shared kitchen, toilet and pipe rooms. Add a level by adding a function to a world's `chunks` and its name to `order`.
- `build.js`: materials (including the wet-floor mirror), models, and the builder that worlds.js uses.
- `tex.js`: all textures, skies and saucer designs, painted in code.
- `game.js`: movement, camera, trail, scoring, menus, controls.
- `sound.js`: synthesized effects and the surf-rock loop.
- `three.module.min.js`: three.js r170 (MIT).
