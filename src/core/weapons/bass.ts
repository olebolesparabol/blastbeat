import { stepSeconds } from '../Beat';
import type { World } from '../World';

const FUSE_STEPS = 8;

/** Throws a grenade twice a bar. The fuse is exactly two beats, so the boom lands on the beat as well. */
export function playBass(world: World, step: number): void {
  if (step % 8 !== 0 || !world.band.canPlay('bass')) return;
  const { damage, speed } = world.tuning.bass;
  const seconds = FUSE_STEPS * stepSeconds(world.tuning.music.beatsPerMinute);
  world.shoot({
    kind: 'grenade',
    x: world.stage.x + 30,
    y: world.stage.y - 10,
    vx: speed,
    vy: (-GRAVITY * seconds) / 2, // Comes back to the height it was thrown from.
    radius: 9,
    damage,
    steps: FUSE_STEPS,
  });
}

export const GRAVITY = 700;
