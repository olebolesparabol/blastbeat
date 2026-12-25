import type { Instrument, Note } from '../song/riffs';
import type { Member } from '../core/types';
import { DRUMS, hall, longNoise, pluck, powerChord } from './sounds';

const MEMBERS: readonly Member[] = ['drums', 'rhythm', 'bass', 'lead', 'vocals', 'keys'];

/** One channel on the mixing desk. */
interface Channel {
  input: GainNode;
  /** Closed while someone is silenced by a review: they sound like they play in the room next door. */
  muffle: BiquadFilterNode;
  fader: GainNode;
}

export type Presence = 'playing' | 'muffled' | 'gone';

/**
 * The band's instruments, amplifiers and mixing desk. Everyone's notes are always played, and each member has
 * a channel that opens and closes. So a member who falls off goes silent at once, and comes back in the
 * middle of the riff, right on the beat.
 */
export class BandMixer {
  readonly noise: AudioBuffer;
  private readonly channels: Record<Member, Channel>;
  private readonly groove: GainNode;
  private readonly blast: GainNode;
  private readonly amps: { left: GainNode; right: GainNode; bass: GainNode; solo: GainNode; throat: GainNode };
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly master: GainNode;
  private readonly volume: GainNode;

  constructor(
    private readonly context: BaseAudioContext,
    output: AudioNode,
  ) {
    const compressor = new DynamicsCompressorNode(context, { threshold: -9, knee: 8, ratio: 3, attack: 0.004, release: 0.14 });
    this.master = new GainNode(context, { gain: 0.5 });
    this.volume = new GainNode(context);
    // A last safety net, so the loudest moments round off and don't crackle.
    const limiter = new WaveShaperNode(context, { curve: ceiling() });
    this.master.connect(compressor).connect(limiter).connect(this.volume).connect(output);

    const room = new ConvolverNode(context);
    const [left, right] = hall(context.sampleRate);
    const impulse = context.createBuffer(2, left.length, context.sampleRate);
    impulse.copyToChannel(left, 0);
    impulse.copyToChannel(right, 1);
    room.buffer = impulse;
    room.connect(this.master);

    const echo: Record<Member, number> = { drums: 0.1, rhythm: 0.04, bass: 0, lead: 0.22, vocals: 0.3, keys: 0.7 };
    this.channels = Object.fromEntries(
      MEMBERS.map((member) => {
        const input = new GainNode(context);
        const muffle = new BiquadFilterNode(context, { type: 'lowpass', frequency: 20000 });
        const fader = new GainNode(context, { gain: 0 });
        input.connect(muffle).connect(fader).connect(this.master);
        fader.connect(new GainNode(context, { gain: echo[member] })).connect(room);
        return [member, { input, muffle, fader }];
      }),
    ) as Record<Member, Channel>;

    // Alone, the drummer should sound alone. The band is what makes it big.
    this.channels.drums.input.gain.value = 0.8;
    this.groove = new GainNode(context);
    this.blast = new GainNode(context, { gain: 0 });
    this.groove.connect(this.channels.drums.input);
    this.blast.connect(this.channels.drums.input);

    const { rhythm, lead, bass, vocals } = this.channels;
    this.amps = {
      // The same riff played twice, one in each ear. It is the oldest trick for a wide metal sound.
      left: this.guitarAmp(rhythm.input, -0.8, 14, 0.34, 12),
      right: this.guitarAmp(rhythm.input, 0.8, 13, 0.34, 12),
      solo: this.guitarAmp(lead.input, 0.1, 5, 0.62, 2),
      bass: this.bassAmp(bass.input),
      throat: this.throat(vocals.input),
    };
    this.noise = this.toBuffer(longNoise(context.sampleRate));
  }

  /** Opens or closes a channel, quickly but without a click. */
  setPresence(member: Member, presence: Presence): void {
    const { muffle, fader } = this.channels[member];
    const now = this.context.currentTime;
    fader.gain.setTargetAtTime(presence === 'gone' ? 0 : presence === 'muffled' ? 0.55 : 1, now, 0.015);
    muffle.frequency.setTargetAtTime(presence === 'muffled' ? 260 : 20000, now, 0.03);
  }

