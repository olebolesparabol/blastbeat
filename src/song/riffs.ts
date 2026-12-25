import { barOf, STEPS_PER_BAR } from '../core/Beat';
import type { Member } from '../core/types';
import { CHORDS, ladder, PROGRESSIONS, thirdBelow, type Chord } from './chords';
import { sectionAt, type PartName } from './structure';

/**
 * The song of level 1: fast, melodic and full of arpeggios. All pitches are half notes above a D.
 *
 * The riffs are patterns of 16 characters, one for each sixteenth note. "R" is a power chord on the root of the bar's
 * chord, and it rings on through every following "-". "o" is a palm-muted chug on the same root, and "." is silence.
 */
const RING = 'R---------------';
const PUSH = 'R-------R-R-R-R-';
const GALLOP = 'R-ooR-ooR-ooR-R-';
const SKIP = 'R-ooo-R-ooR-R-oo';
const ANTHEM = 'R---R-ooR---R-R-';
const STRIDE = 'R-R-R-R-R-R-R-R-';
const HEAVY = 'R--o--R-....oo--';

const repeat = <T>(times: number, ...items: T[]): T[] => Array.from({ length: times }, () => items).flat();

const RIFFS: Record<PartName, readonly string[]> = {
  intro: [...repeat(3, RING, PUSH), PUSH, STRIDE],
  verse: [...repeat(2, GALLOP, SKIP, GALLOP, ANTHEM), ...repeat(2, GALLOP, GALLOP, SKIP, STRIDE)],
  chorus: [...repeat(7, ANTHEM), STRIDE],
  breakdown: [...repeat(7, HEAVY), 'R-------R-R-R-R-'],
  solo: repeat(16, GALLOP),
  finale: [...repeat(8, STRIDE), ...repeat(7, ANTHEM), STRIDE],
};

/** One tune note: the step it starts on, half notes above a D, and how many steps it lasts. */
type Tune = readonly (readonly [number, number, number])[];

const CHORUS_TUNE: readonly Tune[] = [
  [[0, 15, 6], [6, 14, 2], [8, 12, 4], [12, 10, 4]],
  [[0, 14, 6], [6, 12, 2], [8, 10, 8]],
  [[0, 10, 6], [6, 12, 2], [8, 14, 4], [12, 10, 4]],
  [[0, 12, 12], [12, 7, 2], [14, 10, 2]],
  [[0, 12, 6], [6, 10, 2], [8, 8, 4], [12, 12, 4]],
  [[0, 14, 6], [6, 12, 2], [8, 14, 4], [12, 17, 4]],
  [[0, 15, 12], [12, 14, 2], [14, 15, 2]],
  [[0, 14, 8], [8, 11, 8]],
];

/** Arpeggios: the notes of a chord one by one. The numbers are rungs on the ladder of chord notes. */
const ROLL = [0, 1, 2, 3, 4, 3, 2, 1];
const CASCADE = [0, 2, 1, 3, 2, 4, 3, 5, 4, 3, 2, 3, 1, 2, 0, 1];
const SWEEP = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 3, 4, 5];

const arpeggio = (chord: Chord, rungs: readonly number[], from: number): Tune => {
  const notes = ladder(chord, from, 8);
  const steps = STEPS_PER_BAR / rungs.length;
  return rungs.map((rung, i) => [i * steps, notes[rung], steps] as const);
};
const run = (...notes: number[]): Tune => notes.map((note, i) => [i * 2, note, 2] as const);

const SOLO_TUNE: readonly Tune[] = [
  // Sing first,
  [[0, 12, 8], [8, 15, 6], [14, 14, 2]],
  [[0, 11, 6], [6, 12, 2], [8, 14, 8]],
  [[0, 12, 6], [6, 10, 2], [8, 7, 8]],
  [[0, 10, 4], [4, 12, 4], [8, 15, 8]],
  // then run,
  run(8, 10, 12, 15, 14, 12, 10, 8),
  run(14, 12, 11, 8, 7, 11, 14, 19),
  run(17, 15, 14, 12, 10, 12, 14, 15),
  run(15, 14, 12, 10, 7, 10, 15, 19),
  // then show off, and end on something to remember.
  ...PROGRESSIONS.solo.slice(8, 14).map((chord) => arpeggio(chord, SWEEP, -4)),
  [[0, 24, 8], [8, 22, 4], [12, 20, 4]],
  [[0, 19, 6], [6, 20, 2], [8, 23, 8]],
];

/** What the lead guitar plays in each bar. */
const LEAD: Record<PartName, readonly Tune[]> = {
  intro: PROGRESSIONS.intro.map((chord) => arpeggio(chord, ROLL, 0)),
  verse: PROGRESSIONS.verse.map((chord, bar) => arpeggio(chord, bar < 8 ? ROLL : CASCADE, 0)),
  chorus: CHORUS_TUNE,
  breakdown: PROGRESSIONS.breakdown.map((chord) => arpeggio(chord, ROLL, 7)),
  solo: SOLO_TUNE,
  finale: [...PROGRESSIONS.finale.slice(0, 8).map((chord) => arpeggio(chord, CASCADE, 0)), ...CHORUS_TUNE],
};
/** Two guitars in harmony is the sound of melodic metal, so the singable parts get a second voice. */
const isSung = (part: PartName, bar: number): boolean => part === 'chorus' || (part === 'solo' && bar < 4) || (part === 'finale' && bar >= 8);

