import { between } from '../random';
import type { HypeMan } from '../types';
import type { World } from '../World';
import { FIELD } from '../../tuning';

export function addHypeMen(world: World, count: number): void {
  for (let i = 0; i < count; i++) {
    world.addEnemy({
      kind: 'hype',
      x: FIELD.width + 120,
      y: FIELD.height / 2,
      radius: 20,
      health: world.tuning.hype.health,
      homeX: 880 - i * 60,
      hiding: null,
      seconds: between(world.random, 0, 6),
    });
  }
}

/** The troublemaker. He never shoots, but while he is on the screen, all the fans dance and shoot twice as much. */
export const isHyped = (world: World): boolean => world.enemies.some(({ kind, x }) => kind === 'hype' && x < FIELD.width);

/** Fans this close to the last one in line are part of the same crowd. */
const CROWD_WIDTH = 200;
/** He doesn't follow them all the way to the band. */
const BRAVEST = 560;

/** He hides behind the crowd that arrived last. When it is gone, he has to manage on his own until the next one comes. */
export function onHypeStep(world: World, hype: HypeMan): void {
  const fans = world.enemies.filter(({ kind, x }) => kind === 'pop' && x > BRAVEST);
  if (fans.length === 0) {
    hype.hiding = null;
    return;
  }
  const last = Math.max(...fans.map(({ x }) => x));
  const crowd = fans.filter(({ x }) => x > last - CROWD_WIDTH);
  hype.hiding = {
    x: last + world.tuning.hype.hideDistance, // Off the screen, if that is where the last ones are.
    y: crowd.reduce((sum, { y }) => sum + y, 0) / crowd.length,
  };
}

export function moveHypeMan(hype: HypeMan, dt: number): void {
  hype.seconds += dt;
  const { hiding, homeX, seconds } = hype;
  // Alone, he runs up and down in a panic. Behind the others, he only bounces a little.
  const x = hiding?.x ?? homeX;
  const y = hiding ? hiding.y + Math.sin(seconds * 4) * 12 : FIELD.height / 2 + Math.sin(seconds * 1.1) * 175;
  const turn = Math.min(1, dt * 2.5);
  hype.x += (x - hype.x) * turn;
  hype.y += (y - hype.y) * turn;
}
