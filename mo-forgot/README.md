# Mo Forgot!

A memory game for children aged 4 to 8. Mo is a clay mammoth who forgets everything, so the child does the remembering. Plain canvas and Web Audio, no libraries, no build: serve the folder and open `index.html`.

- `main.js` home, the day's path, hats, friends page, grown-ups page (press and hold the gear)
- `games.js` the rounds: hide, snack, song, sneak, egg, visit, bed. `ask()` is the shared question with hints
- `data.js` friends and what they love, difficulty tables, level changes, spacing of visits, saving
- `engine.js` sprites, tweens, taps, layout. `sound.js` voice playback, effects, singing, tune
- `lines.js`, `atlas.js` are written by `art/voice.py` and `art/pack.py`

Art: `pip install bpy pillow`, then `art/mo.py DIR`, `art/sprites.py DIR`, `art/scenes.py DIR` render with Blender, and `art/pack.py DIR img` packs. The logo needs the Titan One font (path in sprites.py).
Voice: `pip install kokoro-onnx soundfile`, model files from the kokoro-onnx GitHub release, then `art/voice.py MODELDIR voice`.
Testing: `node art/bot.cjs URL 390x800 5 day 0.2 out 4` plays a day with 20% wrong taps and takes screenshots.
