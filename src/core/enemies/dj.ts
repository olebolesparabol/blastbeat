import { barOf, stepInBar } from '../Beat';
import { between } from '../random';
import type { Dj } from '../types';
import type { World } from '../World';
import { FIELD } from '../../tuning';
import { moodOf } from './boss';
import { addPopWave } from './pop';

const BLOCK = 20;
const QUOTES: Record<number, readonly string[]> = {
  1: ['“Put your hands up!”', '“Are you ready?”'],
  2: ['“Who touched my laptop?”', '“Louder! I mean, clap louder!”'],
  3: ['“It’s all live. I swear.”', '“Which button was it?”'],
  4: ['“Has anyone seen my USB stick?”', '“Do you take requests?”'],
};
export const DJ_LAST_QUOTE = '“Can you teach me the guitar?”';

export function addDj(world: World): void {
  const { health } = world.tuning.dj;
  world.addEnemy({
    kind: 'dj',
    x: FIELD.width + 140,
    y: FIELD.height / 2,
    radius: 50,
    health,
    maxHealth: health,
    seconds: 0,
    bars: -1,
    nextGap: null,
  });
}

/** The spectrum on his screen comes flying: a wall of blocks with one opening. These are the heights of the blocks. */
export function wallAround(world: World, boss: Dj, gapY: number): number[] {
  // The better you do, the tighter it gets, but the whole band always fits.
  const half = (world.tuning.dj.gap - (moodOf(boss) - 1) * 10) / 2;
  const heights: number[] = [];
  for (let y = BLOCK; y < FIELD.height; y += BLOCK * 2) if (Math.abs(y - gapY) >= half + BLOCK) heights.push(y);
  return heights;
}

function sendWall(world: World, boss: Dj, gapY: number): void {
  for (const y of wallAround(world, boss, gapY)) {
    world.addHazard({ kind: 'block', x: boss.x - 60, y, vx: -world.tuning.dj.wallSpeed, vy: 0, radius: BLOCK });
  }
}

const pickGap = (world: World): number => between(world.random, 140, FIELD.height - 160);

/** One attack a bar: the build-up, the drop, glow sticks, and then he lets the fans do the work. */
export function onDjStep(world: World, boss: Dj, step: number): void {
  const now = stepInBar(step);
  if (now === 0) boss.bars += 1;
  if (boss.bars < 1) return; // Gives you a bar to see who it is.
  const turn = (boss.bars - 1) % 4;

  if (turn === 0 && now === 0) {
    boss.nextGap = pickGap(world);
    const quotes = QUOTES[moodOf(boss)];
    world.emit({ type: 'says', quote: quotes[barOf(step) % quotes.length] });
  }
  if (turn === 1 && now === 0 && boss.nextGap !== null) {
    sendWall(world, boss, boss.nextGap);
    // From here on there is a second wall, not too far from the first opening.
    boss.nextGap = moodOf(boss) >= 2 ? Math.min(Math.max(boss.nextGap + between(world.random, -130, 130), 140), FIELD.height - 160) : null;
  }
  if (turn === 1 && now === 15 && boss.nextGap !== null) {
    sendWall(world, boss, boss.nextGap);
    boss.nextGap = null;
  }
  if (turn === 2 && (now === 4 || now === 12)) {
    const middle = Math.atan2(world.stage.y - boss.y, world.stage.x - boss.x);
    for (const i of now === 4 ? [-1, 0, 1] : [-0.5, 0.5]) {
      const angle = middle + i * 0.34;
      const { stickSpeed } = world.tuning.dj;
      world.addHazard({ kind: 'glowStick', x: boss.x - 40, y: boss.y, vx: Math.cos(angle) * stickSpeed, vy: Math.sin(angle) * stickSpeed, radius: 9 });
    }
  }
  if (turn === 3 && now === 0) addPopWave(world, { bar: 0, enemy: 'pop', count: 3 + moodOf(boss), shape: 'arrow' }, true);
}

export function moveDj(boss: Dj, dt: number): void {
  boss.seconds += dt;
  boss.x += (FIELD.width - 110 - boss.x) * Math.min(1, dt * 1.6);
  boss.y = FIELD.height / 2 + Math.sin(boss.seconds * 0.7) * 110;
}
