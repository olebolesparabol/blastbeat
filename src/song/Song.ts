import { barOf, STEPS_PER_BAR } from '../core/Beat';
import type { Member } from '../core/types';
import { sectionAt, type Level } from '../levels/Level';
import { CHORDS, hasFlatFifth, thirdBelow, type Chord } from './chords';

export type Instrument =
  // The drummer.
  | 'sticks' | 'kick' | 'snare' | 'hat' | 'crash' | 'tom' | 'china'
  // The rest of the band.
  | 'bass' | 'chord' | 'chug' | 'solo' | 'harmony' | 'growl' | 'scream' | 'strings' | 'choir' | 'bells' | 'organ'
  // The festival.
  | 'stab' | 'pluck' | 'clubKick' | 'clap' | 'clubHat' | 'subBass'
  // The jazz club.
  | 'ride' | 'pedalHat' | 'upright' | 'piano' | 'trumpet';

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
  /** Power chords only: the evil kind, with a tritone. */
  flatFifth?: boolean;
  /** Rhythm guitar only: how much it thuds, from 0 to 1. */
  heft?: number;
}

/** One tune note: the step it starts on, half notes above a D, and how many steps it lasts. */
export type Tune = readonly (readonly [number, number, number])[];

/** What the drummer plays. All numbers are steps of the bar. */
export interface DrumBeat {
  kick: readonly number[];
  snare: readonly number[];
  /** The same beat at double speed: the snare falls twice as often. */
  fastSnare: readonly number[];
  /** Cymbals and toms carry on no matter what the feet do. */
  rest: Partial<Record<'hat' | 'crash' | 'tom' | 'china', readonly number[]>>;
  /** Every kick of the double pedal is as loud as the next, like a machine. */
  even?: boolean;
}

/** One part of a song. Lists that are shorter than the part start over. */
export interface Part {
  /** One for each bar. Everyone plays from these. */
  chords: readonly Chord[];
  /**
   * Patterns of 16 characters, one for each sixteenth note. "R" is a power chord on the root of the bar's chord, and it
   * rings on through every following "-". "o" is a palm-muted chug on the same root, and "." is silence.
   */
  riffs: readonly string[];
  /** The lead guitar, one tune for each bar. */
  lead: readonly Tune[];
  /** The bars that can be sung. Two guitars in harmony is the sound of melodic metal, so these get a second voice. */
  sung?: (bar: number) => boolean;
  /** "G" is a growl, "S" a scream, held by "-". */
  vocals?: readonly string[];
  drums: readonly DrumBeat[];
  /** How much the riff thuds in each bar, from 0 to 1. */
  heft?: (bar: number) => number;
}

/** Where in the song we are. */
export interface Place {
  part: Part;
  /** Bars since the part began. */
  bar: number;
  step: number;
  chord: Chord;
  next: Chord;
}

export interface Song {
  /** Every beat is three, not four: long, short, long, short. The last sixteenth of each beat is left out. */
  swing: boolean;
  parts: Readonly<Record<string, Part>>;
  /** The keyboard player has different instruments in each song. */
  keysAt(place: Place): Note[];
  /** The music that was here before you came. It has the same chords, so the two can be heard at the same time. */
  theirsAt(place: Place): Note[];
}

export const LOW_D = 38;
export const MIDDLE_D = 62;
/** Anything lower is felt more than heard, and not at all on small speakers. */
const LOWEST_BASS = 26;

/** How many steps a symbol is held. */
function heldFrom(text: string, index: number): number {
  let end = index + 1;
  while (text[end] === '-') end += 1;
  return end - index;
}

/** Low roots, so that A, B flat and C are below the D and not high above it. */
export const rootOf = (chord: Chord): number => (CHORDS[chord][0] > 5 ? CHORDS[chord][0] - 12 : CHORDS[chord][0]);

const EVERY = Array.from({ length: STEPS_PER_BAR }, (_, i) => i);
/** The steps that a song uses. */
export const pulseOf = ({ swing }: Pick<Song, 'swing'>): number[] => EVERY.filter((i) => !swing || i % 4 !== 3);

/**
 * One drummer, two gears. While you shoot he plays the same beat with double pedal and a snare at double speed, so
 * nothing jumps when you press or let go. The kicks that belong to the beat are still the loudest.
 */