  /** The drummer plays the blastbeat exactly when the gun fires. */
  setBlasting(blasting: boolean): void {
    const now = this.context.currentTime;
    this.blast.gain.setTargetAtTime(blasting ? 1 : 0, now, 0.006);
    this.groove.gain.setTargetAtTime(blasting ? 0 : 1, now, 0.006);
  }

  setVolume(volume: number): void {
    this.volume.gain.setTargetAtTime(volume, this.context.currentTime, 0.05);
  }

  /** Makes the strings in advance, so nothing has to be worked out in the middle of the song. */
  warmUp(notes: readonly Note[]): void {
    for (const { instrument, midi } of notes) {
      if (instrument === 'chord' || instrument === 'chug') ['left', 'right'].forEach((side) => this.guitar(midi, instrument === 'chug', side));
      if (instrument === 'bass') this.bassString(midi);
    }
    for (const name of Object.keys(DRUMS)) this.drum(name as keyof typeof DRUMS);
  }

  /** `time` is on the audio clock, and `seconds` is how long the note lasts. */
  play({ instrument, midi, when }: Note, time: number, seconds: number): void {
    switch (instrument) {
      case 'chord':
      case 'chug': {
        const muted = instrument === 'chug';
        const length = muted ? Math.min(seconds, 0.12) : seconds;
        this.sample(this.guitar(midi, muted, 'left'), this.amps.left, time, length, 0.9);
        this.sample(this.guitar(midi, muted, 'right'), this.amps.right, time + 0.007, length, 0.9);
        break;
      }
      case 'bass':
        this.sample(this.bassString(midi), this.amps.bass, time, seconds, 0.9);
        break;
      case 'solo':
        this.leadNote(midi, time, seconds);
        break;
      case 'strings':
        this.bowed(midi, time, seconds, 0.065, 0.09);
        break;
      case 'choir':
        this.bowed(midi, time, seconds, 0.12, 0.05);
        break;
      case 'growl':
      case 'scream':
        this.voice(instrument, time, seconds);
        break;
      default: {
        const bus = when === 'blast' ? this.blast : when === 'groove' ? this.groove : this.channels.drums.input;
        this.sample(this.drum(instrument), bus, time, 2, DRUM_MIX[instrument] * (when === 'blast' ? 0.85 : 1));
      }
    }
  }

  // Amplifiers.

  /**
   * Tighten, overload, and then a loudspeaker. The distortion alone is a harsh buzz. It is the
   * speaker cabinet, which cuts off the top, that makes it sound like a guitar.
   */
  private guitarAmp(output: AudioNode, pan: number, gain: number, level: number, thump: number): GainNode {
    const { context } = this;
    const input = new GainNode(context, { gain: 1 });
    this.chain(
      input,
      new BiquadFilterNode(context, { type: 'highpass', frequency: 110 }),
      new BiquadFilterNode(context, { type: 'peaking', frequency: 850, Q: 0.7, gain: 7 }),
      new GainNode(context, { gain }),
      new WaveShaperNode(context, { curve: overload(), oversample: '4x' }),
      new BiquadFilterNode(context, { type: 'highpass', frequency: 75 }),
      new BiquadFilterNode(context, { type: 'lowshelf', frequency: 240, gain: thump }),
      new BiquadFilterNode(context, { type: 'peaking', frequency: 480, Q: 0.9, gain: -3 }),
      new BiquadFilterNode(context, { type: 'peaking', frequency: 3400, Q: 0.7, gain: -4 }),
      new BiquadFilterNode(context, { type: 'lowpass', frequency: 4200, Q: 0.7 }),
      new BiquadFilterNode(context, { type: 'lowpass', frequency: 5000, Q: 0.6 }),
      new StereoPannerNode(context, { pan }),
      new GainNode(context, { gain: level }),
      output,
    );
    return input;
  }

