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

## License

© 2026 Morten Kristiansen. **Free to use, share and change, as long as you give credit and don't make money from it.**

There are two licenses that say the same thing, because one is made for programs and the other for art:

| What | License |
|---|---|
| **The code**: everything that isn't listed below | [PolyForm Noncommercial 1.0.0](LICENSE) |
| **The art, the music and the story**: `public/assets/`, `tools/art/`, `src/song/festivalSong.ts`, `src/song/jazzSong.ts`, `src/levels/`, `docs/`, `playtest/`, and the characters, the logo and the texts wherever they appear | [CC BY-NC 4.0](LICENSE-ART.txt) |

**How to give credit:** "Based on Blastbeat by Morten Kristiansen", with a link to this repository. Keep the license files with any copy.

**Do you want to make money with it?** Then you need a separate, paid agreement first. That goes for selling it, putting ads in it, and using
it in a product. [Open an issue](https://github.com/olebolesparabol/blastbeat/issues) and tell me what you have in mind.

Phaser and the fonts have licenses of their own, which follow the game in [third-party-licenses.txt](public/third-party-licenses.txt).
