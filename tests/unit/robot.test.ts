import { describe, expect, it } from 'vitest';
import { loadTuning } from '../../src/tuning';
import { play, SKILLS } from '../robot/robot';

const winsOf = (skill: keyof typeof SKILLS) =>
  Array.from({ length: 8 }, (_, seed) => play(loadTuning(), SKILLS[skill], seed + 1)).filter(({ won }) => won).length;

/** Wide limits on purpose, so there is room to tune. `npm run robot` gives the full picture. */
describe('difficulty', () => {
  it('lets a good player win most of the time', () => {
    expect(winsOf('good')).toBeGreaterThanOrEqual(4);
  }, 60_000);

  it('plays out the same way every time for the same seed', () => {
    const once = () => play(loadTuning(), SKILLS.average, 7);
    expect(once()).toEqual(once());
  }, 60_000);

  it('is over quickly for someone who does nothing', () => {
    const asleep = { reaction: 99, error: 0, distracted: 1 };
    expect(play(loadTuning(), asleep, 1).won).toBe(false);
  }, 60_000);
});
