/** The song is counted in sixteenth notes: 4 steps to a beat, and 16 to a bar. */
export const STEPS_PER_BAR = 16;
export const STEPS_PER_BEAT = 4;

/**
 * When a step begins, counted in steps. In a song that swings, a beat is three and not four: the steps fall on the
 * first, the second and the third, and the last one is a little extra just before the next beat.
 */
export function startOf(step: number, swing: boolean): number {
  if (!swing) return step;
  const beat = Math.floor(step / STEPS_PER_BEAT);
  return (beat + SWING[step - beat * STEPS_PER_BEAT]) * STEPS_PER_BEAT;
}
const SWING = [0, 1 / 3, 2 / 3, 5 / 6];

/**
 * Where we are in the song. The rules run on this clock, and the music follows it, so shots and sounds
 * land together. Bar -1 is the count-in.
 */
export class Beat {
  /** In steps, with a fraction. */
  position: number;
  private nextStep: number;

  constructor(
    startBar: number,
    private readonly swing = false,
  ) {
    this.nextStep = (startBar - 1) * STEPS_PER_BAR;
    this.position = this.nextStep;
  }

  /** Moves the song forward, and returns the steps that began. */
  advance(dt: number, beatsPerMinute: number): number[] {
    this.position += dt / stepSeconds(beatsPerMinute);
    const started: number[] = [];
    while (startOf(this.nextStep, this.swing) <= this.position) {
      started.push(this.nextStep);
      this.nextStep += 1;
    }
    return started;
  }
}

export const stepSeconds = (beatsPerMinute: number): number => 60 / beatsPerMinute / 4;
export const barOf = (step: number): number => Math.floor(step / STEPS_PER_BAR);
/** 0 is the first sixteenth of the bar. Also right for the count-in, where steps are negative. */
export const stepInBar = (step: number): number => ((step % STEPS_PER_BAR) + STEPS_PER_BAR) % STEPS_PER_BAR;