  private bassAmp(output: AudioNode): GainNode {
    const { context } = this;
    const input = new GainNode(context);
    this.chain(
      input,
      new BiquadFilterNode(context, { type: 'lowshelf', frequency: 160, gain: 14 }),
      new BiquadFilterNode(context, { type: 'lowpass', frequency: 1600 }),
      new GainNode(context, { gain: 1.6 }),
      new WaveShaperNode(context, { curve: overload(), oversample: '2x' }),
      new BiquadFilterNode(context, { type: 'highpass', frequency: 38 }),
      new BiquadFilterNode(context, { type: 'lowshelf', frequency: 140, gain: 5 }),
      new BiquadFilterNode(context, { type: 'lowpass', frequency: 1500 }),
      new GainNode(context, { gain: 0.32 }),
      output,
    );
    return input;
  }

  /** The shape of a throat: three bands of the raw rasp come through, and they make it an "aargh". */
  private throat(output: AudioNode): GainNode {
    const { context } = this;
    const input = new GainNode(context);
    const rasp = new WaveShaperNode(context, { curve: overload(), oversample: '2x' });
    input.connect(new GainNode(context, { gain: 4 })).connect(rasp);
    for (const [frequency, Q, gain] of [[620, 4, 0.75], [1150, 5, 0.55], [2650, 4, 0.4]]) {
      this.chain(rasp, new BiquadFilterNode(context, { type: 'bandpass', frequency, Q }), new GainNode(context, { gain }), output);
    }
    return input;
  }

  private chain(...nodes: AudioNode[]): void {
    nodes.reduce((from, to) => from.connect(to));
  }

  // Players.

  private sample(buffer: AudioBuffer, output: AudioNode, time: number, seconds: number, level: number): void {
    const source = new AudioBufferSourceNode(this.context, { buffer });
    const hand = new GainNode(this.context, { gain: level });
    const end = Math.min(time + seconds, time + buffer.duration);
    hand.gain.setValueAtTime(level, Math.max(time, end - 0.012));
    hand.gain.linearRampToValueAtTime(0, end); // The hand stops the string.
    source.connect(hand).connect(output);
    source.start(time);
    source.stop(end);
  }

  private leadNote(midi: number, time: number, seconds: number): void {
    const { context } = this;
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const envelope = new GainNode(context, { gain: 0 });
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(0.5, time + 0.005);
    envelope.gain.setValueAtTime(0.5, Math.max(time + 0.006, time + seconds - 0.02));
    envelope.gain.linearRampToValueAtTime(0, time + seconds);
    envelope.connect(this.amps.solo);
    for (const detune of [-5, 6]) {
      const string = new OscillatorNode(context, { type: 'sawtooth', frequency, detune });
      if (seconds > 0.3) {
        // Bend up into long notes, and then let them sing.
        string.detune.setValueAtTime(detune - 100, time);
        string.detune.linearRampToValueAtTime(detune, time + 0.07);
        const wobble = new OscillatorNode(context, { frequency: 5.6 });
        const depth = new GainNode(context, { gain: 0 });
        depth.gain.setValueAtTime(0, time + 0.15);
        depth.gain.linearRampToValueAtTime(28, time + 0.35);
        wobble.connect(depth).connect(string.detune);
        wobble.start(time);
        wobble.stop(time + seconds);
      }
      string.connect(envelope);
      string.start(time);
      string.stop(time + seconds);
    }
  }

