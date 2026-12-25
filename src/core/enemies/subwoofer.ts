import { STEPS_PER_BEAT } from '../Beat';
import { between } from '../random';
import type { Subwoofer } from '../types';
import type { World } from '../World';
import { FIELD } from '../../tuning';

/** Two bars of build-up, and then the drop. */
const BUILD_UP = 32;

export function addSubwoofers(world: World, count: number): void {
  for (let i = 0; i < count; i++) {
    const lane = (FIELD.height - 120) / count;
    world.addEnemy({
      kind: 'sub',
      x: FIELD.width + 60 + i * 50,
      y: 60 + lane * i + between(world.random, lane * 0.3, lane * 0.7),
      radius: 34,
      health: world.tuning.sub.health,
      homeX: between(world.random, 760, 850),
      steps: 0,
      charge: 0,
    });
  }
}

/** The tank. It announces the drop for so long that there is no excuse for standing in the way. */
export function onSubwooferStep(world: World, sub: Subwoofer): void {
  if (sub.x > FIELD.width - 50) return;
  const { waveSpeed, restBeats } = world.tuning.sub;
  // The step of the drop itself is part of the rest, so there is always at least one.
  const now = sub.steps % (BUILD_UP + Math.max(1, restBeats * STEPS_PER_BEAT));
  sub.steps += 1;
  sub.charge = now < BUILD_UP ? (now + 1) / BUILD_UP : 0;
  if (now !== BUILD_UP) return;
  const middle = Math.atan2(world.stage.y - sub.y, world.stage.x - sub.x);
  for (const side of [-1, 0, 1]) {
    const angle = middle + side * 0.42;
    world.addHazard({
      kind: 'wave',
      x: sub.x - 20,
      y: sub.y,
      vx: Math.cos(angle) * waveSpeed,
      vy: Math.sin(angle) * waveSpeed,
      radius: 20,
    });
  }
}

export function moveSubwoofer(sub: Subwoofer, dt: number): void {
  if (sub.x > sub.homeX) sub.x -= 60 * dt;
}
