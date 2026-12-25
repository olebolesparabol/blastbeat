import { CHORDS, ladder, scaleOver, type Chord } from './chords';
import { LOW_D, MIDDLE_D, rootOf, tuneIn, type DrumBeat, type Instrument, type Note, type Part, type Song, type Tune } from './Song';

/**
 * The most used chords in jazz: 2-5-1. The second chord leans on the fifth, and the fifth falls home to the first.
 * Here is one that lands in major, and one that lands in minor.
 */
const TWO_FIVE_ONE_MAJOR: readonly Chord[] = ['Gm7', 'C7', 'Fmaj7'];
const TWO_FIVE_ONE_MINOR: readonly Chord[] = ['Em7b5', 'A7b9', 'Dm7'];
/** Both of them after each other, tied together by one more chord. Half of the old standards go like this. */
const CIRCLE: readonly Chord[] = [...TWO_FIVE_ONE_MAJOR, 'Bbmaj7', ...TWO_FIVE_ONE_MINOR, 'Dm7'];
const TURNAROUND: readonly Chord[] = [...TWO_FIVE_ONE_MINOR, 'Bbmaj7', ...TWO_FIVE_ONE_MINOR, 'A7b9'];

// The last sixteenth of each beat is never used, so every beat is three. That is the shuffle.
const SWAGGER = 'R---R-o.R---o.R-';
const TRIPLETS = 'Roo.Roo.Roo.R-R-';
const SHOVE = 'R-R-..R-----R-R-';
const HITS = 'R-....R-........';
const STOMP = 'R-------R-o.oo..';
const RING = 'R---------------';
/** Duuh d d d d, duuh d d d d. The same twelve notes in a bar as the shuffle, but counted in sixes, and it marches. */
const MARCH = 'R-o.ooo.R-o.ooo.';
const MARCH_END = 'R-o.ooo.RRR.RRR.';

const THREES = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14];
/** Twelve notes that fill a bar, three on each beat. */
const run = (...notes: number[]): Tune => notes.map((note, i) => [THREES[i], note, i % 3 === 2 ? 2 : 1] as const);

/** The tune that everyone knows when they go home. */
const HEAD: readonly Tune[] = [
  [[0, 12, 2], [2, 15, 4], [6, 17, 2], [8, 15, 6], [14, 12, 2]],
  [[0, 14, 6], [6, 12, 2], [8, 10, 4], [12, 14, 4]],
  [[0, 10, 2], [2, 14, 4], [6, 15, 2], [8, 14, 6], [14, 10, 2]],
  [[0, 12, 6], [6, 10, 2], [8, 8, 8]],
  [[0, 8, 2], [2, 12, 4], [6, 14, 2], [8, 12, 6], [14, 8, 2]],
  [[0, 11, 6], [6, 14, 2], [8, 17, 4], [12, 14, 2], [14, 11, 2]],
  [[0, 12, 6], [6, 10, 2], [8, 7, 2], [10, 10, 4], [14, 12, 2]],
  [[0, 12, 16]],
];

const FIRST_SOLO: readonly Tune[] = [
  // Three long questions,
  [[0, 17, 8], [8, 15, 4], [12, 12, 4]],
  [[0, 14, 6], [6, 17, 2], [8, 20, 8]],
  [[0, 19, 4], [4, 17, 2], [6, 15, 2], [8, 14, 4], [12, 10, 4]],
  // one very long answer,
  run(12, 15, 19, 20, 19, 15, 12, 15, 19, 24, 22, 20),
  run(20, 17, 14, 17, 14, 12, 14, 12, 8, 12, 8, 5),
  run(7, 11, 14, 17, 14, 11, 14, 17, 20, 23, 20, 17),
  // and home, by way of the blue note.
  [[0, 24, 6], [6, 22, 2], [8, 19, 2], [10, 18, 2], [12, 17, 2], [14, 15, 2]],
  [[0, 12, 4], [4, 15, 2], [6, 12, 2], [8, 24, 8]],
];

