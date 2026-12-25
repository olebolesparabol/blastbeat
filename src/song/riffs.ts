import { barOf, STEPS_PER_BAR } from '../core/Beat';
import type { Member } from '../core/types';
import { sectionAt, type PartName } from './structure';

/**
 * The song itself, in D minor. Pitches are half notes above the low D, written as one character:
 * 0 D, 1 E flat, 2 E, 3 F, 5 G, 7 A, 8 B flat, a C, b C sharp.
 *
 * Guitar: a pitch is a power chord that rings on through every following "-". "x" is a palm-muted chug on the
 * low D, "o" is one on the last chord, and "." is silence. One character is a sixteenth note.
 */
const chord = (pattern: string, ...roots: string[]): string[] => roots.map((root) => pattern.replaceAll('R', root));

const GALLOP = '0-xxx-xx3-xxx-xx';
const CHORUS = [...chord('R---R-ooR---R-R-', '0', '8', '3', 'a', '5', '8', '7'), '7-------7-7-7-7-'];

const GUITAR: Record<PartName, readonly string[]> = {
  intro: [...chord('R---------------', '0', '-', '8', '-', '3', '-', 'a'), 'a-------a-a-a-a-'],
  verse: [
    GALLOP, '0-xxx-xx5-3-2---', GALLOP, '8-7-5-7-3-2-3-2-',
    GALLOP, '0-xxx-xx5-3-2---', '0-xxx-xx8-xxx-xx', '8-7-5-7-3-2-3-2-',
    '0000000088888888', '5555555533333333', '0000000088888888', '7-7-7---8-8-7---',
    '0000000088888888', '5555555533333333', '0000000088888888', '7-------7-7-7-7-',
  ],
  chorus: CHORUS,
  breakdown: [
    'x--x--x-....xx0-', 'x--x--x-....1-0-', 'x--x--x-....xx0-', '3---1---0-------',
    'x--x--x-....xx0-', 'x--x--x-....1-0-', 'x--x--x-....xx0-', '1-------7-7-7-7-',
  ],
  solo: [0, 1, 2, 3].flatMap(() => chord('R-ooR-ooR-ooR-oo', '0', 'a', '8', '7')),
  finale: [...chord('RRRRRRRRRRRRRRRR', '0', '0', '8', '8', '5', '5', '7', '7'), ...CHORUS],
};

/** One tune note: the step it starts on, half notes above a D, and how many steps it lasts. */
type Tune = readonly (readonly [number, number, number])[];

const CHORUS_TUNE: readonly Tune[] = [
  [[0, 7, 6], [6, 8, 2], [8, 7, 8]],
  [[0, 3, 6], [6, 5, 2], [8, 8, 8]],
  [[0, 7, 6], [6, 5, 2], [8, 3, 8]],
  [[0, 2, 6], [6, 3, 2], [8, 5, 4], [12, 2, 4]],
  [[0, 5, 6], [6, 7, 2], [8, 10, 8]],
  [[0, 12, 6], [6, 10, 2], [8, 8, 8]],
  [[0, 11, 8], [8, 7, 8]],
  [[0, 7, 4], [4, 8, 4], [8, 11, 8]],
];

/** Chord notes over three octaves, up and down. The classic way to show off. */
const sweep = (...notes: number[]): Tune => {
  const ladder = [0, 12, 24].flatMap((octave) => notes.map((note) => note + octave));
  const path = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 3, 4, 5];
  return path.map((index, step) => [step, ladder[index], 1] as const);
};
const run = (...notes: number[]): Tune => notes.map((note, i) => [i * 2, note, 2] as const);

const SWEEPS = [sweep(0, 3, 7), sweep(-2, 2, 5), sweep(-4, 0, 3), sweep(-5, -1, 2)];
const SOLO: readonly Tune[] = [
  // Sing first,
  [[0, 12, 10], [10, 10, 2], [12, 12, 4]],
  [[0, 14, 8], [8, 10, 8]],
  [[0, 15, 6], [6, 14, 2], [8, 12, 8]],
  [[0, 11, 4], [4, 12, 4], [8, 12, 1], [9, 14, 7]],
  // then run,
  run(12, 10, 8, 7, 8, 10, 12, 15),
  run(14, 12, 10, 7, 10, 12, 14, 17),
  run(15, 14, 12, 8, 12, 14, 15, 20),
  run(19, 17, 15, 14, 11, 14, 15, 19),
  // then show off, and end on something to remember.
  ...SWEEPS,
  ...SWEEPS.slice(0, 2),
  [[0, 24, 8], [8, 22, 4], [12, 20, 4]],
  [[0, 19, 6], [6, 20, 2], [8, 23, 8]],
];