/** "G" is a growl, "S" a scream, held by "-". */
const VOCALS: Partial<Record<PartName, readonly string[]>> = {
  verse: ['G---G-G---......', '........G-G-G---', 'G---G-G---......', 'G-------S-------'],
  chorus: ['S---------------', '--------....G-G-', 'S---------------', '--------....G-G-'],
  breakdown: ['G-----------....', '................', 'G-----------....', 'S---------------'],
  finale: ['G-G-G---G-G-G---', '................', 'S---------------', '--------........'],
};

export type Instrument =
  | 'sticks' | 'kick' | 'snare' | 'hat' | 'crash' | 'tom'
  | 'bass' | 'chord' | 'chug' | 'solo' | 'harmony' | 'growl' | 'scream' | 'strings' | 'choir' | 'bells'
  | 'stab' | 'pluck' | 'clubKick' | 'clap' | 'clubHat' | 'subBass';

export interface Note {
  /** `them` is the music that was here before you came. */
  member: Member | 'them';
  instrument: Instrument;
  /** 60 is middle C, and each step up is one key on a piano. 0 for things without a pitch. */
  midi: number;
  /** Length in sixteenth notes. */
  steps: number;
  /** Drums only. `fast` is only heard while you shoot, `slow` only while you don't, and the rest is always there. */
  when?: 'slow' | 'fast';
  /** Drums only. The hits between the ones that carry the beat. */
  soft?: boolean;
  /** Whole chords only. */
  chord?: Chord;
}

const LOW_D = 38;
const MIDDLE_D = 62;
/** Anything lower is felt more than heard, and not at all on small speakers. */
const LOWEST_BASS = 26;

/** How many steps a symbol is held. */
function heldFrom(text: string, index: number): number {
  let end = index + 1;
  while (text[end] === '-') end += 1;
  return end - index;
}

/** Low roots, so that A, B flat and C are below the D and not high above it. */
const rootOf = (chord: Chord): number => (CHORDS[chord][0] > 5 ? CHORDS[chord][0] - 12 : CHORDS[chord][0]);

interface Beat {
  kick: readonly number[];
  snare: readonly number[];
  /** The same beat at double speed: the snare falls twice as often. */
  fastSnare: readonly number[];
  /** Cymbals and toms carry on no matter what the feet do. */
  rest: Partial<Record<'hat' | 'crash' | 'tom', readonly number[]>>;
}

const EVERY = Array.from({ length: STEPS_PER_BAR }, (_, i) => i);
const EVEN = EVERY.filter((i) => i % 2 === 0);
const BACKBEAT = { snare: [4, 12], fastSnare: [2, 6, 10, 14] };

/** What the drummer plays in each part. The kicks follow the riff. */
const BEATS: Record<PartName, Beat> = {
  intro: { kick: [0, 3, 6, 8, 11, 14], snare: [], fastSnare: [4, 12], rest: { tom: [3, 6, 11, 14] } },
  verse: { kick: [0, 2, 3, 6, 8, 10, 11, 14], ...BACKBEAT, rest: { hat: EVEN } },
  chorus: { kick: EVEN, ...BACKBEAT, rest: { hat: [2, 6, 10, 14], crash: [8] } },
  breakdown: { kick: [0, 3, 6, 12, 13], snare: [8], fastSnare: [4, 12], rest: { hat: [0, 4, 8, 12] } },
  solo: { kick: [0, 2, 3, 6, 8, 10, 11, 14], ...BACKBEAT, rest: { hat: EVEN } },
  finale: { kick: EVEN, ...BACKBEAT, rest: { hat: EVEN } },
};

/**
 * One drummer, two gears. While you shoot he plays the same beat with double pedal and a snare at double speed, so
 * nothing jumps when you press or let go. The kicks that belong to the beat are still the loudest.
 */
function drumsAt(part: PartName, bar: number, bars: number, step: number): Note[] {
  const notes: Note[] = [];
  const hit = (instrument: Instrument, steps: readonly number[] = [], extra: Pick<Note, 'when' | 'soft'> = {}) => {
    if (steps.includes(step)) notes.push({ member: 'drums', instrument, midi: 0, steps: 1, ...extra });
  };

  if (bar % 4 === 0) hit('crash', [0]);
  if (bar === bars - 1 && step >= 8) {
    // A roll into the next section. The same in both gears, so it always lands.
    hit('snare', [8, 9, 10, 11]);
    hit('tom', [12, 13, 14, 15]);
    hit('kick', [8, 10, 12, 14]);
    hit('kick', [9, 11, 13, 15], { when: 'fast', soft: true });
    return notes;
  }
  const { kick, snare, fastSnare, rest } = BEATS[part];
  hit('kick', kick);
  hit('kick', EVERY.filter((i) => !kick.includes(i)), { when: 'fast', soft: true });
  hit('snare', snare, { when: 'slow' });
  hit('snare', fastSnare, { when: 'fast' });
  hit('hat', rest.hat);
  hit('tom', rest.tom);
  if (bar % 4 !== 0 || step !== 0) hit('crash', rest.crash);
  return notes;
}

