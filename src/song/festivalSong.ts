import { STEPS_PER_BAR } from '../core/Beat';
import { ladder, type Chord } from './chords';
import { LOW_D, MIDDLE_D, rootOf, tuneIn, type DrumBeat, type Instrument, type Note, type Part, type Song, type Tune } from './Song';

/** The famous progressions from Japan. You have heard them in a hundred anime openings. */
const KOMURO: readonly Chord[] = ['Dm', 'Bb', 'C', 'F']; // 6-4-5-1. Driving, always on its way somewhere.
const ROYAL_ROAD: readonly Chord[] = ['Bb', 'C', 'Am', 'Dm']; // 4-5-3-6. Longing that almost gets there.
const MARUNOUCHI: readonly Chord[] = ['Bb', 'A7', 'Dm', 'F']; // 4-3-6-1. Elegant and a little dramatic.

const INTRO: readonly Chord[] = [...KOMURO, 'Dm', 'Bb', 'C', 'A7'];
const VERSE: readonly Chord[] = [...KOMURO, ...KOMURO, ...KOMURO, 'Gm', 'Bb', 'C', 'A7'];
const CHORUS: readonly Chord[] = [...ROYAL_ROAD, 'Gm', 'C', 'F', 'A7'];
const BREAKDOWN: readonly Chord[] = [...ROYAL_ROAD, 'Bb', 'C', 'Dm', 'A7'];
const SOLO: readonly Chord[] = [...MARUNOUCHI, ...MARUNOUCHI, ...MARUNOUCHI, 'Bb', 'A7', 'Dm', 'A7'];
const FINALE: readonly Chord[] = [...KOMURO, 'Gm', 'Bb', 'C', 'A7', ...CHORUS];

const RING = 'R---------------';
const PUSH = 'R-------R-R-R-R-';
const GALLOP = 'R-ooR-ooR-ooR-R-';
const SKIP = 'R-ooo-R-ooR-R-oo';
const ANTHEM = 'R---R-ooR---R-R-';
const STRIDE = 'R-R-R-R-R-R-R-R-';
const HEAVY = 'R--o--R-....oo--';

const repeat = <T>(times: number, ...items: T[]): T[] => Array.from({ length: times }, () => items).flat();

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
  ...SOLO.slice(8, 14).map((chord) => arpeggio(chord, SWEEP, -4)),
  [[0, 24, 8], [8, 22, 4], [12, 20, 4]],
  [[0, 19, 6], [6, 20, 2], [8, 23, 8]],
];

const EVEN = [0, 2, 4, 6, 8, 10, 12, 14];
const BACKBEAT = { snare: [4, 12], fastSnare: [2, 6, 10, 14] };
/** The kicks follow the riff. */
const DRIVING: DrumBeat = { kick: [0, 2, 3, 6, 8, 10, 11, 14], ...BACKBEAT, rest: { hat: EVEN } };

const PARTS = {
  intro: {
    chords: INTRO,
    riffs: [...repeat(3, RING, PUSH), PUSH, STRIDE],
    lead: INTRO.map((chord) => arpeggio(chord, ROLL, 0)),
    drums: [{ kick: [0, 3, 6, 8, 11, 14], snare: [], fastSnare: [4, 12], rest: { tom: [3, 6, 11, 14] } }],
  },
  verse: {
    chords: VERSE,
    riffs: [...repeat(2, GALLOP, SKIP, GALLOP, ANTHEM), ...repeat(2, GALLOP, GALLOP, SKIP, STRIDE)],
    lead: VERSE.map((chord, bar) => arpeggio(chord, bar < 8 ? ROLL : CASCADE, 0)),
    vocals: ['G---G-G---......', '........G-G-G---', 'G---G-G---......', 'G-------S-------'],
    drums: [DRIVING],
  },
  chorus: {
    chords: CHORUS,
    riffs: [...repeat(7, ANTHEM), STRIDE],
    lead: CHORUS_TUNE,
    sung: () => true,
    vocals: ['S---------------', '--------....G-G-', 'S---------------', '--------....G-G-'],
    drums: [{ kick: EVEN, ...BACKBEAT, rest: { hat: [2, 6, 10, 14], crash: [8] } }],
  },
  breakdown: {
    chords: BREAKDOWN,
    riffs: [...repeat(7, HEAVY), 'R-------R-R-R-R-'],
    lead: BREAKDOWN.map((chord) => arpeggio(chord, ROLL, 7)),
    vocals: ['G-----------....', '................', 'G-----------....', 'S---------------'],
    drums: [{ kick: [0, 3, 6, 12, 13], snare: [8], fastSnare: [4, 12], rest: { hat: [0, 4, 8, 12] } }],
  },
  solo: { chords: SOLO, riffs: [GALLOP], lead: SOLO_TUNE, sung: (bar) => bar < 4, drums: [DRIVING] },
  finale: {
    chords: FINALE,
    riffs: [...repeat(8, STRIDE), ...repeat(7, ANTHEM), STRIDE],
    lead: [...FINALE.slice(0, 8).map((chord) => arpeggio(chord, CASCADE, 0)), ...CHORUS_TUNE],
    sung: (bar) => bar >= 8,
    vocals: ['G-G-G---G-G-G---', '................', 'S---------------', '--------........'],
    drums: [{ kick: EVEN, ...BACKBEAT, rest: { hat: EVEN } }],
  },
} satisfies Record<string, Part>;

/** The song of level 1: fast, melodic and full of arpeggios. */
export const festivalSong: Song = {
  swing: false,
  parts: PARTS,

  /** A place of their own above the guitars: wide chords, a bell arpeggio, and the tune in the choir. */
  keysAt({ part, bar, step, chord }) {
    const notes: Note[] = [];
    const add = (instrument: Instrument, pitch: number, steps: number) =>
      notes.push({ member: 'keys', instrument, midi: MIDDLE_D + pitch, steps });
    if (step === 0) for (const pitch of ladder(chord, 5, 4)) add('strings', pitch, 16);
    if (part === PARTS.solo) return notes; // Stay out of the way of the guitar.
    const rungs = part === PARTS.breakdown ? ROLL : CASCADE;
    const every = STEPS_PER_BAR / rungs.length;
    if (step % every === 0) add('bells', ladder(chord, 12, 8)[rungs[step / every]], every);
    if (part.sung?.(bar)) for (const [start, pitch, steps] of tuneIn(part, bar)) if (start === step) add('choir', pitch + 12, steps);
    return notes;
  },

  /** Bright, bouncy and at half the speed. */
  theirsAt({ bar, step, chord }) {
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
  },
};
