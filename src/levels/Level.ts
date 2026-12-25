import type { Member } from '../core/types';
import type { Song } from '../song/Song';

/** Also the name of the level's own numbers in tuning.json. */
export type LevelId = 'festival' | 'jazzClub';

export type BossKind = 'dj' | 'bandleader' | 'reviewer';

/** Enemies that arrive on the first beat of a bar, counted from the start of the section. */
export interface Wave {
  bar: number;
  enemy: 'pop' | 'sub' | 'hype' | 'kitten' | 'bear' | 'crooner';
  count: number;
  /** How a crowd stands. */
  shape?: 'line' | 'arrow' | 'block';
  /** A crowd that doesn't shoot. */
  calm?: boolean;
}

export interface Section {
  name: string;
  /** Shown below the name. */
  tip?: string;
  /** Which part of the song it plays. */
  part: string;
  bars: number;
  /** How hard the storm blows. 1 is normal. */
  wildness: number;
  /** From here on, these members can be found, one at a time. */
  unlocks?: readonly Member[];
  /** The lead guitar's big moment: the solo charges twice as fast. */
  solo?: boolean;
  boss?: BossKind;
  waves: readonly Wave[];
}

/** A level is a song, a place, and the people in it. */
export interface Level {
  id: LevelId;
  name: string;
  /** Who is on the stage if you begin with this level. */
  band: readonly Member[];
  /** The last one has the boss, and repeats until he gives in. */
  sections: readonly Section[];
  song: Song;
  /** What the critic writes, by the number of stars. */
  quotes: Record<1 | 2 | 3 | 4, string>;
}

/** The first bar of each section. */
export const startsOf = ({ sections }: Level): number[] =>
  sections.map((_, i) => sections.slice(0, i).reduce((bars, section) => bars + section.bars, 0));

/** Where a bar of the song belongs. */
export function sectionAt({ sections }: Level, bar: number): { section: Section; barInSection: number; round: number } {
  let start = 0;
  for (const section of sections) {
    const isLast = section === sections[sections.length - 1];
    if (bar < start + section.bars || isLast) {
      const bars = bar - start;
      return { section, barInSection: bars % section.bars, round: Math.floor(bars / section.bars) };
    }
    start += section.bars;
  }
  throw new Error('The song has no sections');
}

/** How many come before a bar, not counting the boss and those he brings along. */
export function guestsBefore(level: Level, bar: number): number {
  const starts = startsOf(level);
  return level.sections
    .flatMap(({ waves, boss }, i) => (boss ? [] : waves.map((wave) => ({ ...wave, bar: wave.bar + starts[i] }))))
    .filter((wave) => wave.bar < bar)
    .reduce((sum, { count }) => sum + count, 0);
}

/** Who has been found before a bar. */
export const foundBefore = (level: Level, bar: number): Member[] => {
  const starts = startsOf(level);
  return level.sections.filter((_, i) => starts[i] < bar).flatMap(({ unlocks }) => unlocks ?? []);
};
