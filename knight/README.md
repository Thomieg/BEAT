# A Knight's Bestiary (Godot 4)

A hand-drawn side-scroller for Step 1 / Step 2 CK microbiology. A villager tells you who is sick,
you follow a trail of clues, name the beast, pick your gear, then duel it with the right drug.
Every hit is labelled Strong, Fair, Weak or Blocked, with the reason.

This folder is a standalone Godot 4.6 project. The rest of the BEAT repo is the Phaser + TypeScript
web app; nothing here is part of its build.

## Run it

Open `knight/project.godot` in Godot 4.6 and press Play (F5).

Controls: A/D move, W jump, Space roll, J or click strike, K or right-click parry, F flask,
1-6 drugs (press again to change form), Q opsonize, E membrane attack complex, R antibody ward,
Esc pause. On a touchscreen, on-screen buttons appear.

Controller: left stick or d-pad move, A jump, X strike, B roll, RB parry, Y flask, LB opsonize,
LT membrane attack, RT ward, d-pad up next drug, d-pad down change form, Start pause. Hits rumble.

## What is here

| File | What it does |
| --- | --- |
| `scripts/main.gd` | Game flow (title, quest, trail, tunnels, camp, duel, bestiary page), combat rules, camera, hit-stop |
| `scripts/data.gd` | Medical content: weapons and drug forms, shields (vaccines), tabards (adjuncts), pages with clues and drug effectiveness |
| `scripts/world3d.gd` | The cave in real 3D (torchlight, shadows, fog, glow), the serpent's 3D beads and the knight's sprite in that light. The game still runs on a 2D plane; this mirrors it |
| `scripts/knight.gd` | The knight: movement, attacks, parry, roll, flask, and the ink drawing |
| `scripts/serpent.gd` | The Chain Serpent (group A strep) boss AI |
| `scripts/clue.gd`, `lens.gd` | Trail clues and the gold lens close-up |
| `scripts/hud.gd` | Boss bar, health, hotbar, spells, banners |
| `scripts/fx.gd`, `decals.gd`, `proj.gd` | Particles, floating hit words, light flashes, floor stains, projectiles |
| `scripts/layer.gd` | Parallax backgrounds (road, stones, square, forest, lair, cavern) |
| `scripts/sfx.gd` | All sound, synthesized at start (no audio files), including the heart murmur loops |
| `scripts/ink.gd` | Drawing helpers for the manuscript ink style |

The knight is drawn from Tyler's painted sprite sheet (`art/knight/`, cut with `tools/cut_sheet.py`; set `use_sprites = false` in `knight.gd` for the old ink rig). Everything else is drawn in code. Fonts are UnifrakturMaguntia and IM Fell English (SIL Open Font License, see `fonts/`).

To add a monster, add a page to `Data.PAGES` and a boss script modelled on `serpent.gd`.

## Checks

Headless play-through (prints `AUTOTEST WIN ...` and exits):

```sh
godot --headless --path knight -- --autotest          # bot with a health floor
godot --headless --path knight -- --autotest --naive  # slower bot, no health floor: a difficulty check
```

Jump to a screen while testing: `-- --skip=camp`, `--skip=fight`, `--skip=tunnels`, `--skip=win`, `--skip=clue2`.

## Web build

```sh
godot --headless --path knight --export-release "Web" build/web/index.html
```

The Web preset is single-threaded, so it runs on any static host without special headers.
`build/` is ignored by git.
