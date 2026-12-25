# BEAT

Fast arcade games for USMLE Step 1 and Step 2 CK, starting with the heart.

| Game | Teaches |
| --- | --- |
| **Sinus Surfer** | Antiarrhythmics and rescue drugs: read the strip, pick the drug or shock |
| **Strip Shredder** | Surf the ECG: ride into the right diagnosis tag, then the right drug |
| **Spark Runner** | Conduction and heart blocks: ride the impulse, call the rhythm, block or next step |
| **Murmur Hero** | Murmurs and bedside maneuvers: louder or softer, name it, where it's loudest |

Play: keys 1, 2, 3 or tap. P or Esc pauses. On a phone, "Add to Home Screen" installs BEAT as an app that works offline.

## Editing the medicine

All medical content is in plain data files, separate from the game code:

- `src/data/sinus-surfer/drugs.ts` and `patients.ts`
- `src/data/sinus-surfer/flips.ts` ("which strip is this drug for?" rounds)
- `src/data/strip-shredder/diagnoses.ts` (tag text and wrong tags per rhythm)
- `src/data/spark-runner/cards.ts` and `scenarios.ts`
- `src/data/murmur-hero/murmurs.ts` and `maneuvers.ts`

Change the text, then run `npm test` to check nothing broke (missing drugs, broken card links and so on).

## Develop

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # content checks
npm run build    # type check + build into dist/
```

Design and feel rules are in [CLAUDE.md](CLAUDE.md).

## Deploy

Pushing to `main` builds the app and publishes it to GitHub Pages (`.github/workflows/deploy.yml`). One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
