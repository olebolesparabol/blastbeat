# Lessons from Breakout, and what we do about them

| What happened | What we do now |
|---|---|
| Rules without any graphics made testing fast and changes safe | Kept: `src/core` never imports Phaser |
| All numbers in one file let Morten rebalance the game himself | Kept, and now with sliders in the game |
| Levels were data, so more levels were cheap | Kept: every level is one file in `src/levels/`, and level 2 needed no changes to the rules of level 1 |
| A robot that played thousands of games found a flaw no test could | Kept, from day one |
| That robot never missed, so nobody knew the game was too hard until Morten had tuned it | The robot now reacts late, misjudges and gets distracted, at three levels of skill |
| We planned 6 milestones and built 16, before anyone else had played it | "Finished" is written down in `DESIGN.md`. New ideas go on the "later" list |
| Features came faster than they were played | Nothing new until Morten has played and approved the last step |
| `World.ts` ended up doing everything | One file for each weapon and each enemy |
| Tuning was a global import, so two sets of numbers could not be compared | `World` gets its tuning passed in |
| Feedback was hard to give afterwards | Press F while playing, and the moment is saved with the note |
| The tasks left as coding exercises were never wanted | Morten directs, and Claude writes the code |
| The repository's format and a zip file cost time | Standard SHA-1, and commits go straight into the local folder |

**What Morten taught us that no test could:** only a small dot on the stage could be hit, as in many arcade shooters. To someone who sees a whole
band, that made no sense. Now the picture *is* the hit area.

**What the first robot run taught us here:** players won while taking more than 20 hits, because catching a fallen member was almost free.
Now they are thrown far ahead, towards the enemies.
