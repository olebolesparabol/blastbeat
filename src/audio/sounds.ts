/**
 * Sounds made from scratch as lists of samples, so the project needs no recordings and no licences.
 * Each function returns the samples of one hit or one plucked string.
 */
type Samples = Float32Array<ArrayBuffer>;

function make(rate: number, seconds: number, sample: (time: number, index: number) => number): Samples {
  const samples: Samples = new Float32Array(Math.floor(rate * seconds));
  for (let i = 0; i < samples.length; i++) samples[i] = sample(i / rate, i);
  return samples;
}

const SINE = Float32Array.from({ length: 8192 }, (_, i) => Math.sin((i / 8192) * 2 * Math.PI));
/** A sine from a table, because some of these sounds need millions of them. 1 is a full turn. */
const sine = (turns: number): number => SINE[((turns - Math.floor(turns)) * 8192) | 0];

const noise = (): number => Math.random() * 2 - 1;
/** Rounds off peaks like an overloaded amplifier, which makes a sound feel louder than it is. */
const drive = (value: number, amount: number): number => Math.tanh(value * amount);

/** Lets only the quick changes through: what is left of noise is a hiss. */
function hiss(): (input: number) => number {
  let before = 0;
  let output = 0;
  return (input) => {
    output = 0.72 * (output + input - before);
    before = input;
    return output;
  };
}

/** What the hand does while the string rings. */
export type Damping = 'open' | 'muted' | 'thud';
/** How much is left after each round, and how bright the pick is. */
const DAMPING: Record<Damping, { keep: number; softness: number }> = {
  open: { keep: 0.9965, softness: 0.75 },
  muted: { keep: 0.955, softness: 0.35 },
  thud: { keep: 0.975, softness: 0.2 },
};

/**
 * A plucked string (the Karplus-Strong method): a burst of noise goes round and round in a loop as long as one
 * wave of the note, and loses a little each time, just as a real string does. A muted string loses much more.
 */
export function pluck(rate: number, midi: number, seconds: number, damping: Damping): Samples {
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const loop = rate / frequency - 0.5; // The averaging below delays by half a sample.
  const whole = Math.floor(loop);
  const part = loop - whole;
  const { keep, softness } = DAMPING[damping];

  const samples: Samples = new Float32Array(Math.floor(rate * seconds));
  let smooth = 0;
  const burst = Array.from({ length: whole + 2 }, () => (smooth += (noise() - smooth) * softness));
  // Picking near the bridge cancels some overtones, which gives the attack its bite.
  const pick = Math.max(1, Math.floor(whole * 0.12));
  const at = (i: number): number => (i < 0 ? 0 : samples[i]);
  for (let i = 0; i < samples.length; i++) {
    const start = i < burst.length ? burst[i] - (i >= pick ? burst[i - pick] : 0) : 0;
    const older = at(i - whole) * (1 - part) + at(i - whole - 1) * part;
    const oldest = at(i - whole - 1) * (1 - part) + at(i - whole - 2) * part;
    samples[i] = start + keep * 0.5 * (older + oldest);
  }
  return samples;
}

/** Root, fifth and octave (or a tritone instead of the fifth, when it has to sound evil), which is all a metal chord needs. Any more turns to mud once it is distorted. */
export function powerChord(rate: number, midi: number, damping: Damping, fifth: number): Samples {
  const seconds = damping === 'open' ? 2.8 : 0.4;
  const strings = [0, fifth, 12].map((interval) => pluck(rate, midi + interval, seconds, damping));
  return strings[0].map((sample, i) => (sample + strings[1][i] * 0.8 + strings[2][i] * 0.55) * 0.5);
}

