# Merge Monsters

A one-thumb physics puzzle: drop gummy monsters into a jar, two of a kind melt into the next one up. Monsters from Snork up glow when made; tap one to use its power (hop, headbutt, yawn, starlight, lava lamp, matchmaker). Whoops is a wild card that merges with anyone.

Plain JS modules and raw WebGL 2, no libraries, no build step. Serve the folder with any static server and open `index.html`.

- `monsters.js`: the nine monsters plus the wild card, the power names (size, colour, shape, eyes, mouth, name) and the code that turns shapes into meshes. Add or restyle monsters here.
- `jelly.js`: soft-disc physics, plus the ring of 40 radii per monster that squashes and wobbles, and `runPower`, which moves the jar for each power
- `gl.js`: renderer (gummy, eye, goo, glass and glow shaders)
- `game.js`: rules, faces and moods, input, effects, saving
- `sound.js`: synthesised sound and music
- `art/`: room, glass highlights and reflection map, rendered in Blender Cycles by `scene.py` (`pip install bpy pillow`, then `python scene.py OUT 1 110 bfe`). The camera in `gl.js` must match the one in `scene.py`. `room.jpg` is `back.png`; `glass.jpg` is `front.png` over black.

`window.mm` exposes `step`, `draw`, `spawn` and `manual` for tests.
