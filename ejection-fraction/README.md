# Ejection Fraction

A standalone cannon game through the arteries. You are a red blood cell, shot from cannon to cannon to the organ you are told to feed. No build step and no libraries. Open `index.html`.

- `vessels.js`: the map. Every cannon, its artery, organ, fact and patient case. Edit the medicine here.
- `engine.js`: cannons, shots, obstacles, orders and score. No drawing, so it also runs in Node.
- `draw.js`, `sound.js`, `main.js`: canvas, generated audio, menus and input
- `node tools/check.js`: checks the map, then a bot delivers to every organ and flies every vessel
- `node tools/crossings.js`: lists vessels that cross without joining

Saves to localStorage under `ef-save`.
