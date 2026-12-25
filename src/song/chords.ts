/**
 * Chords in D minor. The notes are half notes above D, so A is 7 and the C sharp in A7 is 11.
 * Everyone plays from the same chords: the riffs, the arpeggios, the keyboards, and the music that was there first.
 */
export const CHORDS = {
  Dm: [0, 3, 7],
  F: [3, 7, 10],
  Gm: [5, 8, 12],
  Am: [7, 10, 14],
  A7: [7, 11, 14],
  Bb: [8, 12, 15],
  C: [10, 14, 17],
  // Four notes, for the jazz club.
  Dm7: [0, 3, 7, 10],
  Em7b5: [2, 5, 8, 12],
  Fmaj7: [3, 7, 10, 14],
  Gm7: [5, 8, 12, 15],
  A7b9: [7, 11, 14, 17, 20],
  Bbmaj7: [8, 12, 15, 19],
  C7: [10, 14, 17, 20],
} satisfies Record<string, readonly number[]>;

export type Chord = keyof typeof CHORDS;

/** True for the chord that sounds like something is about to go wrong. */
export const hasFlatFifth = (chord: Chord): boolean => chord.endsWith('b5');

/** The scale, with a C sharp instead of C over A7, because that is what pulls it home to D. */
export const scaleOver = (chord: Chord): readonly number[] => [0, 2, 3, 5, 7, 8, chord.startsWith('A7') ? 11 : 10];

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
