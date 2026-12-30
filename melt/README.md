# Hot Pan

A small toy, separate from the games: jelly monsters from Jar of Weirdos (original look) on a hot pan, to find a good melting animation. Plain JavaScript and WebGL2, no build step: serve the folder and open `index.html`.

- `sim.js`: the jelly. About 100 particles per big monster. Cold ones spring back to their own shape; hot ones run like syrup. Two cold monsters lie loosely together, so hot jelly finds its way through the crack; pressed together, the crack is shut (`TG`, `gap`, `shut` in `K`). Eyes and mouths ride on the jelly and drift apart when it melts. Cooling pulls everybody back together.
- `render.js`: turns the particles into smooth jelly: position on the monster and thickness per pixel, blended from its own shape to a flat pool, lit by the original gummy shader (`gummy.js`, `monsters.js`, copied from `../merge-monsters`).
- `main.js`: knob, taps, drags, press, faces, steam. `sound.js`: made in code.
- `art/`: rendered in Blender by `art/scene.py` (`python scene.py OUT 1 90 bhfelk`); `back` was then graded a little cooler.

Knobs to play with are in `K` at the top of the fluid part of `sim.js`: `mu` thickness, `coh` stickiness, `churn` lava-lamp swirl.
