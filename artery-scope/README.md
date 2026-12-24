# Artery scope

A standalone game: steer a scope through the arteries to the one you are told to find. No build step and no libraries. Open `index.html`.

- `arteries.js`: the artery map, facts and organs (copied from the Vasci-Taxi data, one artery per line)
- `cases.js`: patient cases and the artery each one points to
- `tree.js`: center lines, branch points, stops
- `map.js`: the figure and the artery drawing
- `scope.js`: the view inside the arteries (a distance field in one shader)
- `game.js`: orders, steering, score, sound
- `body.js`: the posed figure, packed by `tools/build_body.py` from the MakeHuman base mesh (CC0)
- `node tools/check.js` checks the data

Saves to localStorage under `as-save`. It draws only while something moves.
