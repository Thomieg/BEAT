# Wall Stress

A standalone resource game about how the heart remodels. Every beat makes ATP. Tap a ventricle wall to stack sarcomeres in parallel (thicker), pull it to add them in series (wider), and hold off HFpEF, HFrEF, aneurysm, mural thrombus and Eisenmenger syndrome. No build step and no libraries. Open `index.html`.

- `data.js`: cases, problems, shop, habits, endings. Edit the medicine and the words here.
- `engine.js`: the heart as numbers (Laplace stress, EF, filling pressure, oxygen, shunt). Runs in Node too. Game-tuned, not clinical.
- `draw.js`, `sound.js`, `main.js`: canvas, generated audio, input and panels
- `node tools/check.js`: idle, casual and good bots play every case. `node tools/check.js pressure casual` also prints a trace.

Saves to localStorage under `wall-stress-save`.