function drumsAt(song: Song, { part, bar, step }: Place, bars: number): Note[] {
  const notes: Note[] = [];
  const pulse = pulseOf(song);
  const hit = (instrument: Instrument, steps: readonly number[] = [], extra: Pick<Note, 'when' | 'soft'> = {}) => {
    if (steps.includes(step)) notes.push({ member: 'drums', instrument, midi: 0, steps: 1, ...extra });
  };

  if (bar % 4 === 0) hit('crash', [0]);
  if (bar === bars - 1 && step >= 8) {
    // A roll into the next section. The same in both gears, so it always lands.
    hit('snare', pulse.filter((i) => i < 12));
    hit('tom', pulse.filter((i) => i >= 12));
    hit('kick', pulse.filter((i) => i % 2 === 0));
    hit('kick', pulse.filter((i) => i % 2 === 1), { when: 'fast', soft: true });
    return notes;
  }
  const { kick, snare, fastSnare, rest, even = false } = part.drums[bar % part.drums.length];
  hit('kick', kick);
  // Where the snare falls, the kick stays below it.
  hit('kick', pulse.filter((i) => !kick.includes(i) && !(even && !fastSnare.includes(i))), { when: 'fast', soft: true });
  if (even) hit('kick', pulse.filter((i) => !kick.includes(i) && !fastSnare.includes(i)), { when: 'fast' });
  hit('snare', snare, { when: 'slow' });
  hit('snare', fastSnare, { when: 'fast' });
  hit('hat', rest.hat);
  hit('tom', rest.tom);
  hit('china', rest.china);
  if (bar % 4 !== 0 || step !== 0) hit('crash', rest.crash);
  return notes;
}

function guitarsAt({ part, bar, step, chord }: Place): Note[] {
  const notes: Note[] = [];
  const riff = part.riffs[bar % part.riffs.length];
  const symbol = riff[step];
  if (symbol === 'R' || symbol === 'o') {
    const steps = heldFrom(riff, step);
    const midi = LOW_D + rootOf(chord);
    const heft = part.heft?.(bar);
    notes.push({ member: 'rhythm', instrument: symbol === 'R' ? 'chord' : 'chug', midi, steps, ...(hasFlatFifth(chord) && { flatFifth: true }), ...(heft && { heft }) });
    // The bass follows the riff an octave below, but leaves the fastest picking to the guitar.
    if (symbol === 'R' || step % 2 === 0) notes.push({ member: 'bass', instrument: 'bass', midi: midi - 12 < LOWEST_BASS ? midi : midi - 12, steps: Math.max(steps, 2) });
  }
  for (const [start, pitch, steps] of tuneIn(part, bar)) {
    if (start !== step) continue;
    notes.push({ member: 'lead', instrument: 'solo', midi: MIDDLE_D + pitch, steps });
    if (part.sung?.(bar)) notes.push({ member: 'lead', instrument: 'harmony', midi: MIDDLE_D + thirdBelow(pitch, chord), steps });
  }
  return notes;
}

export const tuneIn = ({ lead }: Part, bar: number): Tune => lead[bar % lead.length];

function vocalsAt({ part, bar, step }: Place): Note[] {
  const words = part.vocals?.join('');
  if (!words) return [];
  const index = (bar * STEPS_PER_BAR + step) % words.length;
  const word = words[index];
  if (word !== 'G' && word !== 'S') return [];
  return [{ member: 'vocals', instrument: word === 'G' ? 'growl' : 'scream', midi: 0, steps: heldFrom(words, index) }];
}

/** Everything that starts on a step, for everyone. Who is actually heard is up to the mixer. */
export function notesAt(level: Level, songStep: number): Note[] {
  const { song } = level;
  const bar = barOf(songStep);
  const step = songStep - bar * STEPS_PER_BAR;
  if (bar < 0) return step % 4 === 0 ? [{ member: 'drums', instrument: 'sticks', midi: 0, steps: 1 }] : [];

  const { section, barInSection } = sectionAt(level, bar);
  const part = song.parts[section.part];
  const chord = part.chords[barInSection];
  const place: Place = { part, bar: barInSection, step, chord, next: part.chords[barInSection + 1] ?? part.chords[0] };
  return [...drumsAt(song, place, section.bars), ...guitarsAt(place), ...song.keysAt(place), ...vocalsAt(place), ...song.theirsAt(place)];
}
