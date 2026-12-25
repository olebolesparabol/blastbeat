import type { World } from '../World';

/**
 * The chops: on every eighth note, half as often as the drums, a shot goes out to each side.
 * Every other chop is aimed closer in, so the two together cover the whole fan.
 */
export function playRhythm(world: World, step: number): void {
  if (step % 2 !== 0 || !world.band.canPlay('rhythm')) return;
  const { damage, speed, degrees } = world.tuning.rhythm;
  const angle = ((step % 4 === 0 ? degrees : degrees / 2) * Math.PI) / 180;
  for (const side of [-1, 1]) {
    world.shoot({
      kind: 'chop',
      x: world.stage.x + 80,
      y: world.stage.y + side * 6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * side,
      radius: 6,
      damage,
    });
  }
}
