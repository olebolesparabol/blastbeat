import { describe, expect, it } from 'vitest';
import { barOf } from '../../src/core/Beat';
import { CHORDS, PROGRESSIONS, scaleOver, thirdBelow } from '../../src/song/chords';
import { GUITAR_PARTS, notesAt } from '../../src/song/riffs';
import { SECTION_STARTS, SECTIONS, sectionAt } from '../../src/song/structure';

const lastBar = SECTION_STARTS.at(-1)! + SECTIONS.at(-1)!.bars;
const song = Array.from({ length: lastBar * 16 }, (_, step) => ({ step, notes: notesAt(step) }));
const chordAt = (step: number) => {
  const { section, barInSection } = sectionAt(barOf(step));
  return PROGRESSIONS[section.part][barInSection];
};
const above = (midi: number) => (midi - 38 + 48) % 12;

describe('the song', () => {
  it('has a chord for every bar, and riffs of whole bars', () => {
    for (const { part, bars, name } of SECTIONS) {
      expect(PROGRESSIONS[part], name).toHaveLength(bars);
      expect(GUITAR_PARTS[part].every((bar) => bar.length === 16), name).toBe(true);
      expect(bars % GUITAR_PARTS[part].length, name).toBe(0);
    }
  });

  it('counts in with four sticks', () => {
    const countIn = Array.from({ length: 16 }, (_, i) => notesAt(i - 16)).flat();
    expect(countIn.map(({ instrument }) => instrument)).toEqual(['sticks', 'sticks', 'sticks', 'sticks']);
  });

  it('never plays a note outside the scale of its chord', () => {
    const wrong = song.flatMap(({ step, notes }) =>
      notes
        .filter(({ midi, instrument }) => midi > 0 && instrument !== 'stab' && !scaleOver(chordAt(step)).includes(above(midi)))
        .map(({ instrument, midi }) => `bar ${barOf(step)} ${chordAt(step)} ${instrument} ${midi}`),
    );
    expect(wrong).toEqual([]);
  });

  it('plays the arpeggios, the bells and the strings on the notes of the chord', () => {
    for (const { step, notes } of song) {
      const chord = CHORDS[chordAt(step)].map((note) => note % 12);
      for (const { instrument, midi } of notes) {
        if (instrument === 'bells' || instrument === 'strings' || instrument === 'pluck') expect(chord).toContain(above(midi));
      }
    }
  });

  it('has a second voice that follows two steps below the first', () => {
    expect(thirdBelow(12, 'Dm')).toBe(8);
    expect(thirdBelow(15, 'Bb')).toBe(12);
    expect(thirdBelow(14, 'A7')).toBe(11);
    expect(thirdBelow(0, 'C')).toBe(-4);
  });

  const drums = (step: number, gear: 'slow' | 'fast', instrument: string) =>
    notesAt(step).filter((note) => note.instrument === instrument && (note.when ?? gear) === gear).length;

  it('has a kick on every sixteenth while you shoot, to match the bullets', () => {
    for (const { step } of song) expect(drums(step, 'fast', 'kick'), `step ${step}`).toBe(1);
  });

  it('keeps the beat when you press or let go: only the feet and the snare change', () => {
    for (const { step, notes } of song) {
      const changing = notes.filter(({ when }) => when).map(({ instrument }) => instrument);
      expect(changing.every((instrument) => instrument === 'kick' || instrument === 'snare'), `step ${step}`).toBe(true);
      if (drums(step, 'slow', 'kick')) expect(notes.some(({ instrument, soft }) => instrument === 'kick' && !soft)).toBe(true);
    }
  });

  it('plays the snare twice as often while you shoot', () => {
    const verse = SECTION_STARTS[1] * 16;
    const count = (gear: 'slow' | 'fast') => Array.from({ length: 16 }, (_, i) => drums(verse + i, gear, 'snare')).reduce((a, b) => a + b);
    expect([count('slow'), count('fast')]).toEqual([2, 4]);
  });

  it('gives everyone something to do in the chorus', () => {
    const start = SECTION_STARTS[2] * 16;
    const members = new Set(song.slice(start, start + 128).flatMap(({ notes }) => notes.map(({ member }) => member)));
    expect([...members].sort()).toEqual(['bass', 'drums', 'keys', 'lead', 'rhythm', 'them', 'vocals']);
  });
});