function guitarsAt(part: PartName, bar: number, step: number, chord: Chord): Note[] {
  const notes: Note[] = [];
  const riff = RIFFS[part][bar % RIFFS[part].length];
  const symbol = riff[step];
  if (symbol === 'R' || symbol === 'o') {
    const steps = heldFrom(riff, step);
    const midi = LOW_D + rootOf(chord);
    notes.push({ member: 'rhythm', instrument: symbol === 'R' ? 'chord' : 'chug', midi, steps });
    // The bass follows the riff an octave below, but leaves the fastest picking to the guitar.
    if (symbol === 'R' || step % 2 === 0) notes.push({ member: 'bass', instrument: 'bass', midi: midi - 12 < LOWEST_BASS ? midi : midi - 12, steps: Math.max(steps, 2) });
  }
  for (const [start, pitch, steps] of LEAD[part][bar % LEAD[part].length]) {
    if (start !== step) continue;
    notes.push({ member: 'lead', instrument: 'solo', midi: MIDDLE_D + pitch, steps });
    if (isSung(part, bar)) notes.push({ member: 'lead', instrument: 'harmony', midi: MIDDLE_D + thirdBelow(pitch, chord), steps });
  }
  return notes;
}

/** The keyboards have a place of their own above the guitars: wide chords, a bell arpeggio, and the tune in the choir. */
function keysAt(part: PartName, bar: number, step: number, chord: Chord): Note[] {
  const notes: Note[] = [];
  const add = (instrument: Instrument, pitch: number, steps: number) =>
    notes.push({ member: 'keys', instrument, midi: MIDDLE_D + pitch, steps });
  if (step === 0) for (const pitch of ladder(chord, 5, 4)) add('strings', pitch, 16);
  if (part === 'solo') return notes; // Stay out of the way of the guitar.
  const rungs = part === 'breakdown' ? ROLL : CASCADE;
  const every = STEPS_PER_BAR / rungs.length;
  if (step % every === 0) add('bells', ladder(chord, 12, 8)[rungs[step / every]], every);
  if (isSung(part, bar)) for (const [start, pitch, steps] of LEAD[part][bar % LEAD[part].length]) if (start === step) add('choir', pitch + 12, steps);
  return notes;
}

function vocalsAt(part: PartName, bar: number, step: number): Note[] {
  const words = VOCALS[part]?.join('');
  if (!words) return [];
  const index = (bar * STEPS_PER_BAR + step) % words.length;
  const word = words[index];
  if (word !== 'G' && word !== 'S') return [];
  return [{ member: 'vocals', instrument: word === 'G' ? 'growl' : 'scream', midi: 0, steps: heldFrom(words, index) }];
}

/**
 * The festival's own music: bright, bouncy and at half the speed, but over the same chords. So the two can be
 * heard at the same time, and yours can slowly push theirs out.
 */
function festivalAt(bar: number, step: number, chord: Chord): Note[] {
  const notes: Note[] = [];
  const add = (instrument: Instrument, midi: number, steps: number) => notes.push({ member: 'them', instrument, midi, steps, chord });
  if (step === 0 || (step === 10 && bar % 2 === 1)) add('clubKick', 0, 4);
  if (step === 8) add('clap', 0, 2);
  if (step % 2 === 0) add('clubHat', 0, 1);
  if ([0, 3, 6, 10, 12].includes(step)) add('stab', MIDDLE_D, step === 12 ? 4 : 2);
  if (step === 0 || step === 6 || step === 10) add('subBass', LOW_D + rootOf(chord), 4);
  const tune = [4, 2, 3, 1, 2, 4, 5, 4];
  if (step % 2 === 0) add('pluck', MIDDLE_D + 12 + ladder(chord, 0, 6)[tune[step / 2]], 2);
  return notes;
}

/** Everything that starts on a step, for everyone. Who is actually heard is up to the mixer. */
export function notesAt(songStep: number): Note[] {
  const bar = barOf(songStep);
  const step = songStep - bar * STEPS_PER_BAR;
  if (bar < 0) return step % 4 === 0 ? [{ member: 'drums', instrument: 'sticks', midi: 0, steps: 1 }] : [];

  const { section, barInSection } = sectionAt(bar);
  const { part, bars } = section;
  const chord = PROGRESSIONS[part][barInSection];
  return [
    ...drumsAt(part, barInSection, bars, step),
    ...guitarsAt(part, barInSection, step, chord),
    ...keysAt(part, barInSection, step, chord),
    ...vocalsAt(part, barInSection, step),
    ...festivalAt(bar, step, chord),
  ];
}

/** For the tests. */
export const GUITAR_PARTS = RIFFS;