const BIG_SOLO: readonly Tune[] = [
  // Begin low, as if there is all the time in the world.
  [[0, 8, 6], [6, 12, 2], [8, 14, 8]],
  [[0, 17, 6], [6, 14, 2], [8, 11, 8]],
  [[0, 12, 2], [2, 15, 2], [4, 17, 2], [6, 18, 2], [8, 19, 8]],
  [[0, 22, 4], [4, 19, 2], [6, 17, 2], [8, 15, 2], [10, 12, 6]],
  // The same idea three times, higher and higher.
  run(5, 8, 12, 15, 12, 8, 12, 15, 17, 20, 17, 15),
  run(10, 14, 17, 20, 17, 14, 17, 20, 22, 26, 22, 20),
  run(15, 19, 22, 26, 22, 19, 22, 26, 27, 27, 26, 22),
  [[0, 24, 6], [6, 22, 2], [8, 20, 2], [10, 19, 2], [12, 15, 4]],
  // All the way up and all the way down each chord.
  run(2, 5, 8, 12, 14, 17, 20, 17, 14, 12, 8, 5),
  run(7, 11, 14, 17, 20, 23, 26, 23, 20, 17, 14, 11),
  run(12, 15, 19, 24, 19, 15, 17, 15, 12, 10, 7, 10),
  run(8, 12, 15, 19, 20, 24, 20, 19, 15, 12, 15, 19),
  // Two guitars, one last climb.
  [[0, 20, 4], [4, 17, 4], [8, 14, 4], [12, 20, 4]],
  [[0, 19, 4], [4, 23, 4], [8, 17, 2], [10, 20, 2], [12, 23, 4]],
  [[0, 24, 16]],
  run(7, 11, 14, 11, 14, 17, 14, 17, 20, 17, 20, 23),
];

const BALLAD: readonly Tune[] = [
  [[0, 15, 12]],
  [[0, 14, 12]],
  [[0, 10, 8], [8, 14, 8]],
  [[0, 12, 16]],
  [[0, 12, 12]],
  [[0, 11, 8], [8, 17, 8]],
  [[0, 15, 8], [8, 14, 8]],
  [[0, 12, 16]],
];

/** The tune of the first chorus again, now slow and wide, as if it was much older. */
const HYMN: readonly Tune[] = [
  [[0, 17, 8], [8, 15, 4], [12, 17, 4]],
  [[0, 14, 8], [8, 12, 4], [12, 14, 4]],
  [[0, 15, 8], [8, 14, 4], [12, 15, 4]],
  [[0, 12, 12], [12, 10, 2], [14, 12, 2]],
  [[0, 14, 8], [8, 12, 4], [12, 14, 4]],
  [[0, 11, 8], [8, 14, 4], [12, 17, 4]],
  [[0, 19, 8], [8, 17, 4], [12, 15, 4]],
  [[0, 24, 12], [12, 22, 2], [14, 19, 2]],
];

const ROLL = [0, 1, 2, 3, 2, 1, 2, 3, 4, 3, 2, 1];
const rolling = (chord: Chord, from: number): Tune => run(...ROLL.map((rung) => ladder(chord, from, 5)[rung]));

const SHUFFLE = [0, 2, 4, 6, 8, 10, 12, 14];
/** One snare in the middle of the bar makes it twice as slow, and twice as heavy. */
const HALF_TIME: DrumBeat = { kick: [0, 4, 6, 12, 14], snare: [8], fastSnare: [4, 12], rest: { hat: SHUFFLE } };
/** Still half time, but the feet have started to follow the march of the guitar. */
const MARCHING: DrumBeat = { kick: [0, 2, 4, 5, 6, 10, 12, 13, 14], snare: [8], fastSnare: [4, 12], rest: { hat: [0, 4, 8, 12], china: [8] } };
/** The snare moves to the middle of each six. */
const ROLLING: DrumBeat = { kick: [0, 2, 5, 6, 8, 10, 13, 14], snare: [4, 12], fastSnare: [4, 12], rest: { hat: [0, 2, 5, 8, 10, 13], china: [12] } };
/** Straight six: d d d tsch d d, d d d tsch d d. No swing left at all. The tsch is a snare, a tom and a broken cymbal in one. */
const SIX_EIGHT: DrumBeat = { kick: [0, 2, 6, 8, 10, 14], snare: [4, 12], fastSnare: [4, 12], rest: { china: [4, 12], tom: [4, 12] }, even: true };
const QUIET: DrumBeat = { kick: [0, 6], snare: [12], fastSnare: [4, 12], rest: { hat: [4, 12] } };

