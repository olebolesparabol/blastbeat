import { describe, expect, it } from 'vitest';
import { barOf, Beat, startOf } from '../../src/core/Beat';
import { FixedStep } from '../../src/core/FixedStep';
import { levelAfter, LEVELS } from '../../src/levels';
import { festival } from '../../src/levels/festival';
import { foundBefore, sectionAt, startsOf } from '../../src/levels/Level';

describe.each(LEVELS)('$name', (level) => {
  const { sections, song } = level;

  it('finds the right section for every bar, and repeats the last one', () => {
    startsOf(level).forEach((bar, i) => expect(sectionAt(level, bar).section).toBe(sections[i]));
    const last = startsOf(level).at(-1)!;
    const { bars, boss } = sections.at(-1)!;
    expect(sectionAt(level, last + bars * 2 + 3)).toMatchObject({ section: { boss }, barInSection: 3, round: 2 });
  });

  it('has a boss at the end, and nowhere else', () => {
    expect(sections.map(({ boss }) => boss !== undefined)).toEqual(sections.map((_, i) => i === sections.length - 1));
  });

  it('only has waves that fit in their section, and music for all of it', () => {
    for (const { waves, bars, name, part } of sections) {
      for (const { bar } of waves) expect(bar, name).toBeLessThan(bars);
      expect(song.parts[part]?.chords, name).toHaveLength(bars);
    }
  });

  it('introduces one kind of enemy at a time, and begins gently', () => {
    const first = new Map<string, string>();
    sections.forEach(({ waves }, i) => waves.forEach(({ enemy, bar }) => first.has(enemy) || first.set(enemy, `${i} ${bar}`)));
    expect(first.size).toBe(3);
    expect(new Set(first.values()).size).toBe(3);
    expect(sections[0].waves.every(({ calm }) => calm)).toBe(true);
  });

  it('gives you a chance to get everyone', () => {
    const everyone = new Set([...level.band, ...foundBefore(level, Infinity)]);
    expect(everyone.size).toBe(6);
  });
});

describe('the festival', () => {
  it('sends the hype man in right after a crowd', () => {
    for (const { waves } of festival.sections) {
      for (const { bar } of waves.filter(({ enemy }) => enemy === 'hype')) {
        expect(waves.some((wave) => wave.enemy === 'pop' && wave.bar === bar - 1)).toBe(true);
      }
    }
  });
});

describe('the tour', () => {
  it('goes from one level to the next, and then it is over', () => {
    expect(LEVELS.map(({ id }) => levelAfter(id)?.id ?? null)).toEqual([...LEVELS.slice(1).map(({ id }) => id), null]);
  });
});

describe('the beat', () => {
  const play = (swing: boolean) => {
    const steps: number[] = [];
    const beat = new Beat(0, swing);
    const clock = new FixedStep();
    for (const frame of [0.016, 0.004, 0.09, 0.033, 0.0069, 0.1, 0.05]) clock.advance(frame, (dt) => steps.push(...beat.advance(dt, 180)));
    return steps;
  };

  it.each([false, true])('counts every step once, however long the frames are (swing: %s)', (swing) => {
    const steps = play(swing);
    expect(steps.length).toBeGreaterThan(2);
    expect(steps).toEqual(Array.from({ length: steps.length }, (_, i) => i - 16));
    expect(barOf(steps[0])).toBe(-1);
  });

  it('swings: the beats stay where they are, and what is between them comes late', () => {
    expect([0, 4, 8, -4].map((step) => startOf(step, true))).toEqual([0, 4, 8, -4]);
    expect(startOf(2, true)).toBeCloseTo(8 / 3);
    expect(startOf(2, false)).toBe(2);
  });
});
