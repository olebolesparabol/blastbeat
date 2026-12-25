import { between } from '../random';
import type { HypeMan } from '../types';
import type { World } from '../World';
import { FIELD } from '../../tuning';

export function addHypeMen(world: World, count: number): void {
  for (let i = 0; i < count; i++) {
    world.addEnemy({
      kind: 'hype',
      x: FIELD.width + 50,
      y: FIELD.height / 2,
      radius: 20,
      health: world.tuning.hype.health,
      homeX: 880 - i * 60,
      seconds: between(world.random, 0, 6),
    });
  }
}

/** The troublemaker. He never shoots, but while he is on the screen, all the fans dance and shoot twice as much. */
export const isHyped = (world: World): boolean => world.enemies.some(({ kind, x }) => kind === 'hype' && x < FIELD.width);

/** Runs up and down behind the others, so he isn't easy to get to. */
export function moveHypeMan(hype: HypeMan, dt: number): void {
  hype.seconds += dt;
  hype.x += (hype.homeX - hype.x) * Math.min(1, dt * 1.5);
  hype.y = FIELD.height / 2 + Math.sin(hype.seconds * 1.1) * 175;
}