const SLOW_DANCE: readonly Chord[] = ['Dm7', 'Bbmaj7', 'Em7b5', 'A7b9'];

/** From swing to metal: the riff, the drums and the weight all move a little further in each part. */
const PARTS = {
  intro: {
    chords: ['Dm7', 'Dm7', 'Em7b5', 'A7b9'],
    riffs: [RING, RING, HITS, SHOVE],
    lead: SLOW_DANCE.map((chord, i) => (i < 2 ? [] : rolling(chord, 0))),
    drums: [QUIET],
  },
  head: {
    chords: [...CIRCLE, ...CIRCLE],
    // The march sneaks in every other bar the second time around.
    riffs: [SWAGGER, SWAGGER, SWAGGER, TRIPLETS, SWAGGER, SWAGGER, SWAGGER, TRIPLETS, SWAGGER, MARCH, SWAGGER, MARCH, SWAGGER, MARCH, SWAGGER, MARCH],
    lead: HEAD,
    sung: () => true,
    vocals: ['G---G---........', '................', 'G---G---........', 'G-----------....'],
    drums: [HALF_TIME],
    heft: (bar) => (bar < 8 ? 0.15 : 0.3),
  },
  firstSolo: { chords: CIRCLE, riffs: [MARCH, SWAGGER, MARCH, MARCH], lead: FIRST_SOLO, drums: [HALF_TIME, HALF_TIME, MARCHING, MARCHING], heft: () => 0.45 },
  bridge: {
    chords: [...TWO_FIVE_ONE_MAJOR, 'Fmaj7', ...TWO_FIVE_ONE_MINOR, 'Dm7'],
    riffs: [HITS],
    lead: BALLAD,
    vocals: ['................', '........G---G---'],
    drums: [QUIET],
  },
  slowDance: {
    chords: SLOW_DANCE,
    riffs: [STOMP, MARCH, STOMP, MARCH],
    lead: SLOW_DANCE.map((chord) => rolling(chord, 7)),
    vocals: ['G-----------....', '................'],
    drums: [{ ...HALF_TIME, kick: [0, 10, 12], rest: { china: [0, 4, 8, 12] } }, MARCHING],
    heft: () => 0.7,
  },
  shout: {
    chords: CIRCLE,
    riffs: [MARCH, MARCH, MARCH, MARCH_END],
    lead: HEAD,
    sung: () => true,
    vocals: ['S-----------....', '............G---'],
    drums: [MARCHING, MARCHING, MARCHING, MARCHING, ROLLING, ROLLING, ROLLING, ROLLING],
    heft: () => 0.75,
  },
  bigSolo: {
    chords: [...TWO_FIVE_ONE_MINOR, 'Dm7', ...CIRCLE.slice(0, 4), ...TURNAROUND],
    riffs: [MARCH, MARCH, MARCH, MARCH_END],
    lead: BIG_SOLO,
    sung: (bar) => bar < 4 || bar >= 12,
    drums: [...Array<DrumBeat>(8).fill(ROLLING), ...Array<DrumBeat>(8).fill(SIX_EIGHT)],
    heft: (bar) => (bar < 8 ? 0.8 : 0.95),
  },
  finale: {
    chords: [...CIRCLE, ...TURNAROUND],
    riffs: [MARCH, MARCH, MARCH, MARCH_END],
    lead: [...HYMN, ...BIG_SOLO.slice(8)],
    sung: (bar) => bar < 8 || bar >= 12,
    vocals: ['G---G---G---....', '................', 'S-----------....', '................'],
    drums: [SIX_EIGHT],
    heft: () => 1,
  },
} satisfies Record<string, Part>;

/** From here on it is no longer a jazz club. */
const isEpic = (part: Part, bar: number): boolean => part === PARTS.finale || (part === PARTS.bigSolo && bar >= 8);

