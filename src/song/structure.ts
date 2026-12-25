import type { Member } from '../core/types';

export type PartName = 'intro' | 'verse' | 'chorus' | 'breakdown' | 'solo' | 'finale';

/** Enemies that arrive on the first beat of a bar, counted from the start of the section. */
export interface Wave {
  bar: number;
  enemy: 'pop' | 'jazz';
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
  boss?: boolean;
  waves: readonly Wave[];
}

/** The level is the song. To change the level, move things around in here. */
export const SECTIONS: readonly Section[] = [
  {
    name: 'Intro',
    part: 'intro',
    bars: 8,
    unlocks: ['rhythm'],
    waves: [
      { bar: 1, enemy: 'pop', count: 4, shape: 'line', calm: true },
      { bar: 4, enemy: 'pop', count: 5, shape: 'arrow', calm: true },
    ],
  },
  {
    name: 'Verse',
    part: 'verse',
    bars: 16,
    unlocks: ['bass', 'lead'],
    waves: [
      { bar: 0, enemy: 'pop', count: 5, shape: 'line' },
      { bar: 3, enemy: 'pop', count: 6, shape: 'block' },
      { bar: 6, enemy: 'pop', count: 7, shape: 'arrow' },
      { bar: 9, enemy: 'pop', count: 6, shape: 'line' },
      { bar: 12, enemy: 'pop', count: 9, shape: 'block' },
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
      { bar: 4, enemy: 'pop', count: 9, shape: 'block' },
      { bar: 6, enemy: 'pop', count: 7, shape: 'arrow' },
    ],
  },
  {
    name: 'Second verse',
    part: 'verse',
    bars: 16,
    waves: [
      { bar: 0, enemy: 'jazz', count: 1 },
      { bar: 2, enemy: 'pop', count: 6, shape: 'block' },
      { bar: 6, enemy: 'pop', count: 7, shape: 'line' },
      { bar: 8, enemy: 'jazz', count: 2 },
      { bar: 10, enemy: 'pop', count: 9, shape: 'arrow' },
      { bar: 13, enemy: 'pop', count: 9, shape: 'block' },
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
      { bar: 5, enemy: 'pop', count: 12, shape: 'block' },
    ],
  },
  { name: 'Breakdown', part: 'breakdown', bars: 8, waves: [{ bar: 0, enemy: 'jazz', count: 3 }] },
  {
    name: 'Solo',
    part: 'solo',
    bars: 16,
    waves: [
      { bar: 0, enemy: 'pop', count: 12, shape: 'block' },
      { bar: 2, enemy: 'pop', count: 9, shape: 'arrow' },
      { bar: 4, enemy: 'jazz', count: 2 },
      { bar: 6, enemy: 'pop', count: 9, shape: 'line' },
      { bar: 8, enemy: 'pop', count: 12, shape: 'block' },
      { bar: 10, enemy: 'pop', count: 9, shape: 'arrow' },
      { bar: 12, enemy: 'jazz', count: 1 },
      { bar: 13, enemy: 'pop', count: 12, shape: 'block' },
    ],
  },
  // The last section repeats until the reviewer gives in.
  {
    name: 'The reviewer',
    part: 'finale',
    bars: 16,
    boss: true,
    waves: [
      { bar: 6, enemy: 'pop', count: 5, shape: 'line' },
      { bar: 14, enemy: 'pop', count: 7, shape: 'arrow' },
    ],
  },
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
