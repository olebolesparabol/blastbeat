/**
 * Chords in D minor. The notes are half notes above D, so A is 7 and the C sharp in A7 is 11.
 * Everyone plays from the same chords: the riffs, the arpeggios, the strings, and the festival's own music.
 */
export const CHORDS = {
  Dm: [0, 3, 7],
  F: [3, 7, 10],
  Gm: [5, 8, 12],
  Am: [7, 10, 14],
  A7: [7, 11, 14],
  Bb: [8, 12, 15],
  C: [10, 14, 17],
} satisfies Record<string, readonly number[]>;

export type Chord = keyof typeof CHORDS;

/** The famous ones from Japan. You have heard them in a hundred anime openings. */
const KOMURO: readonly Chord[] = ['Dm', 'Bb', 'C', 'F']; // 6-4-5-1. Driving, always on its way somewhere.
const ROYAL_ROAD: readonly Chord[] = ['Bb', 'C', 'Am', 'Dm']; // 4-5-3-6. Longing that almost gets there.
const MARUNOUCHI: readonly Chord[] = ['Bb', 'A7', 'Dm', 'F']; // 4-3-6-1. Elegant and a little dramatic.

/** One chord for each bar. */
export const PROGRESSIONS = {
  intro: [...KOMURO, 'Dm', 'Bb', 'C', 'A7'],
  verse: [...KOMURO, ...KOMURO, ...KOMURO, 'Gm', 'Bb', 'C', 'A7'],
  chorus: [...ROYAL_ROAD, 'Gm', 'C', 'F', 'A7'],
  breakdown: [...ROYAL_ROAD, 'Bb', 'C', 'Dm', 'A7'],
  solo: [...MARUNOUCHI, ...MARUNOUCHI, ...MARUNOUCHI, 'Bb', 'A7', 'Dm', 'A7'],
  finale: [...KOMURO, 'Gm', 'Bb', 'C', 'A7', ...ROYAL_ROAD, 'Gm', 'C', 'F', 'A7'],
} satisfies Record<string, readonly Chord[]>;

/** The scale, with a C sharp instead of C over A7, because that is what pulls it home to D. */
export const scaleOver = (chord: Chord): readonly number[] => [0, 2, 3, 5, 7, 8, chord === 'A7' ? 11 : 10];

/** The second voice: two steps down the scale from the melody. */
export function thirdBelow(pitch: number, chord: Chord): number {
  const scale = scaleOver(chord);
  const octave = Math.floor(pitch / 12);
  const place = scale.findIndex((note) => note >= pitch - octave * 12);
  const below = (place === -1 ? scale.length : place) + octave * scale.length - 2;
  const wrapped = ((below % scale.length) + scale.length) % scale.length;
  return scale[wrapped] + Math.floor(below / scale.length) * 12;
}

/** The notes of a chord as a ladder over several octaves, starting at or just above `from`. */
export function ladder(chord: Chord, from: number, rungs: number): number[] {
  const notes: number[] = [];
  for (let pitch = from; notes.length < rungs; pitch++) {
    if (CHORDS[chord].some((note) => (((pitch - note) % 12) + 12) % 12 === 0)) notes.push(pitch);
  }
  return notes;
}