export const DRUMS = {
  /** A falling tone, with a click on top so it is heard through the guitars. */
  kick: (rate: number) => {
    let phase = 0;
    return make(rate, 0.24, (t) => {
      phase += (48 + 150 * Math.exp(-t * 42)) / rate;
      const click = noise() * Math.exp(-t * 420) * 0.7 + Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t * 260) * 0.45;
      return drive(Math.sin(2 * Math.PI * phase) * Math.exp(-t * 15) + click, 1.8) * 0.9;
    });
  },
  snare: (rate: number) => {
    const wires = hiss();
    return make(rate, 0.24, (t) => {
      const skin = (Math.sin(2 * Math.PI * 196 * t) + 0.6 * Math.sin(2 * Math.PI * 331 * t)) * Math.exp(-t * 30);
      return drive(skin * 0.8 + wires(noise()) * Math.exp(-t * 19) * 1.1, 1.9) * 0.75;
    });
  },
  tom: (rate: number) => {
    let phase = 0;
    return make(rate, 0.35, (t) => {
      phase += (92 + 70 * Math.exp(-t * 22)) / rate;
      return drive(Math.sin(2 * Math.PI * phase) * Math.exp(-t * 9) + noise() * Math.exp(-t * 160) * 0.4, 1.5) * 0.8;
    });
  },
  hat: (rate: number) => {
    const metal = hiss();
    const thin = hiss();
    return make(rate, 0.07, (t) => thin(metal(noise())) * Math.exp(-t * 65));
  },
  crash: (rate: number) => {
    const metal = hiss();
    return make(rate, 1.8, (t) => {
      const ring = [3137, 4211, 5563, 7019].reduce((sum, f) => sum + Math.sin(2 * Math.PI * f * t), 0) * 0.05;
      return (metal(noise()) + ring) * (Math.exp(-t * 3) * 0.6 + Math.exp(-t * 28) * 0.5);
    });
  },
  /** A cymbal that somebody has sat on. */
  china: (rate: number) => {
    const metal = hiss();
    return make(rate, 1.1, (t) => {
      const ring = [487, 911, 1373, 2089, 3301].reduce((sum, f, i) => sum + Math.sin(2 * Math.PI * f * t + i), 0) * 0.09;
      return drive((metal(noise()) + ring) * (Math.exp(-t * 5) * 0.8 + Math.exp(-t * 40) * 0.6), 1.4);
    });
  },
  sticks: (rate: number) =>
    make(rate, 0.06, (t) => (Math.sin(2 * Math.PI * 2350 * t) + 0.5 * Math.sin(2 * Math.PI * 3720 * t)) * Math.exp(-t * 110) * 0.7),
};

/** The echo of a big hall: noise that dies away, a little different in each ear. */
export const hall = (rate: number): [Samples, Samples] => {
  const side = () => {
    let dark = 0;
    return make(rate, 2.2, (t) => (dark += (noise() - dark) * 0.45) * Math.exp(-t * 2.6));
  };
  return [side(), side()];
};

export const longNoise = (rate: number): Samples => make(rate, 2, noise);

const pitch = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** A struck bell: a few pure tones, where the high ones die away first. It cuts through guitars without being loud. */
export function bell(rate: number, midi: number): Samples {
  const base = pitch(midi);
  const partials = [[1, 1, 3.5], [2, 0.6, 5], [3, 0.35, 7], [4.2, 0.25, 11], [6.8, 0.12, 18]];
  return make(rate, 1.1, (t) => {
    const ring = partials.reduce((sum, [ratio, level, decay]) => sum + level * sine(base * ratio * t) * Math.exp(-t * decay), 0);
    return ring * 0.45 * Math.min(1, t * 900);
  });
}

/** A whole chord on a stack of slightly out of tune synthesizers. This one sound carries half of all festivals. */
export function superSaw(rate: number, midis: readonly number[], seconds: number): Samples {
  const voices = midis.flatMap((midi) => [-0.14, -0.07, 0, 0.08, 0.15].map((detune) => ({ step: pitch(midi + detune) / rate, phase: Math.random() })));
  let smooth = 0;
  return make(rate, seconds, (t) => {
    let sum = 0;
    for (const voice of voices) {
      voice.phase += voice.step;
      if (voice.phase >= 1) voice.phase -= 1;
      sum += voice.phase * 2 - 1;
    }
    smooth += (sum / Math.sqrt(voices.length) - smooth) * 0.55; // Takes the edge off.
    return smooth * 0.3 * Math.min(1, t * 200) * Math.min(1, (seconds - t) * 30);
  });
}

export const CLUB = {
  clubKick: (rate: number) => {
    let phase = 0;
    return make(rate, 0.4, (t) => {
      phase += (46 + 190 * Math.exp(-t * 34)) / rate;
      return drive(Math.sin(2 * Math.PI * phase) * Math.exp(-t * 7), 1.7) * 0.9;
    });
  },
  clap: (rate: number) => {
    const hands = hiss();
    // Three claps so close together that they become one.
    return make(rate, 0.3, (t) => hands(noise()) * (t < 0.024 ? Math.exp(-(t % 0.012) * 260) : Math.exp(-(t - 0.024) * 17)) * 1.1);
  },
  clubHat: (rate: number) => {
    const metal = hiss();
    return make(rate, 0.05, (t) => metal(noise()) * Math.exp(-t * 95));
  },
};

