import type { World } from '../World';

/** The bonus member: notes that find their own way to the nearest enemy. */
export function playKeys(world: World, step: number): void {
  if (step % 2 !== 0 || !world.band.canPlay('keys')) return;
  const { damage, speed } = world.tuning.keys;
  const up = step % 4 === 0 ? -1 : 1;
  world.shoot({
    kind: 'homing',
    x: world.stage.x - 102,
    y: world.stage.y + up * 20,
    vx: speed * 0.5,
    vy: up * speed * 0.85,
    radius: 6,
    damage,
  });
}