/** Tremolo picking: one note, as fast as the blastbeat, and then another. The sound of a snowstorm. */
const storm = (first: number, second: number): Tune =>
  Array.from({ length: 16 }, (_, step) => [step, step < 8 ? first : second, 1] as const);

const VERSE_TUNE: readonly Tune[] = [
  storm(7, 7), storm(7, 8), storm(7, 7), storm(5, 3),
  storm(7, 7), storm(7, 8), storm(10, 8), storm(7, 5),
  storm(12, 12), storm(10, 8), storm(12, 14), storm(11, 7),
  storm(15, 14), storm(12, 10), storm(12, 8), storm(11, 14),
];
const FINALE_TUNE: readonly Tune[] = [
  storm(12, 14), storm(15, 14), storm(15, 12), storm(14, 12),
  storm(12, 10), storm(8, 10), storm(11, 14), storm(11, 7),
];

const TUNES: Partial<Record<PartName, readonly Tune[]>> = {
  verse: VERSE_TUNE,
  // A squeal at the end of every other bar.
  breakdown: [[], [[10, 19, 5]]],
  chorus: CHORUS_TUNE,
  solo: SOLO,
  finale: [...FINALE_TUNE, ...CHORUS_TUNE],
};

/** "G" is a growl, "S" a scream, held by "-". */
const VOCALS: Partial<Record<PartName, readonly string[]>> = {
  verse: ['G---G-G---......', '........G-G-G---', 'G---G-G---......', 'G-------S-------'],
  chorus: ['S---------------', '--------....G-G-', 'S---------------', '--------....G-G-'],
  breakdown: ['G-----------....', '................', 'G-----------....', 'S---------------'],
  finale: ['G-G-G---G-G-G---', '................', 'S---------------', '--------........'],
};

/** The chord on each root, for the keyboard player. */
const TRIADS: Record<string, readonly number[]> = {
  '0': [0, 3, 7],
  '1': [1, 5, 8],
  '3': [3, 7, 10],
  '5': [5, 8, 12],
  '7': [7, 11, 14],
  '8': [8, 12, 15],
  a: [10, 14, 17],
};

export type Instrument =
  | 'sticks' | 'kick' | 'snare' | 'hat' | 'crash' | 'tom'
  | 'bass' | 'chord' | 'chug' | 'solo' | 'growl' | 'scream' | 'strings' | 'choir';

export interface Note {
  member: Member;
  instrument: Instrument;
  /** 60 is middle C, and each step up is one key on a piano. 0 for things without a pitch. */
  midi: number;
  /** Length in sixteenth notes. */
  steps: number;
  /** Drums only. They play the groove normally, and the blastbeat while you shoot. */
  when?: 'groove' | 'blast';
}

const LOW_D = 38;
const MIDDLE_D = 62;
const pitchOf = (symbol: string): number => parseInt(symbol, 16);
const isPitch = (symbol: string): boolean => /[0-9ab]/.test(symbol);

/** How many steps a symbol is held, across bar lines. */
function heldFrom(text: string, index: number): number {
  let end = index + 1;
  while (text[end] === '-') end += 1;
  return end - index;
}

/** The last symbol before (or at) `index` that names a chord. */
function rootAt(text: string, index: number): string {
  for (let i = index; i >= 0; i--) if (isPitch(text[i])) return text[i];
  return '0';
}

