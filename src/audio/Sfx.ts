import type { GameEvent } from '../core/types';

interface Tone {
  wave: OscillatorType;
  from: number;
  to: number;
  seconds: number;
  volume: number;
  /** Seconds to wait. */
  after?: number;
}

/** Short sounds on top of the music. The enemies' shots sound like the music they come from. */
const SOUNDS = {
  // Three notes of a cheerful major chord.
  plink: [
    { wave: 'square', from: 740, to: 740, seconds: 0.05, volume: 0.035 },
    { wave: 'square', from: 932, to: 932, seconds: 0.05, volume: 0.035, after: 0.04 },
    { wave: 'square', from: 1109, to: 1109, seconds: 0.09, volume: 0.035, after: 0.08 },
  ],
  // The drop. You feel it before you hear it.
  wave: [
    { wave: 'sine', from: 95, to: 28, seconds: 0.7, volume: 0.5 },
    { wave: 'sawtooth', from: 190, to: 47, seconds: 0.35, volume: 0.1 },
  ],
  block: [
    { wave: 'square', from: 185, to: 740, seconds: 0.12, volume: 0.05 },
    { wave: 'square', from: 740, to: 185, seconds: 0.2, volume: 0.05, after: 0.12 },
  ],
  glowStick: [{ wave: 'triangle', from: 1480, to: 740, seconds: 0.1, volume: 0.08 }],
  // Two dry fingers.
  snap: [
    { wave: 'square', from: 2600, to: 1500, seconds: 0.025, volume: 0.05 },
    { wave: 'triangle', from: 1250, to: 900, seconds: 0.05, volume: 0.09 },
  ],
  // The thickest string in the room.
  bounce: [
    { wave: 'triangle', from: 98, to: 55, seconds: 0.5, volume: 0.4 },
    { wave: 'sawtooth', from: 147, to: 73, seconds: 0.12, volume: 0.06 },
  ],
  kiss: [
    { wave: 'sine', from: 500, to: 1500, seconds: 0.09, volume: 0.09 },
    { wave: 'triangle', from: 880, to: 1175, seconds: 0.3, volume: 0.07, after: 0.1 },
  ],
  brass: [
    { wave: 'sawtooth', from: 440, to: 466, seconds: 0.13, volume: 0.05 },
    { wave: 'sawtooth', from: 587, to: 622, seconds: 0.13, volume: 0.05 },
    { wave: 'sawtooth', from: 698, to: 740, seconds: 0.13, volume: 0.04 },
  ],
  // Rat-a-tat.
  toot: [
    { wave: 'square', from: 330, to: 294, seconds: 0.05, volume: 0.05 },
    { wave: 'sawtooth', from: 494, to: 440, seconds: 0.07, volume: 0.05, after: 0.04 },
  ],
  sober: [
    { wave: 'triangle', from: 294, to: 587, seconds: 0.2, volume: 0.16 },
    { wave: 'triangle', from: 370, to: 740, seconds: 0.25, volume: 0.14, after: 0.1 },
  ],
  // A saxophone that means it. The two notes don't get along.
  blueNote: [
    { wave: 'sawtooth', from: 392, to: 415, seconds: 0.14, volume: 0.05 },
    { wave: 'sawtooth', from: 554, to: 587, seconds: 0.14, volume: 0.04 },
  ],
  star: [
    { wave: 'sine', from: 1568, to: 1568, seconds: 0.5, volume: 0.05 },
    { wave: 'sine', from: 2093, to: 2093, seconds: 0.5, volume: 0.03 },
  ],
  page: [{ wave: 'triangle', from: 900, to: 200, seconds: 0.18, volume: 0.09 }],
  quote: [{ wave: 'square', from: 2400, to: 1800, seconds: 0.03, volume: 0.06 }],
  boom: [
    { wave: 'sine', from: 130, to: 32, seconds: 0.45, volume: 0.55 },
    { wave: 'triangle', from: 210, to: 50, seconds: 0.16, volume: 0.25 },
  ],
  // A pick scraped along the strings.
  solo: [
    { wave: 'sawtooth', from: 300, to: 2400, seconds: 0.16, volume: 0.07 },
    { wave: 'sawtooth', from: 2400, to: 587, seconds: 0.4, volume: 0.07, after: 0.16 },
  ],
  converted: [
    { wave: 'triangle', from: 294, to: 294, seconds: 0.1, volume: 0.1 },
    { wave: 'triangle', from: 440, to: 440, seconds: 0.14, volume: 0.1, after: 0.05 },
  ],
  joined: [
    { wave: 'triangle', from: 294, to: 587, seconds: 0.16, volume: 0.2 },
    { wave: 'triangle', from: 440, to: 880, seconds: 0.3, volume: 0.2, after: 0.12 },
  ],
  // A string that snaps.
  fellOff: [
    { wave: 'sawtooth', from: 1400, to: 90, seconds: 0.4, volume: 0.16 },
    { wave: 'square', from: 200, to: 60, seconds: 0.25, volume: 0.1 },
  ],
  // A power chord he didn't mean to enjoy.
  swayed: [
    { wave: 'sawtooth', from: 147, to: 147, seconds: 0.5, volume: 0.14 },
    { wave: 'sawtooth', from: 220, to: 220, seconds: 0.5, volume: 0.12 },
    { wave: 'triangle', from: 587, to: 880, seconds: 0.35, volume: 0.12, after: 0.08 },
  ],
  leftBand: [{ wave: 'triangle', from: 330, to: 110, seconds: 0.6, volume: 0.16 }],
  muted: [
    { wave: 'sawtooth', from: 900, to: 150, seconds: 0.12, volume: 0.12 },
    { wave: 'sawtooth', from: 150, to: 700, seconds: 0.1, volume: 0.1, after: 0.12 },
  ],
  encore: [
    { wave: 'triangle', from: 147, to: 294, seconds: 0.5, volume: 0.25 },
    { wave: 'triangle', from: 220, to: 440, seconds: 0.7, volume: 0.25, after: 0.2 },
  ],
} satisfies Record<string, Tone[]>;

export type SoundName = keyof typeof SOUNDS;

export const soundFor = (event: GameEvent): SoundName | null => {
  if (event.type === 'enemyShot') return event.kind === 'hollowStar' ? null : event.kind;
  return event.type in SOUNDS ? (event.type as SoundName) : null;
};

export class Sfx {
  constructor(
    private readonly context: BaseAudioContext,
    private readonly output: AudioNode,
  ) {}

  play(name: SoundName): void {
    for (const { wave, from, to, seconds, volume, after = 0 } of SOUNDS[name] as readonly Tone[]) {
      const start = this.context.currentTime + after;
      const tone = new OscillatorNode(this.context, { type: wave, frequency: from });
      tone.frequency.setValueAtTime(from, start);
      tone.frequency.exponentialRampToValueAtTime(to, start + seconds);
      const fade = new GainNode(this.context, { gain: 0 });
      fade.gain.setValueAtTime(volume, start);
      fade.gain.exponentialRampToValueAtTime(0.001, start + seconds);
      tone.connect(fade).connect(this.output);
      tone.start(start);
      tone.stop(start + seconds);
    }
  }
}