/** A short, round synthesizer note. */
export const synthPluck = (rate: number, midi: number): Samples => {
  let phase = 0;
  let smooth = 0;
  return make(rate, 0.35, (t) => {
    phase = (phase + pitch(midi) / rate) % 1;
    smooth += ((phase < 0.5 ? 1 : -1) - smooth) * (0.08 + 0.5 * Math.exp(-t * 26));
    return smooth * Math.exp(-t * 11) * 0.5;
  });
};

export const CLUB_DRUMS = {
  /** A wooden tip on a big, thin cymbal: a clear "ding" with a long shimmer behind it. */
  ride: (rate: number) => {
    const metal = hiss();
    const thin = hiss();
    return make(rate, 0.9, (t) => {
      const ding = [2873, 4127, 5381, 6709].reduce((sum, f) => sum + Math.sin(2 * Math.PI * f * t), 0) * 0.12 * Math.exp(-t * 9);
      return ding + thin(metal(noise())) * (Math.exp(-t * 5) * 0.35 + Math.exp(-t * 90) * 0.6);
    });
  },
  pedalHat: (rate: number) => {
    const metal = hiss();
    return make(rate, 0.09, (t) => metal(noise()) * Math.exp(-t * 48) * 0.8);
  },
};

/** A double bass: a thick, soft string, with the thump of a finger on wood. */
export function upright(rate: number, midi: number): Samples {
  const string = pluck(rate, midi, 1, 'open');
  let soft = 0;
  let round = 0;
  return string.map((sample, i) => {
    const t = i / rate;
    soft += (sample - soft) * 0.16;
    round += (soft - round) * 0.3;
    const thump = Math.sin(2 * Math.PI * pitch(midi) * t) * Math.exp(-t * 3.2) * 0.55;
    return drive((round * 1.7 + thump) * Math.exp(-t * 1.6), 1.3);
  });
}

/** A piano: every overtone is a little too high, and the high ones die first. */
export function piano(rate: number, midi: number): Samples {
  const base = pitch(midi);
  const partials = [1, 0.55, 0.32, 0.2, 0.12, 0.07].map((level, i) => {
    const n = i + 1;
    return { level, turns: base * n * Math.sqrt(1 + 0.0004 * n * n), decay: 2 + n * 1.5 };
  });
  return make(rate, 1.2, (t) => {
    const strings = partials.reduce((sum, { level, turns, decay }) => sum + level * sine(turns * t) * Math.exp(-t * decay), 0);
    return (strings + noise() * Math.exp(-t * 220) * 0.25) * 0.4 * Math.min(1, t * 700);
  });
}

/** A trumpet with a mute in it: thin, nasal, and a little bit late with the vibrato. */
export function trumpet(rate: number, midi: number): Samples {
  const base = pitch(midi);
  const overtones = Array.from({ length: 10 }, (_, i) => {
    const n = i + 1;
    // The mute lets one band through, and holds the rest back.
    return { n, level: Math.exp(-(((base * n - 1900) / 1100) ** 2)) + 0.16 / n };
  });
  let phase = 0;
  return make(rate, 1.5, (t) => {
    const vibrato = Math.sin(2 * Math.PI * 5.4 * t) * 0.007 * Math.min(1, Math.max(0, t - 0.18) * 5);
    phase += (base * (1 + vibrato - 0.03 * Math.exp(-t * 45))) / rate;
    const lips = overtones.reduce((sum, { n, level }) => sum + level * sine(n * phase), 0);
    return drive(lips * 0.4, 1.2) * Math.min(1, t * 45) * (0.75 + 0.25 * Math.exp(-t * 7));
  });
}

/** An electric organ: a handful of pure tones, through a loudspeaker that spins and a small amplifier that suffers. */
export function organ(rate: number, midi: number): Samples {
  const base = pitch(midi);
  const drawbars = [[0.5, 0.7], [1, 1], [1.5, 0.55], [2, 0.6], [3, 0.35], [4, 0.3], [6, 0.12]];
  return make(rate, 1.75, (t) => {
    const spin = sine(6.3 * t);
    const tones = drawbars.reduce((sum, [ratio, level]) => sum + level * sine((base * t + spin * 0.035) * ratio), 0);
    const click = t < 0.03 ? noise() * Math.exp(-t * 300) * 0.4 : 0;
    return drive((tones * 0.42 + click) * (1 + spin * 0.16), 1.5) * 0.5 * Math.min(1, t * 400);
  });
}
