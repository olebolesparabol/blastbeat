import { startOf, stepSeconds } from '../core/Beat';
import type { World } from '../core/World';
import { LEVELS } from '../levels';
import { startsOf } from '../levels/Level';
import { notesAt } from '../song/Song';
import type { Member } from '../core/types';
import { BandMixer } from './BandMixer';

/** How far ahead notes are planned, in seconds. Longer than the slowest frame we expect. */
const LOOK_AHEAD = 0.12;
const MEMBERS: readonly Member[] = ['drums', 'rhythm', 'bass', 'lead', 'vocals', 'keys'];

/**
 * Plays the song along with the world. Frames are too uneven to keep a beat, so each frame plans the next few
 * notes on the audio clock, which is exact. The world is the conductor: if the two drift apart, the music follows.
 */
export class SongPlayer {
  readonly mixer: BandMixer;
  private nextStep: number | null = null;
  /** The audio time where step 0 of the song would be. */
  private songStart = 0;

  constructor(
    readonly context: BaseAudioContext,
    output: AudioNode,
  ) {
    this.mixer = new BandMixer(context, output);
    for (const level of LEVELS) {
      const steps = (startsOf(level).at(-1)! + level.sections.at(-1)!.bars) * 16;
      this.mixer.warmUp(Array.from({ length: steps }, (_, step) => notesAt(level, step)).flat());
    }
  }

  /** Call once per frame. */
  follow(world: World): void {
    if (this.context.state !== 'running') return;
    const now = this.context.currentTime;
    const { level, beat } = world;
    const { swing } = level.song;
    const step = stepSeconds(world.numbers.beatsPerMinute);
    const start = now - beat.position * step;
    const drift = start - this.songStart;
    // Small differences are only uneven frames, so smooth them out. A big one is a pause or a new tempo.
    if (this.nextStep === null || Math.abs(drift) > 0.06) {
      this.songStart = start;
      this.nextStep = Math.max(this.nextStep ?? -Infinity, Math.floor(beat.position));
      while (startOf(this.nextStep, swing) < beat.position) this.nextStep += 1;
    } else {
      this.songStart += drift * 0.04;
    }

    const timeOf = (songStep: number) => this.songStart + startOf(songStep, swing) * step;
    while (timeOf(this.nextStep) < now + LOOK_AHEAD) {
      const time = Math.max(now, timeOf(this.nextStep));
      for (const note of notesAt(level, this.nextStep)) this.mixer.play(note, time, timeOf(this.nextStep + note.steps) - timeOf(this.nextStep));
      this.nextStep += 1;
    }

    // The boss turns his own music up again when he arrives.
    this.mixer.setTheirs(1 - world.takeover);
    this.mixer.setFast(world.playing);
    for (const member of MEMBERS) {
      const presence = !world.band.has(member) ? 'gone' : world.band.muted[member] ? 'muffled' : 'playing';
      this.mixer.setPresence(member, presence);
    }
  }

  /** Start from wherever the next world is. */
  restart(): void {
    this.nextStep = null;
  }

  silence(): void {
    for (const member of MEMBERS) this.mixer.setPresence(member, 'gone');
    this.mixer.setTheirs(0);
  }
}