/** The highest note of the scale below the next root, so the bass leads into the next chord. */
function approach(chord: Chord, next: Chord): number {
  let pitch = rootOf(next) - 1;
  while (!scaleOver(chord).includes((pitch + 24) % 12)) pitch -= 1;
  return pitch;
}

/** What the trumpet plays: a step, a rung on the ladder of chord notes, and a length. The second bar is a breath. */
const TRUMPET: readonly Tune[] = [
  [[0, 2, 4], [6, 3, 2], [8, 4, 4], [14, 3, 2]],
  [[0, 2, 8]],
  [[2, 4, 4], [6, 5, 2], [8, 4, 2], [10, 3, 2], [12, 2, 4]],
  [[0, 3, 10]],
];

/** The song of level 2: slow and heavy, and all about the guitar solos. It begins as a shuffle, and ends as a march. */
export const jazzSong: Song = {
  swing: true,
  parts: PARTS,

  /** An old organ through a loudspeaker that spins. Short chords between the riffs, and the tune on top in the shout. */
  keysAt({ part, bar, step, chord }) {
    const notes: Note[] = [];
    const add = (instrument: Instrument, pitch: number, steps: number) =>
      notes.push({ member: 'keys', instrument, midi: MIDDLE_D + pitch, steps });
    if (isEpic(part, bar)) {
      // Everything at once: a wall of strings, the lowest pipes of the organ, and a bell for each six.
      if (step === 0) for (const pitch of ladder(chord, 0, 5)) add('strings', pitch, 16);
      if (step === 0) add('organ', ladder(chord, -12, 1)[0], 14);
      if (step % 8 === 0) add('bells', ladder(chord, 12, 4)[step === 0 ? 0 : 2], 8);
    }
    const held = part === PARTS.bridge || part === PARTS.slowDance || part === PARTS.intro;
    const comps = !isEpic(part, bar);
    if (step === 0 && comps) for (const pitch of ladder(chord, 0, 4)) add('organ', pitch, held ? 14 : 4);
    if (step === 6 && !held && comps) for (const pitch of ladder(chord, 0, 4)) add('organ', pitch, 6);
    if (part.sung?.(bar) && isEpic(part, bar)) for (const [start, pitch, steps] of tuneIn(part, bar)) if (start === step) add('choir', pitch + 12, steps);
    if (isEpic(part, bar) || part === PARTS.firstSolo || part === PARTS.bigSolo) return notes; // Stay out of the way of the guitar.
    if (part.sung?.(bar)) for (const [start, pitch, steps] of tuneIn(part, bar)) if (start === step) add('choir', pitch + 12, steps);
    if (!held && bar % 2 === 1 && step >= 8 && step % 4 !== 3) add('organ', ladder(chord, 12, 8)[THREES.indexOf(step) - 5], 1);
    return notes;
  },

  /** The house band: a walking bass, a cymbal, a piano with good manners, and a trumpet. */
  theirsAt({ bar, step, chord, next }) {
    const notes: Note[] = [];
    const add = (instrument: Instrument, midi: number, steps: number) => notes.push({ member: 'them', instrument, midi, steps, chord });
    if ([0, 4, 6, 8, 12, 14].includes(step)) add('ride', 0, 4);
    if (step === 4 || step === 12) add('pedalHat', 0, 1);
    if (step % 4 === 0) {
      const [root, third, fifth] = CHORDS[chord];
      const walk = [0, third - root, fifth - root].map((interval) => rootOf(chord) + interval);
      add('upright', LOW_D + (step === 12 ? approach(chord, next) : walk[step / 4]), 4);
    }
    if (step === (bar % 2 === 0 ? 0 : 2) || step === 6) for (const pitch of ladder(chord, 0, 4)) add('piano', MIDDLE_D + pitch, step === 6 ? 6 : 2);
    for (const [start, rung, steps] of TRUMPET[bar % 4]) if (start === step) add('trumpet', MIDDLE_D + ladder(chord, 7, 7)[rung], steps);
    return notes;
  },
};
