import { describe, expect, it } from 'vitest';
import { GUITAR_PARTS, notesAt } from '../../src/song/riffs';
import { SECTION_STARTS, SECTIONS } from '../../src/song/structure';

const lastBar = SECTION_STARTS.at(-1)! + SECTIONS.at(-1)!.bars;
const song = Array.from({ length: lastBar * 16 }, (_, step) => ({ step, notes: notesAt(step) }));

describe('the song', () => {
  it('has a guitar part of whole bars that fits every section', () => {
    for (const { part, bars, name } of SECTIONS) {
      expect(GUITAR_PARTS[part].every((bar) => bar.length === 16), name).toBe(true);
      expect(bars % GUITAR_PARTS[part].length, name).toBe(0);
    }
  });

  it('counts in with four sticks', () => {
    const countIn = Array.from({ length: 16 }, (_, i) => notesAt(i - 16)).flat();
    expect(countIn.map(({ instrument }) => instrument)).toEqual(['sticks', 'sticks', 'sticks', 'sticks']);
  });

  it('stays in the key, apart from the notes that are meant to hurt', () => {
    const minor = [0, 2, 3, 5, 7, 8, 10, 11]; // With C sharp, which pulls towards the D.
    const wrong = song.flatMap(({ step, notes }) =>
      notes.filter(({ midi }) => midi > 0 && !minor.includes((midi - 38 + 48) % 12)).map(({ instrument, midi }) => `${step} ${instrument} ${midi}`),
    );
    const breakdown = SECTION_STARTS[SECTIONS.findIndex(({ part }) => part === 'breakdown')] * 16;
    expect(wrong.filter((text) => parseInt(text) < breakdown || parseInt(text) >= breakdown + 8 * 16)).toEqual([]);
  });

  it('has a blastbeat on every sixteenth, to match the bullets', () => {
    for (const { step, notes } of song) {
      expect(notes.some(({ when, instrument }) => when === 'blast' && instrument !== 'crash'), `step ${step}`).toBe(true);
    }
  });

  it('gives every member something to do in the chorus', () => {
    const start = SECTION_STARTS[2] * 16;
    const members = new Set(song.slice(start, start + 128).flatMap(({ notes }) => notes.map(({ member }) => member)));
    expect([...members].sort()).toEqual(['bass', 'drums', 'keys', 'lead', 'rhythm', 'vocals']);
  });
});
