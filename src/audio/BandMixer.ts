import type { Instrument, Note } from '../song/Song';
import type { Member } from '../core/types';
import { CHORDS, type Chord } from '../song/chords';
import { bell, CLUB, CLUB_DRUMS, DRUMS, hall, longNoise, organ, piano, pluck, powerChord, superSaw, synthPluck, trumpet, upright, type Damping } from './sounds';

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
  private readonly slow: GainNode;
  private readonly fast: GainNode;
  private readonly amps: { left: GainNode; right: GainNode; bass: GainNode; solo: GainNode; harmony: GainNode; throat: GainNode; thud: GainNode };
  /** Dips the rhythm guitar where the keyboards live, but only while there is a keyboard player. */
  private readonly makeRoom: BiquadFilterNode;
  /** The music that was here first. */
  private readonly theirs: { input: GainNode; pump: GainNode; left: StereoPannerNode; right: StereoPannerNode; tone: BiquadFilterNode; fader: GainNode };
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

    const echo: Record<Member, number> = { drums: 0.1, rhythm: 0.04, bass: 0, lead: 0.22, vocals: 0.3, keys: 0.4 };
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
    this.slow = new GainNode(context);
    this.fast = new GainNode(context, { gain: 0 });
    this.slow.connect(this.channels.drums.input);
    this.fast.connect(this.channels.drums.input);

    const { rhythm, lead, bass, vocals } = this.channels;
    this.makeRoom = new BiquadFilterNode(context, { type: 'peaking', frequency: 1700, Q: 0.5, gain: 0 });
    this.makeRoom.connect(rhythm.input);
    this.theirs = this.buildTheirs();
    this.amps = {
      // The same riff played twice, one in each ear. It is the oldest trick for a wide metal sound.
      left: this.guitarAmp(this.makeRoom, -0.8, 14, 0.34, 12),
      right: this.guitarAmp(this.makeRoom, 0.8, 13, 0.34, 12),
      solo: this.guitarAmp(lead.input, 0.3, 5, 0.6, 2),
      harmony: this.guitarAmp(lead.input, -0.35, 5, 0.38, 2),
      bass: this.bassAmp(bass.input),
      throat: this.throat(vocals.input),
      thud: this.thudAmp(rhythm.input),
    };
    this.noise = this.toBuffer(longNoise(context.sampleRate));
  }

  /** Opens or closes a channel, quickly but without a click. */
  setPresence(member: Member, presence: Presence): void {
    const { muffle, fader } = this.channels[member];
    const now = this.context.currentTime;
    fader.gain.setTargetAtTime(presence === 'gone' ? 0 : presence === 'muffled' ? 0.55 : 1, now, 0.015);
    muffle.frequency.setTargetAtTime(presence === 'muffled' ? 260 : 20000, now, 0.03);
    if (member === 'keys') this.makeRoom.gain.setTargetAtTime(presence === 'playing' ? -5 : 0, now, 0.05);
  }

  /** The drummer changes gear exactly when the gun fires. */
  setFast(fast: boolean): void {
    const now = this.context.currentTime;
    this.fast.gain.setTargetAtTime(fast ? 1 : 0, now, 0.006);
    this.slow.gain.setTargetAtTime(fast ? 0 : 1, now, 0.006);
  }

  /**
   * How much of the music that was here first is left, from 0 to 1. It doesn't only get quieter. It loses its brightness first,
   * as if the storm carried it away.
   */
  setTheirs(share: number): void {
    const now = this.context.currentTime;
    this.theirs.fader.gain.setTargetAtTime(share <= 0.01 ? 0 : 0.15 + share * 0.85, now, 0.4);
    this.theirs.tone.frequency.setTargetAtTime(350 * 45 ** share, now, 0.4);
  }

  setVolume(volume: number): void {
    this.volume.gain.setTargetAtTime(volume, this.context.currentTime, 0.05);
  }

  /** Makes the strings in advance, so nothing has to be worked out in the middle of the song. */
  warmUp(notes: readonly Note[]): void {
    for (const { instrument, midi, chord, flatFifth, heft = 0 } of notes) {
      if (instrument === 'chord' || instrument === 'chug') ['left', 'right'].forEach((side) => this.guitar(midi, dampingOf(instrument, heft), side, flatFifth));
      if (instrument === 'bass') this.bassString(midi);
      if (instrument === 'bells') this.bell(midi);
      if (instrument === 'pluck') this.synth(midi);
      if (instrument in TUNED) this.tuned(instrument as keyof typeof TUNED, midi);
      if (instrument === 'stab' && chord) ['left', 'right'].forEach((side) => this.stab(chord, side));
    }
    for (const name of Object.keys(DRUMS)) this.drum(name as keyof typeof DRUMS);
    for (const name of Object.keys(CLUB_DRUMS)) this.clubDrum(name as keyof typeof CLUB_DRUMS);
    for (const name of Object.keys(CLUB)) this.club(name as keyof typeof CLUB);
  }

  /** `time` is on the audio clock, and `seconds` is how long the note lasts. */
  play({ instrument, midi, when, soft, chord, flatFifth, heft = 0 }: Note, time: number, seconds: number): void {
    switch (instrument) {
      case 'chord':
      case 'chug': {
        const damping = dampingOf(instrument, heft);
        const length = damping === 'open' ? seconds : Math.min(seconds, damping === 'thud' ? 0.1 : 0.12);
        this.sample(this.guitar(midi, damping, 'left', flatFifth), this.amps.left, time, length, 0.9);
        this.sample(this.guitar(midi, damping, 'right', flatFifth), this.amps.right, time + 0.007, length, 0.9);
        if (heft > 0) this.sample(this.guitar(midi, 'thud', 'left', flatFifth), this.amps.thud, time, Math.min(seconds, instrument === 'chug' ? 0.095 : 0.22), heft);
        break;
      }
      case 'bass':
        this.sample(this.bassString(midi), this.amps.bass, time, seconds, 0.9);
        break;
      case 'solo':
        this.leadNote(midi, time, seconds, this.amps.solo);
        break;
      case 'harmony':
        this.leadNote(midi, time, seconds, this.amps.harmony);
        break;
      case 'bells':
        this.sample(this.bell(midi), this.channels.keys.input, time, 1, 0.55);
        break;
      case 'clubKick':
        this.sample(this.club(instrument), this.theirs.input, time, 1, 0.8);
        this.duck(time);
        break;
      case 'clap':
      case 'clubHat':
        this.sample(this.club(instrument), this.theirs.input, time, 1, instrument === 'clap' ? 0.5 : 0.16);
        break;
      case 'stab':
        if (chord) for (const side of ['left', 'right'] as const) this.sample(this.stab(chord, side), this.theirs[side], time, seconds * 0.9, 0.95);
        break;
      case 'pluck':
        this.sample(this.synth(midi), this.theirs.pump, time, 0.35, 0.6);
        break;
      case 'subBass':
        this.subBass(midi, time, seconds);
        break;
      case 'organ':
        this.sample(this.tuned(instrument, midi), this.channels.keys.input, time, seconds, 0.52);
        break;
      case 'ride':
      case 'pedalHat':
        this.sample(this.clubDrum(instrument), this.theirs.input, time, 1, instrument === 'ride' ? 0.3 : 0.22);
        break;
      case 'upright':
        this.sample(this.tuned(instrument, midi), this.theirs.input, time, seconds, 0.95);
        break;
      case 'piano':
        this.sample(this.tuned(instrument, midi), this.theirs.left, time, seconds, 0.38);
        break;
      case 'trumpet':
        this.sample(this.tuned(instrument, midi), this.theirs.right, time, seconds, 0.5);
        break;
      case 'strings':
        this.bowed(midi, time, seconds, 0.085, 0.07);
        break;
      case 'choir':
        this.bowed(midi, time, seconds, 0.15, 0.03);
        break;
      case 'growl':
      case 'scream':
        this.voice(instrument, time, seconds);
        break;
      default: {
        const bus = when === 'fast' ? this.fast : when === 'slow' ? this.slow : this.channels.drums.input;
        this.sample(this.drum(instrument), bus, time, 2, DRUM_MIX[instrument] * (soft ? 0.6 : 1));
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

  /** The big speaker cabinet in the middle that you feel in your chest. It only gets the bottom of the guitar. */
  private thudAmp(output: AudioNode): GainNode {
    const { context } = this;
    const input = new GainNode(context);
    this.chain(
      input,
      new BiquadFilterNode(context, { type: 'lowpass', frequency: 230, Q: 0.9 }),
      new GainNode(context, { gain: 3.2 }),
      new WaveShaperNode(context, { curve: overload(), oversample: '2x' }),
      new BiquadFilterNode(context, { type: 'highpass', frequency: 48 }),
      new BiquadFilterNode(context, { type: 'peaking', frequency: 105, Q: 0.9, gain: 5 }),
      new BiquadFilterNode(context, { type: 'lowpass', frequency: 420 }),
      new GainNode(context, { gain: 0.34 }),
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

  private buildTheirs(): BandMixer['theirs'] {
    const { context } = this;
    const theirs = {
      input: new GainNode(context),
      pump: new GainNode(context),
      left: new StereoPannerNode(context, { pan: -0.8 }),
      right: new StereoPannerNode(context, { pan: 0.8 }),
      tone: new BiquadFilterNode(context, { type: 'lowpass', frequency: 16000, Q: 0.4 }),
      fader: new GainNode(context, { gain: 0 }),
    };
    theirs.left.connect(theirs.pump);
    theirs.right.connect(theirs.pump);
    this.chain(theirs.pump, theirs.input, theirs.tone, theirs.fader, this.master);
    return theirs;
  }

  /** Everything else gets out of the way of the kick, and swells back. That is the pumping you hear in all club music. */
  private duck(time: number): void {
    const { gain } = this.theirs.pump;
    gain.setValueAtTime(0.25, time);
    gain.linearRampToValueAtTime(1, time + 0.3);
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

  private leadNote(midi: number, time: number, seconds: number, amp: GainNode): void {
    const { context } = this;
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const envelope = new GainNode(context, { gain: 0 });
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(0.5, time + 0.005);
    envelope.gain.setValueAtTime(0.5, Math.max(time + 0.006, time + seconds - 0.02));
    envelope.gain.linearRampToValueAtTime(0, time + seconds);
    envelope.connect(amp);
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

  private subBass(midi: number, time: number, seconds: number): void {
    const { context } = this;
    const tone = new OscillatorNode(context, { type: 'triangle', frequency: 440 * 2 ** ((midi - 69) / 12) });
    const level = new GainNode(context, { gain: 0.28 });
    level.gain.setValueAtTime(0.28, time + seconds * 0.8);
    level.gain.linearRampToValueAtTime(0, time + seconds);
    tone.connect(level).connect(this.theirs.pump);
    tone.start(time);
    tone.stop(time + seconds);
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

  private guitar = (midi: number, damping: Damping, side: string, flatFifth = false): AudioBuffer =>
    this.once(`guitar ${midi} ${damping} ${side} ${flatFifth}`, () => powerChord(this.context.sampleRate, midi, damping, flatFifth ? 6 : 7));
  private bassString = (midi: number): AudioBuffer =>
    this.once(`bass ${midi}`, () => pluck(this.context.sampleRate, midi, 2, 'open'));
  private bell = (midi: number): AudioBuffer => this.once(`bell ${midi}`, () => bell(this.context.sampleRate, midi));
  private synth = (midi: number): AudioBuffer => this.once(`synth ${midi}`, () => synthPluck(this.context.sampleRate, midi));
  private tuned = (name: keyof typeof TUNED, midi: number): AudioBuffer => this.once(`${name} ${midi}`, () => TUNED[name](this.context.sampleRate, midi));
  private clubDrum = (name: keyof typeof CLUB_DRUMS): AudioBuffer => this.once(name, () => CLUB_DRUMS[name](this.context.sampleRate));
  private club = (name: keyof typeof CLUB): AudioBuffer => this.once(name, () => CLUB[name](this.context.sampleRate));
  private stab = (chord: Chord, side: string): AudioBuffer =>
    this.once(`stab ${chord} ${side}`, () => superSaw(this.context.sampleRate, CHORDS[chord].map((note) => 62 + (note % 12)), 0.4));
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

/** The heavier the riff, the deeper the hand digs into the strings. */
const dampingOf = (instrument: Instrument, heft: number): Damping => (instrument === 'chord' ? 'open' : heft >= 0.4 ? 'thud' : 'muted');

/** Instruments with one sound for each note. */
const TUNED = { organ, piano, trumpet, upright };

const DRUM_MIX: Record<Extract<Instrument, keyof typeof DRUMS>, number> = {
  kick: 0.8,
  snare: 0.7,
  tom: 0.75,
  hat: 0.22,
  crash: 0.3,
  china: 0.5,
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
