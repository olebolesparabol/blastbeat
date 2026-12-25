import { describe, expect, it } from 'vitest';
import { barOf, Beat } from '../../src/core/Beat';
import { FixedStep } from '../../src/core/FixedStep';
import { SECTION_STARTS, SECTIONS, sectionAt } from '../../src/song/structure';

describe('the song', () => {
  it('finds the right section for every bar, and repeats the last one', () => {
    expect(sectionAt(0)).toMatchObject({ section: { name: 'Intro' }, barInSection: 0 });
    SECTION_STARTS.forEach((bar, i) => expect(sectionAt(bar).section).toBe(SECTIONS[i]));
    const last = SECTION_STARTS.at(-1)!;
    expect(sectionAt(last + 35)).toMatchObject({ section: { boss: 'dj' }, barInSection: 3, round: 2 });
  });

  it('only has waves that fit in their section', () => {
    for (const { waves, bars, name } of SECTIONS) for (const { bar } of waves) expect(bar, name).toBeLessThan(bars);
  });

  it('introduces nothing dangerous before the band has a second member', () => {
    expect(SECTIONS[0].waves.every(({ calm }) => calm)).toBe(true);
  });

  it('introduces one kind of enemy at a time', () => {
    const first = new Map<string, string>();
    SECTIONS.forEach(({ waves }, i) => waves.forEach(({ enemy, bar }) => first.has(enemy) || first.set(enemy, `${i} ${bar}`)));
    expect([...first.keys()]).toEqual(['pop', 'sub', 'hype']);
    expect(new Set(first.values()).size).toBe(3);
  });

  it('sends the hype man in right after a crowd', () => {
    for (const { waves } of SECTIONS) {
      for (const { bar } of waves.filter(({ enemy }) => enemy === 'hype')) {
        expect(waves.some((wave) => wave.enemy === 'pop' && wave.bar === bar - 1)).toBe(true);
      }
    }
  });

  it('counts every step once, however long the frames are', () => {
    const steps: number[] = [];
    const beat = new Beat(0);
    const clock = new FixedStep();
    for (const frame of [0.016, 0.004, 0.09, 0.033, 0.0069, 0.1, 0.05]) {
      clock.advance(frame, (dt) => steps.push(...beat.advance(dt, 180)));
    }
    expect(steps).toEqual(Array.from({ length: steps.length }, (_, i) => i - 16));
    expect(barOf(steps[0])).toBe(-1);
  });
});
