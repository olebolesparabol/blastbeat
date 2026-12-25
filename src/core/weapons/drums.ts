import { pulseOf } from '../../song/Song';
import { stepInBar } from '../Beat';
import type { World } from '../World';

/** One bullet for each kick of the double pedal, so you see what you hear. */
export function playDrums(world: World, step: number): void {
  if (!world.band.canPlay('drums') || !pulseOf(world.level.song).includes(stepInBar(step))) return;
  const { damage, speed } = world.tuning.drums;
  world.shoot({
    kind: 'bullet',
    x: world.stage.x + 84,
    y: world.stage.y + (step % 2 === 0 ? -7 : 7), // Left hand, right hand.
    vx: speed,
    vy: 0,
    radius: 5,
    damage,
  });
}
