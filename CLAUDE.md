# Blastbeat

A side-scrolling metal shooter. Read `docs/DESIGN.md` first: it says what the game is and what "finished" means.

## Roles
- **Morten is the creative director.** He has ideas, plays, tunes and decides. He doesn't write code here, so never
  leave him coding exercises. Explain choices in terms of how the game plays.
- **Claude is the development team**, and owns code, tests and best practice. Push back when an idea would hurt the game.

## How to work here
- Start by reading new notes in `playtest/` (see below).
- One feature per commit. After each one, Morten plays before the next begins.
- Stay inside the scope in `DESIGN.md`. Other ideas go on its "later" list.
- `src/tuning.json` is Morten's. Never overwrite his values. Say it if a change needs new ones.

## Playtest notes
Morten presses F in the game. Each note is a JSON file and a screenshot in `playtest/`, with the state of the game at that moment.
When a note is dealt with, set its `status` to `done` and add a short `answer`.

## Architecture
- `src/core/`: the rules, in plain TypeScript. **Never import Phaser here.** One file per weapon and per enemy.
- `src/levels/`: one file per level: its sections, who arrives when, and the critic's words. Its tempo, power and star limits are in `tuning.json`.
- `src/song/`: the songs as data, one file each. `Song.ts` turns any of them into notes, and everyone plays from the chords.
- In a song that swings, step 3 of every beat is left out and the others are late (`startOf` in `core/Beat.ts`). Weapons, enemies and music all follow that.
- `src/audio/`: turns the song into sound. It follows the clock in `core/Beat.ts`.
- `src/scenes/`: reads input, steps the core, draws the result. No rules here. The game is drawn at 480 × 270 real pixels and blown up.
- `tools/art/`: Python that draws every picture into `public/assets`. Change the code and run `build.py`. Never edit the PNGs.
- `src/core/stageShape.ts`: where everyone stands. The rules and the pictures share it, so what you see is what gets hit.
- `src/dev/` and `tools/`: the note key and the sliders. Never part of the published game.
- Chance and tuning are passed in to `World`, so any game can be replayed from its seed.

## Phaser 4
- This is Phaser 4, not 3. Many examples online are for Phaser 3 and will not work.
- Official skills for the installed version are in `node_modules/phaser/skills/`.
  Read `phaser4-core/SKILL.md` first, then the skill for the subject at hand.

## Before every commit
- `npm test` and `npm run build` must pass.
- For anything visible, also run `npm run test:e2e` and look at the screenshots in `test-results/`.
- After changing rules or numbers, run `npm run robot` and compare how each skill level does.
