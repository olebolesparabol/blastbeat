import { festivalSong } from '../song/festivalSong';
import type { Level, Section } from './Level';

/** Level 1: the festival. The level is the song. To change the level, move things around in here. */
const SECTIONS: readonly Section[] = [
  {
    name: 'Intro',
    part: 'intro',
    bars: 8,
    wildness: 0.6,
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
    wildness: 1,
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
    wildness: 1.3,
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
    wildness: 1,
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
    wildness: 1.3,
    unlocks: ['keys'],
    waves: [
      { bar: 0, enemy: 'pop', count: 9, shape: 'arrow' },
      { bar: 1, enemy: 'pop', count: 9, shape: 'block' },
      { bar: 3, enemy: 'pop', count: 9, shape: 'line' },
      { bar: 5, enemy: 'pop', count: 9, shape: 'block' },
    ],
  },
  { name: 'Breakdown', part: 'breakdown', bars: 8, wildness: 0.45, waves: [{ bar: 0, enemy: 'sub', count: 3 }] },
  {
    name: 'Solo',
    part: 'solo',
    bars: 16,
    wildness: 1.5,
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
  { name: 'The DJ', part: 'finale', bars: 16, wildness: 1.9, boss: 'dj', waves: [] },
];

export const festival: Level = {
  id: 'festival',
  name: 'The festival',
  band: ['drums'],
  sections: SECTIONS,
  song: festivalSong,
  quotes: {
    1: '“I asked for my money back. I got in for free.”',
    2: '“Their demo was better. I own both copies.”',
    3: '“Competent. I blame the audience.”',
    4: '“Four. Not five. Nobody gets five.”',
  },
};
