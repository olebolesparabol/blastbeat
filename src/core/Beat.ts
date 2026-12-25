/** The song is counted in sixteenth notes: 4 steps to a beat, and 16 to a bar. */
export const STEPS_PER_BAR = 16;
export const STEPS_PER_BEAT = 4;

/**
 * Where we are in the song. The rules run on this clock, and the music follows it, so shots and sounds
 * land together. Bar -1 is the count-in.
 */
export class Beat {
  /** In steps, with a fraction. */
  position: number;
  private lastStep: number;

  constructor(startBar: number) {
    this.position = (startBar - 1) * STEPS_PER_BAR;
    this.lastStep = this.position - 1;
  }

  /** Moves the song forward, and returns the steps that began. */
  advance(dt: number, beatsPerMinute: number): number[] {
    this.position += dt / stepSeconds(beatsPerMinute);
    const started: number[] = [];
    while (this.lastStep < Math.floor(this.position)) {
      this.lastStep += 1;
      started.push(this.lastStep);
    }
    return started;
  }
}

export const stepSeconds = (beatsPerMinute: number): number => 60 / beatsPerMinute / 4;
export const barOf = (step: number): number => Math.floor(step / STEPS_PER_BAR);
/** 0 is the first sixteenth of the bar. Also right for the count-in, where steps are negative. */
export const stepInBar = (step: number): number => ((step % STEPS_PER_BAR) + STEPS_PER_BAR) % STEPS_PER_BAR;
