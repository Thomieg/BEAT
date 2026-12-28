# Jar of Weirdos

(First called Merge Monsters. The folder and the `merge-monsters` save key keep the old name so saved games carry over.)

A one-thumb physics puzzle: drop gummy monsters into a jar, two of a kind melt into the next one up. Monsters from Snork up glow when made; tap one to use its power (hop, headbutt, yawn, starlight, lava lamp, matchmaker). Two jars: classic (nine sizes) and XXL (twelve, with Splosh, Rumble and Goldwin), each with its own best score and saved game. Specials break the rules: Whoops merges with anyone, Fizzbang blows up, Gulp eats small neighbours, Boogie makes everyone dance, Twizz puts the jar on a spin cycle. The daily jar (`twist`, `rollDaily`) gives everyone the same row of monsters and one of seven twists. Achievements (`GOALS` in `extras.js`, tracked by `track`) all count at once, earn stars that unlock room lights, and two of them unlock the XXL jar (60 merges in one jar) and the Playground (12 monsters found). Saves from before that rule keep both open. Changes of room, jar and light always melt (`snap`, `melt`, `ease`), and shinies (1 in 60) pass their shine on when they merge.

Playground (button on the title once unlocked): drag any monster from the shelf row (only shown here) into either jar. No score, no game over, powers recharge, a Shiny switch, and nothing is written to best scores, saved games or discoveries (`free` in `game.js`).

Test Levels (button at the top left of the menu): puzzles listed in `levels.js`, each a few rules (how many it takes to melt, a fixed tray of monsters, who starts in the jar, which monster wins, frozen or sleeping monsters, orders, an egg, one drop only; the header of the file explains each). Monsters that start in the jar have no ability and look sleepy; every monster dropped or merged has it. Tapping the title shows the rules again. Boards that lean, slide, turn or break (`planks` on a level) are solid in `jelly.js` and drawn by `PLANKF` in `gl.js`; their card pictures come from `art/boards.cjs` and `art/boards.py`. Players rate and comment on the list page, and the button under it copies everything as text. Nothing in them counts towards scores, the book or achievements (`lv` in `game.js`). `art/paper.webp` is made by `art/paper.py`; `art/opal.webp` was cut out like `pals.webp`. The other card pictures (`art/lv-*.webp`) come from `node art/levels.cjs FOLDER`, then `python art/levels.py FOLDER`. The odd jars are entries in `MODES` (`monsters.js`: skinny, lean, shelf), with their pictures in `art/skinny/`, `art/lean/` and `art/shelf/`.

Plain JS modules and raw WebGL 2, no libraries, no build step. Serve the folder with any static server and open `index.html`.

- `monsters.js`: `MODES` (the two jars), `LADDER` (merge order per jar), the monsters and specials, the power names (size, colour, shape, eyes, mouth, name) and the code that turns shapes into meshes. Add or restyle monsters here.
- `jelly.js`: soft-disc physics, plus the ring of 40 radii per monster that squashes and wobbles, and `runPower`, which moves the jar for each power
- `gl.js`: renderer (gummy, eye, goo, glass and glow shaders; every look gets its own small shader, built in the background, which is what keeps phones smooth)
- `plasma.js`: builds the ribbons of light for Rumble's plasma globe; `gl.js` draws them.
- `game.js`: rules, `specials()`, menu, faces and moods, input, effects, saving
- `extras.js`: monster bios, daily twists, achievements, room lights and the share picture
- `phone.js`: vibration and handing over the picture. iPhone Safari has no web vibration, so a native app should set `window.nativeBuzz(ms)`.
- `sound.js`: synthesised sound and music
- `art/`: room, glass highlights and reflection map, rendered in Blender Cycles by `scene.py` (`pip install bpy pillow`, then `python scene.py OUT 1 110 bfe`). The camera in `gl.js` must match the one in `scene.py`. `room.jpg` is `back.png`; `glass.jpg` is `front.png` over black. `art/xxl/` is the same for the XXL jar: add `xxl` as the last argument, and `skinny`, `lean`, `shelf` or `crates` for the test levels' jars (shelf and crates are also solid for the monsters: `blocks` in `monsters.js`). `python art/room.py OUT art/lean` turns a render into `room.jpg` and `glass.jpg`; all three share the first jar's `env.png`.

`window.mm` exposes `step`, `draw`, `spawn` and `manual` for tests.
- The title: `art/logo.py` renders "Weirdos" as gummies, each letter one of the monsters (W Fizzbang, E Bobo, I Zizi, R Snork, D Twizz, O Mumble, S Whoops); `art/logo-glass.py` renders "Jar of" from the jar's glass in the jar's room (`scene.py`). Run both into the same folder at the same width (1300), then `art/logo-pack.py` packs them into `logo.webp` (one sprite per letter), `logo-shade.webp` and `logo-all.webp` (loading screen, share picture) and writes their places into `index.html`. Font: Titan One
- `art/splat.webp`: the goo behind the cog menu, `python art/splat.py splat.png 1000 80`, then saved as webp. The front edge of the table in both `room.jpg` files was stretched down to the bottom row, so tall phones never see past it.
- `art/buttons.py`: Blender script for the book and trophy buttons on the menu (`art/book.webp`, `art/trophy.webp`).
- `art/pals.webp`: the monsters on the menu buttons, cut out of the running game by `art/pals.cjs OUTDIR` (each is drawn on a black and a bright room, the difference gives the transparency)

## Website
https://thomieg.github.io/JoM/ is served from the `JoM` repository, which holds a copy of the files the page needs. `app.webmanifest` and `art/icon-*.png` (made by `art/icon.py`) let players add it to the home screen, which is how an iPhone shows it full screen. The Full and Reset buttons appear only there. Copy files over with `./ship.sh PATH_TO_JoM`, which also writes `version.json`: phones keep old files for ten minutes, so the page checks that number on every start and fetches the new files itself.
