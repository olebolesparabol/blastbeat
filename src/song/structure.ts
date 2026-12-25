import type { Member } from '../core/types';

export type PartName = 'intro' | 'verse' | 'chorus' | 'breakdown' | 'solo' | 'finale';

export type BossKind = 'dj' | 'reviewer';

/** Enemies that arrive on the first beat of a bar, counted from the start of the section. */
export interface Wave {
  bar: number;
  enemy: 'pop' | 'sub' | 'hype' | 'jazz';
  count: number;
  /** Pop only. `calm` fans don't shoot. */
  shape?: 'line' | 'arrow' | 'block';
  calm?: boolean;
}

export interface Section {
  name: string;
  /** Which music it plays. */
  part: PartName;
  bars: number;
  /** From here on, these members can be found, one at a time. */
  unlocks?: readonly Member[];
  boss?: BossKind;
  waves: readonly Wave[];
}

/** Level 1: the festival. The level is the song. To change the level, move things around in here. */
export const LEVEL_NAME = 'The festival';
export const SECTIONS: readonly Section[] = [
  {
    name: 'Intro',
    part: 'intro',
    bars: 8,
    unlocks: ['bass'],
    waves: [
      { bar: 1, enemy: 'pop', count: 4, shape: 'line', calm: true },
      { bar: 4, enemy: 'pop', count: 5, shape: 'arrow', calm: true },
    ],
  },
  {
    name: 'Verse',
    part: 'verse',
    bars: 16,
    unlocks: ['rhythm', 'lead'],
    waves: [
      { bar: 0, enemy: 'pop', count: 5, shape: 'line' },
      { bar: 3, enemy: 'pop', count: 6, shape: 'block' },
      { bar: 7, enemy: 'sub', count: 1 },
      { bar: 9, enemy: 'pop', count: 6, shape: 'arrow' },
      { bar: 12, enemy: 'pop', count: 8, shape: 'block' },
    ],
  },
  {
    name: 'Chorus',
    part: 'chorus',
    bars: 8,
    unlocks: ['vocals'],
    waves: [
      { bar: 0, enemy: 'pop', count: 9, shape: 'arrow' },
      { bar: 2, enemy: 'pop', count: 7, shape: 'line' },
      { bar: 4, enemy: 'sub', count: 1 },
      { bar: 5, enemy: 'pop', count: 9, shape: 'block' },
    ],
  },
  {
    name: 'Second verse',
    part: 'verse',
    bars: 16,
    waves: [
      { bar: 1, enemy: 'pop', count: 6, shape: 'block' },
      { bar: 2, enemy: 'hype', count: 1 }, // Always a bar after a crowd, so he has someone to hide behind.
      { bar: 5, enemy: 'pop', count: 6, shape: 'line' },
      { bar: 8, enemy: 'sub', count: 2 },
      { bar: 11, enemy: 'pop', count: 7, shape: 'arrow' },
      { bar: 12, enemy: 'hype', count: 1 },
    ],
  },
  {
    name: 'Second chorus',
    part: 'chorus',
    bars: 8,
    unlocks: ['keys'],
    waves: [
      { bar: 0, enemy: 'pop', count: 9, shape: 'arrow' },
      { bar: 1, enemy: 'pop', count: 9, shape: 'block' },
      { bar: 3, enemy: 'pop', count: 9, shape: 'line' },
      { bar: 5, enemy: 'pop', count: 9, shape: 'block' },
    ],
  },
  { name: 'Breakdown', part: 'breakdown', bars: 8, waves: [{ bar: 0, enemy: 'sub', count: 3 }] },
  {
    name: 'Solo',
    part: 'solo',
    bars: 16,
    waves: [
      { bar: 0, enemy: 'pop', count: 12, shape: 'block' },
      { bar: 3, enemy: 'pop', count: 9, shape: 'arrow' },
      { bar: 4, enemy: 'hype', count: 1 },
      { bar: 6, enemy: 'sub', count: 1 },
      { bar: 7, enemy: 'pop', count: 9, shape: 'line' },
      { bar: 11, enemy: 'pop', count: 9, shape: 'arrow' },
      { bar: 12, enemy: 'hype', count: 1 },
      { bar: 13, enemy: 'pop', count: 12, shape: 'block' },
    ],
  },
  // The last section repeats until the boss gives in. He brings his own fans.
  { name: 'The DJ', part: 'finale', bars: 16, boss: 'dj', waves: [] },
];

/** Where a bar of the song belongs. */
export function sectionAt(bar: number): { section: Section; barInSection: number; round: number } {
  let start = 0;
  for (const section of SECTIONS) {
    const isLast = section === SECTIONS[SECTIONS.length - 1];
    if (bar < start + section.bars || isLast) {
      const bars = bar - start;
      return { section, barInSection: bars % section.bars, round: Math.floor(bars / section.bars) };
    }
    start += section.bars;
  }
  throw new Error('The song has no sections');
}

/** The first bar of each section, for jumping around while testing. */
export const SECTION_STARTS: readonly number[] = SECTIONS.map((_, i) =>
  SECTIONS.slice(0, i).reduce((bars, section) => bars + section.bars, 0),
);
