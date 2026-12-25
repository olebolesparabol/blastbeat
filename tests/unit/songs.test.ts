import { describe, expect, it } from 'vitest';
import { barOf } from '../../src/core/Beat';
import { LEVELS } from '../../src/levels';
import { festival } from '../../src/levels/festival';
import { jazzClub } from '../../src/levels/jazzClub';
import { sectionAt, startsOf } from '../../src/levels/Level';
import { CHORDS, scaleOver, thirdBelow } from '../../src/song/chords';
import { notesAt, pulseOf } from '../../src/song/Song';

const above = (midi: number) => (midi - 38 + 48) % 12;

describe.each(LEVELS)('the song of $name', (level) => {
  const lastBar = startsOf(level).at(-1)! + level.sections.at(-1)!.bars;
  const song = Array.from({ length: lastBar * 16 }, (_, step) => ({ step, notes: notesAt(level, step) }));
  const placeOf = (step: number) => {
    const { section, barInSection } = sectionAt(level, barOf(step));
    return { part: level.song.parts[section.part], barInSection };
  };
  const chordAt = (step: number) => {
    const { part, barInSection } = placeOf(step);
    return part.chords[barInSection];
  };
  const drums = (step: number, gear: 'slow' | 'fast', instrument: string) =>
    notesAt(level, step).filter((note) => note.instrument === instrument && (note.when ?? gear) === gear).length;
  const pulse = pulseOf(level.song);

  it('has riffs of whole bars that fit their part', () => {
    for (const { part, bars, name } of level.sections) {
      const { riffs, lead } = level.song.parts[part];
      expect(riffs.every((bar) => bar.length === 16), name).toBe(true);
      expect(bars % riffs.length, name).toBe(0);
      expect(bars % lead.length, name).toBe(0);
    }
  });

  it('counts in with four sticks', () => {
    const countIn = Array.from({ length: 16 }, (_, i) => notesAt(level, i - 16)).flat();
    expect(countIn.map(({ instrument }) => instrument)).toEqual(['sticks', 'sticks', 'sticks', 'sticks']);
  });

  it('only uses the steps of its own pulse', () => {
    expect(song.filter(({ step, notes }) => notes.length > 0 && !pulse.includes(step % 16)).map(({ step }) => step)).toEqual([]);
  });

  it('never plays a note outside the scale of its chord', () => {
    const wrong = song.flatMap(({ step, notes }) =>
      notes
        .filter(({ midi, instrument }) => midi > 0 && instrument !== 'stab' && !allowedOver(chordAt(step), instrument).includes(above(midi)))
        .map(({ instrument, midi }) => `bar ${barOf(step)} ${chordAt(step)} ${instrument} ${midi}`),
    );
    expect(wrong).toEqual([]);
  });

  it('plays the chords and the bells on the notes of the chord', () => {
    for (const { step, notes } of song) {
      const chord = CHORDS[chordAt(step)].map((note) => note % 12);
      for (const { instrument, midi } of notes) {
        if (['bells', 'strings', 'pluck', 'organ', 'piano'].includes(instrument)) expect(chord).toContain(above(midi));
      }
    }
  });

  it('has a kick for every bullet while you shoot', () => {
    for (const { step } of song) expect(drums(step, 'fast', 'kick'), `step ${step}`).toBe(pulse.includes(step % 16) ? 1 : 0);
  });

  it('keeps the beat when you press or let go: only the feet and the snare change', () => {
    for (const { step, notes } of song) {
      const changing = notes.filter(({ when }) => when).map(({ instrument }) => instrument);
      expect(changing.every((instrument) => instrument === 'kick' || instrument === 'snare'), `step ${step}`).toBe(true);
      if (drums(step, 'slow', 'kick')) expect(notes.some(({ instrument, soft }) => instrument === 'kick' && !soft)).toBe(true);
    }
  });

  it('plays the snare twice as often while you shoot', () => {
    const start = startsOf(level)[1] * 16;
    const count = (gear: 'slow' | 'fast') => Array.from({ length: 16 }, (_, i) => drums(start + i, gear, 'snare')).reduce((a, b) => a + b);
    expect(count('fast')).toBe(count('slow') * 2);
  });

  it('has a moment where everyone plays', () => {
    const everyone = startsOf(level).map((bar) => new Set(song.slice(bar * 16, bar * 16 + 128).flatMap(({ notes }) => notes.map(({ member }) => member))).size);
    expect(Math.max(...everyone)).toBe(7);
  });
});

/** A soloist may bend into the blue note over the home chord. That is what it is for. */
const allowedOver = (chord: Parameters<typeof scaleOver>[0], instrument: string): readonly number[] =>
  chord === 'Dm7' && instrument === 'solo' ? [...scaleOver(chord), 6] : scaleOver(chord);

describe('the song of the jazz club', () => {
  const steps = (section: string, bar: number) => {
    const start = (startsOf(jazzClub)[jazzClub.sections.findIndex(({ name }) => name === section)] + bar) * 16;
    // The twelve even notes of a bar that swings.
    return pulseOf(jazzClub.song).map((step) => notesAt(jazzClub, start + step));
  };
  const written = (section: string, bar: number, symbols: Record<string, string>) =>
    steps(section, bar)
      .map((notes) => Object.entries(symbols).find(([instrument]) => notes.some((note) => note.instrument === instrument && note.when !== 'slow' && !note.soft))?.[1] ?? '.')
      .join(' ');

  it('ends with a march: duuh d d d d, duuh d d d d', () => {
    expect(written('Don Whiskers', 0, { chord: 'duuh', chug: 'd' })).toBe('duuh . d d d d duuh . d d d d');
  });

  it('ends with drums in a straight six: d d d tsch d d, d d d tsch d d', () => {
    expect(written('Don Whiskers', 0, { snare: 'tsch', kick: 'd' })).toBe('d d d tsch d d d d d tsch d d');
  });

  it('gets there little by little', () => {
    const heft = jazzClub.sections.flatMap(({ part, bars }) => Array.from({ length: bars }, (_, bar) => jazzClub.song.parts[part].heft?.(bar))).filter((value) => value !== undefined);
    expect(heft).toEqual([...heft].sort((a, b) => a - b));
    expect(heft.at(-1)).toBe(1);
    expect(written('The head', 0, { chord: 'duuh', chug: 'd' })).not.toBe(written('Don Whiskers', 0, { chord: 'duuh', chug: 'd' }));
  });
});

describe('harmony', () => {
  it('has a second voice that follows two steps below the first', () => {
    expect(thirdBelow(12, 'Dm')).toBe(8);
    expect(thirdBelow(15, 'Bb')).toBe(12);
    expect(thirdBelow(14, 'A7')).toBe(11);
    expect(thirdBelow(0, 'C')).toBe(-4);
  });

  it('is fast and straight at the festival', () => {
    expect(pulseOf(festival.song)).toHaveLength(16);
  });
});
