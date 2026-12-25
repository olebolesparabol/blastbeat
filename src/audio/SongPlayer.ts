import { stepSeconds } from '../core/Beat';
import type { World } from '../core/World';
import { notesAt } from '../song/riffs';
import { SECTION_STARTS, SECTIONS } from '../song/structure';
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
    const steps = (SECTION_STARTS.at(-1)! + SECTIONS.at(-1)!.bars) * 16;
    this.mixer.warmUp(Array.from({ length: steps }, (_, step) => notesAt(step)).flat());
  }

  /** Call once per frame. */
  follow(world: World): void {
    if (this.context.state !== 'running') return;
    const now = this.context.currentTime;
    const step = stepSeconds(world.tuning.music.beatsPerMinute);
    const start = now - world.beat.position * step;
    const drift = start - this.songStart;
    // Small differences are only uneven frames, so smooth them out. A big one is a pause or a new tempo.
    if (this.nextStep === null || Math.abs(drift) > 0.06) {
      this.songStart = start;
      this.nextStep = Math.max(this.nextStep ?? -Infinity, Math.ceil(world.beat.position));
    } else {
      this.songStart += drift * 0.04;
    }

    while (this.songStart + this.nextStep * step < now + LOOK_AHEAD) {
      const time = Math.max(now, this.songStart + this.nextStep * step);
      for (const note of notesAt(this.nextStep)) this.mixer.play(note, time, note.steps * step);
      this.nextStep += 1;
    }

    // The boss turns his own music up again when he arrives.
    this.mixer.setFestival(1 - world.takeover);
    this.mixer.setBlasting(world.playing);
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
    this.mixer.setFestival(0);
  }
}
