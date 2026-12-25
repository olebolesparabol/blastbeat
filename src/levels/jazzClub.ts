import { FULL_BAND } from '../core/Band';
import { jazzSong } from '../song/jazzSong';
import type { Level, Section } from './Level';

const SOLO_TIP = 'The solo charges twice as fast';

/** Level 2: the jazz club. The level is the song. To change the level, move things around in here. */
const SECTIONS: readonly Section[] = [
  {
    name: 'The count-off',
    part: 'intro',
    bars: 4,
    wildness: 0.5,
    unlocks: [...FULL_BAND, 'keys'],
    waves: [
      { bar: 0, enemy: 'kitten', count: 5, shape: 'line', calm: true },
      { bar: 2, enemy: 'kitten', count: 6, shape: 'block', calm: true },
    ],
  },
  {
    name: 'The head',
    part: 'head',
    bars: 16,
    wildness: 0.9,
    waves: [
      { bar: 0, enemy: 'kitten', count: 6, shape: 'line' },
      { bar: 2, enemy: 'kitten', count: 8, shape: 'block' },
      { bar: 5, enemy: 'bear', count: 1 },
      { bar: 7, enemy: 'kitten', count: 7, shape: 'line' },
      { bar: 9, enemy: 'kitten', count: 8, shape: 'block' },
      { bar: 11, enemy: 'bear', count: 1 },
      { bar: 13, enemy: 'kitten', count: 8, shape: 'line' },
    ],
  },
  {
    name: 'First solo',
    tip: SOLO_TIP,
    part: 'firstSolo',
    bars: 8,
    wildness: 1.3,
    solo: true,
    waves: [
      { bar: 0, enemy: 'kitten', count: 10, shape: 'block' },
      { bar: 2, enemy: 'kitten', count: 8, shape: 'line' },
      { bar: 4, enemy: 'kitten', count: 10, shape: 'block' },
      { bar: 6, enemy: 'kitten', count: 6, shape: 'line' },
    ],
  },
  {
    name: 'The bridge',
    part: 'bridge',
    bars: 8,
    wildness: 0.6,
    waves: [
      { bar: 0, enemy: 'crooner', count: 1 },
      { bar: 1, enemy: 'kitten', count: 6, shape: 'line' },
      { bar: 4, enemy: 'kitten', count: 8, shape: 'block' },
    ],
  },
  { name: 'Slow dance', part: 'slowDance', bars: 4, wildness: 0.45, waves: [{ bar: 0, enemy: 'bear', count: 2 }] },
  {
    name: 'Shout chorus',
    part: 'shout',
    bars: 8,
    wildness: 1.4,
    waves: [
      { bar: 0, enemy: 'kitten', count: 8, shape: 'block' },
      { bar: 1, enemy: 'crooner', count: 1 },
      { bar: 3, enemy: 'kitten', count: 8, shape: 'line' },
      { bar: 5, enemy: 'kitten', count: 10, shape: 'block' },
    ],
  },
  {
    name: 'The big solo',
    tip: SOLO_TIP,
    part: 'bigSolo',
    bars: 16,
    wildness: 1.6,
    solo: true,
    waves: [
      { bar: 0, enemy: 'kitten', count: 10, shape: 'line' },
      { bar: 2, enemy: 'kitten', count: 10, shape: 'block' },
      { bar: 4, enemy: 'bear', count: 1 },
      { bar: 6, enemy: 'kitten', count: 8, shape: 'line' },
      { bar: 8, enemy: 'crooner', count: 1 },
      { bar: 9, enemy: 'kitten', count: 10, shape: 'block' },
      { bar: 12, enemy: 'kitten', count: 12, shape: 'block' },
    ],
  },
  // The last section repeats until the boss gives in. He brings his own fans.
  { name: 'Don Whiskers', part: 'finale', bars: 16, wildness: 1.8, boss: 'bandleader', waves: [] },
];

export const jazzClub: Level = {
  id: 'jazzClub',
  name: 'The jazz club',
  band: [...FULL_BAND, 'keys'],
  sections: SECTIONS,
  song: jazzSong,
  quotes: {
    1: '“They broke my glass. From the stage.”',
    2: '“Somewhere in there was a song.”',
    3: '“My foot moved. I have spoken to it.”',
    4: '“Four. The fifth one is mine to keep.”',
  },
};