function drumsAt(part: PartName, bar: number, bars: number, step: number): Note[] {
  const notes: Note[] = [];
  const hit = (instrument: Instrument, steps: readonly number[], when: Note['when']) => {
    if (steps.includes(step)) notes.push({ member: 'drums', instrument, midi: 0, steps: 1, when });
  };
  const all = Array.from({ length: 16 }, (_, i) => i);
  const even = all.filter((i) => i % 2 === 0);
  const odd = all.filter((i) => i % 2 === 1);
  const isFill = bar === bars - 1 && step >= 8;

  if (bar % 4 === 0) for (const when of ['groove', 'blast'] as const) hit('crash', [0], when);
  if (isFill) {
    // A roll into the next section. The same in both, so it always lands.
    for (const when of ['groove', 'blast'] as const) {
      hit('snare', [8, 9, 10, 11], when);
      hit('tom', [12, 13, 14, 15], when);
      hit('kick', [8, 10, 12, 14], when);
    }
    return notes;
  }
  hit('kick', even, 'blast');
  hit('hat', even, 'blast');
  hit('snare', odd, 'blast');

  switch (part) {
    case 'intro':
      hit('kick', [0, 3, 6, 8, 11, 14], 'groove');
      hit('tom', [3, 6, 11, 14], 'groove');
      break;
    case 'verse':
    case 'solo':
      hit('kick', [0, 2, 3, 6, 8, 10, 11, 14], 'groove');
      hit('snare', [4, 12], 'groove');
      hit('hat', even, 'groove');
      break;
    case 'chorus':
      hit('kick', even, 'groove');
      hit('snare', [4, 12], 'groove');
      hit('crash', [8], 'groove');
      hit('hat', [2, 6, 10, 14], 'groove');
      break;
    case 'breakdown':
      hit('kick', [0, 3, 6, 12, 13], 'groove');
      hit('snare', [8], 'groove');
      hit('hat', [0, 4, 8, 12], 'groove');
      break;
    case 'finale':
      hit('kick', all, 'groove');
      hit('snare', [4, 12], 'groove');
      hit('hat', even, 'groove');
      break;
  }
  return notes;
}

/** Everything that starts on a step, for the whole band. Who is actually heard is up to the mixer. */
export function notesAt(songStep: number): Note[] {
  const bar = barOf(songStep);
  const step = songStep - bar * STEPS_PER_BAR;
  if (bar < 0) return step % 4 === 0 ? [{ member: 'drums', instrument: 'sticks', midi: 0, steps: 1 }] : [];

  const { section, barInSection } = sectionAt(bar);
  const { part, bars } = section;
  const notes = drumsAt(part, barInSection, bars, step);

  const guitar = GUITAR[part].join('');
  const index = (barInSection % GUITAR[part].length) * STEPS_PER_BAR + step;
  const symbol = guitar[index];
  const root = rootAt(guitar, index);
  if (symbol !== '-' && symbol !== '.') {
    const steps = heldFrom(guitar, index);
    const pitch = symbol === 'x' ? 0 : pitchOf(root);
    notes.push({ member: 'rhythm', instrument: isPitch(symbol) ? 'chord' : 'chug', midi: LOW_D + pitch, steps });
    // The bass follows the riff an octave below, but leaves the fastest picking to the guitars.
    if (steps > 1 || step % 2 === 0) {
      notes.push({ member: 'bass', instrument: 'bass', midi: LOW_D - 12 + pitch, steps: Math.max(steps, 2) });
    }
  }

  const tunes = TUNES[part];
  for (const [start, pitch, steps] of tunes?.[barInSection % tunes.length] ?? []) {
    if (start !== step) continue;
    notes.push({ member: 'lead', instrument: 'solo', midi: MIDDLE_D + pitch, steps });
    if (part === 'solo' || part === 'breakdown') continue;
    // The choir holds the notes that the guitar only touches.
    const isStorm = steps === 1;
    if (!isStorm || step % 8 === 0) notes.push({ member: 'keys', instrument: 'choir', midi: MIDDLE_D + 12 + pitch, steps: isStorm ? 8 : steps });
  }

  const words = VOCALS[part]?.join('');
  const word = words?.[index % words.length];
  if (word === 'G' || word === 'S') {
    notes.push({
      member: 'vocals',
      instrument: word === 'G' ? 'growl' : 'scream',
      midi: 0,
      steps: heldFrom(words!, index % words!.length),
    });
  }

  if (step % 8 === 0 && !(step === 8 && rootAt(guitar, index - 1) === root)) {
    const triad = TRIADS[root] ?? TRIADS['0'];
    const steps = rootAt(guitar, index + 8) === root ? 16 - step : 8;
    for (const pitch of triad) {
      notes.push({ member: 'keys', instrument: 'strings', midi: MIDDLE_D - 12 + (pitch % 12), steps });
      notes.push({ member: 'keys', instrument: 'strings', midi: MIDDLE_D + (pitch % 12), steps });
    }
  }
  return notes;
}

/** For the tests: every part must fill its section exactly. */
export const GUITAR_PARTS = GUITAR;
