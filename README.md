# Blastbeat

A side-scrolling shooter where a metal band is your ship, your weapons, your health bar and your soundtrack.
Made with Phaser 4, TypeScript and Vite.

[The design](docs/DESIGN.md) · [What we learned from the last game](docs/LESSONS.md)

## Play

You need Node.js 22 or later.

```bash
npm install
npm run dev
```

| | Mouse | Keyboard |
|---|---|---|
| Move | Point | Arrows or WASD |
| Play (shoot) | Hold the left button | Hold Space |
| Scream | Right button | Shift |
| Pause, mute | | P, M |
| Leave a note, tuning sliders | | F, T |

## Tune it

Press T while playing. Sliders change the game at once, and Save writes them to `src/tuning.json`. "Jump to…" takes you to any part of
the song. Who arrives when is in `src/levels/`, one file for each level.

## Change the art

Every picture is drawn by code in `tools/art`. After a change, run this (it needs Python):

```bash
pip install pillow
python tools/art/build.py
```

The fonts are [Jacquard 12](https://fonts.google.com/specimen/Jacquard+12) and [Jersey 10](https://fonts.google.com/specimen/Jersey+10), both under the SIL Open Font License.

## Test

```bash
npm test                          # the rules, without a browser
npm run robot                     # how hard is it? Three robots play 60 games each
npx playwright install chromium   # once
npm run test:e2e                  # plays the game in a real browser
```
