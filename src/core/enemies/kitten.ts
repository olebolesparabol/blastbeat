import type { Wave } from '../../levels/Level';
import { FIELD } from '../../tuning';
import { stepInBar } from '../Beat';
import { between } from '../random';
import type { Kitten } from '../types';
import type { World } from '../World';

const SPACING = 52;
/** How far they swing up and down. */
const REACH = 95;
/** Pixels for each radian, so it is about 500 from one top to the next. */
const WAVE_LENGTH = 80;

/** They come in single file, or in two files that cross each other. */
export function addKittens(world: World, { count, shape, calm = false }: Pick<Wave, 'count' | 'shape' | 'calm'>, returning = false): void {
  const middleY = between(world.random, REACH + 60, FIELD.height - REACH - 60);
  for (let i = 0; i < count; i++) {
    const side = shape === 'block' && i % 2 === 1 ? -1 : 1;
    const place = shape === 'block' ? Math.floor(i / 2) : i;
    const kitten = { x: FIELD.width + 30 + place * SPACING, middleY, side } as const;
    world.addEnemy({ kind: 'kitten', ...kitten, y: heightOf(kitten), radius: 17, health: world.tuning.kitten.health, calm, returning, shotStep: null, aiming: false });
  }
}

/** Everyone follows the same line through the room, so they move like one long tail. */
const heightOf = ({ x, middleY, side }: Pick<Kitten, 'x' | 'middleY' | 'side'>): number => middleY + side * Math.sin(x / WAVE_LENGTH) * REACH;

/** How many steps before a shot it lights up. */
const WARNING = 4;

/** They snap their fingers on two and four, because only tourists clap on one. */
export function onKittenStep(world: World, kitten: Kitten, step: number): void {
  const { snapChance, snapSpeed } = world.tuning.kitten;
  const now = stepInBar(step);
  if (now === 0) {
    const shoots = !kitten.calm && world.random() < snapChance;
    kitten.shotStep = shoots ? (world.random() < 0.5 ? 4 : 12) : null;
  }
  const canShoot = kitten.shotStep !== null && kitten.x < FIELD.width && kitten.x > world.stage.x + 260;
  const warned = kitten.aiming; // Nobody shoots without a warning, not even on the way in.
  kitten.aiming = canShoot && now < kitten.shotStep! && kitten.shotStep! - now <= WARNING;
  if (canShoot && warned && now === kitten.shotStep) {
    // A little in your direction, but they are too cool to really aim.
    const lean = Math.min(Math.max((world.stage.y - kitten.y) / (kitten.x - world.stage.x), -0.3), 0.3);
    world.addHazard({ kind: 'snap', x: kitten.x - 15, y: kitten.y, vx: -snapSpeed, vy: lean * snapSpeed, radius: 7 });
  }
}

export function moveKitten(world: World, kitten: Kitten, dt: number): void {
  kitten.x -= world.tuning.kitten.speed * dt;
  kitten.y = heightOf(kitten);
}
