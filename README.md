# Blastbeat

A side-scrolling shooter where a metal band is your ship, your weapons, your health bar and your soundtrack.
Made with Phaser 4, TypeScript and Vite. Early days: everything is still grey boxes.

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

## Test

```bash
npm test                          # the rules, without a browser
npm run robot                     # how hard is it? Three robots play 60 games each
npx playwright install chromium   # once
npm run test:e2e                  # plays the game in a real browser
```
