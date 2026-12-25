import { it } from 'vitest';
import { LEVELS } from '../../src/levels';
import { loadTuning } from '../../src/tuning';
import { play, SKILLS } from './robot';

const GAMES = 60;
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Run with `npm run robot`. Shows how hard the game is with the numbers in tuning.json. */
it('report', () => {
  for (const level of LEVELS) for (const [name, skill] of Object.entries(SKILLS)) {
    const games = Array.from({ length: GAMES }, (_, seed) => play(loadTuning(), skill, seed + 1, level));
    const won = games.filter((game) => game.won);
    const hits = level.sections.map((section) => `${section.name} ${average(games.map((game) => game.hits[section.name] ?? 0)).toFixed(1)}`);
    console.log(
      [
        `${level.name}, ${name}: won ${won.length} of ${GAMES}`,
        `  reached bar ${average(games.map(({ bar }) => bar)).toFixed(0)}, band size ${average(games.map(({ bandSize }) => bandSize)).toFixed(1)}, encores used ${average(games.map(({ encoresUsed }) => encoresUsed)).toFixed(1)}`,
        `  got the keyboard player in ${games.filter(({ hadKeys }) => hadKeys).length}, fans ${average(games.map(({ fans }) => fans)).toFixed(0)}, stars ${average(games.map(({ stars }) => stars)).toFixed(1)}, taken over before the boss ${average(games.map(({ takeover }) => takeover)).toFixed(2)}`,
        `  winning took ${won.length ? average(won.map(({ seconds }) => seconds)).toFixed(0) : '-'} s, the boss ${won.length ? average(won.map(({ bossSeconds }) => bossSeconds)).toFixed(0) : '-'} s`,
        `  hits: ${hits.join(', ')}`,
      ].join('\n'),
    );
  }
}, 170_000);
