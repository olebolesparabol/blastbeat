/**
 * The length of one step. It must be short enough that nothing moves more than a few pixels per step,
 * or a fast ball could jump past the thing it should hit.
 */
export const STEP_SECONDS = 1 / 120;

/**
 * Frames vary in length, but the rules should not. This saves up real time and spends it
 * in equal steps, so the ball follows the same path on every machine.
 */
export class FixedStep {
  private saved = 0;

  constructor(
    private readonly stepSeconds = STEP_SECONDS,
    /** After a long pause (a hidden tab), skip the lost time instead of fast-forwarding. */
    private readonly maxFrameSeconds = 0.1,
  ) {}

  advance(frameSeconds: number, step: (dt: number) => void): void {
    this.saved += Math.min(frameSeconds, this.maxFrameSeconds);
    while (this.saved >= this.stepSeconds) {
      this.saved -= this.stepSeconds;
      step(this.stepSeconds);
    }
  }
}