  /** A section of strings: many slightly different players make it wide. */
  private bowed(midi: number, time: number, seconds: number, level: number, attack: number): void {
    const { context } = this;
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const release = 0.22;
    const bow = new GainNode(context, { gain: 0 });
    bow.gain.setValueAtTime(0, time);
    bow.gain.linearRampToValueAtTime(level, time + attack);
    bow.gain.setValueAtTime(level, Math.max(time + attack, time + seconds));
    bow.gain.linearRampToValueAtTime(0, Math.max(time + attack, time + seconds) + release);
    const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: Math.min(9000, frequency * 5), Q: 0.4 });
    tone.connect(bow).connect(this.channels.keys.input);
    for (const detune of [-11, 0, 9]) {
      const player = new OscillatorNode(context, { type: 'sawtooth', frequency, detune });
      player.connect(tone);
      player.start(time);
      player.stop(time + seconds + attack + release);
    }
  }

  private voice(kind: 'growl' | 'scream', time: number, seconds: number): void {
    const { context } = this;
    const pitch = kind === 'growl' ? 72 : 165;
    const mouth = new GainNode(context, { gain: 0 });
    const peak = kind === 'growl' ? 0.8 : 0.6;
    mouth.gain.setValueAtTime(0, time);
    mouth.gain.linearRampToValueAtTime(peak, time + 0.03);
    mouth.gain.setValueAtTime(peak, time + seconds * 0.75);
    mouth.gain.linearRampToValueAtTime(0, time + seconds);
    mouth.connect(this.amps.throat);

    const cords = new OscillatorNode(context, { type: 'sawtooth', frequency: pitch });
    cords.frequency.setValueAtTime(pitch * 1.25, time);
    cords.frequency.exponentialRampToValueAtTime(pitch, time + 0.12);
    cords.frequency.exponentialRampToValueAtTime(pitch * 0.8, time + seconds);
    const air = new AudioBufferSourceNode(context, { buffer: this.noise, loop: true });
    // The flutter of the false cords. Without it, it's a person shouting.
    const flutter = new OscillatorNode(context, { type: 'square', frequency: kind === 'growl' ? 31 : 47 });
    const tremble = new GainNode(context, { gain: 0.65 });
    flutter.connect(new GainNode(context, { gain: 0.35 })).connect(tremble.gain);
    cords.connect(new GainNode(context, { gain: 0.5 })).connect(tremble);
    air.connect(new GainNode(context, { gain: kind === 'growl' ? 0.35 : 0.6 })).connect(tremble);
    tremble.connect(mouth);
    for (const source of [cords, air, flutter]) {
      source.start(time);
      source.stop(time + seconds);
    }
  }

  // Buffers, each made once.

  private guitar = (midi: number, muted: boolean, side: string): AudioBuffer =>
    this.once(`guitar ${midi} ${muted} ${side}`, () => powerChord(this.context.sampleRate, midi, muted));
  private bassString = (midi: number): AudioBuffer =>
    this.once(`bass ${midi}`, () => pluck(this.context.sampleRate, midi, 2, false));
  private drum = (name: keyof typeof DRUMS): AudioBuffer => this.once(`drum ${name}`, () => DRUMS[name](this.context.sampleRate));

  private once(key: string, samples: () => Float32Array<ArrayBuffer>): AudioBuffer {
    let buffer = this.buffers.get(key);
    if (!buffer) this.buffers.set(key, (buffer = this.toBuffer(samples())));
    return buffer;
  }

  private toBuffer(samples: Float32Array<ArrayBuffer>): AudioBuffer {
    const buffer = this.context.createBuffer(1, samples.length, this.context.sampleRate);
    buffer.copyToChannel(samples, 0);
    return buffer;
  }
}

const DRUM_MIX: Record<Extract<Instrument, keyof typeof DRUMS>, number> = {
  kick: 0.8,
  snare: 0.7,
  tom: 0.75,
  hat: 0.22,
  crash: 0.3,
  sticks: 0.6,
};

/** How an overloaded amplifier bends the sound. Slightly lopsided, as valves are, which adds warmth. */
function overload(): Float32Array<ArrayBuffer> {
  const points = 2049;
  return Float32Array.from({ length: points }, (_, i) => {
    const x = (i / (points - 1)) * 2 - 1;
    return x >= 0 ? Math.tanh(x * 3.2) : Math.tanh(x * 2.6) * 0.92;
  });
}

/** Leaves quiet sound alone, and bends the loudest part to just below the maximum. */
function ceiling(): Float32Array<ArrayBuffer> {
  const points = 2049;
  const knee = 0.7;
  return Float32Array.from({ length: points }, (_, i) => {
    const x = (i / (points - 1)) * 2 - 1;
    const size = Math.abs(x);
    return size <= knee ? x : Math.sign(x) * (knee + (0.97 - knee) * Math.tanh((size - knee) / (0.97 - knee)));
  });
}
