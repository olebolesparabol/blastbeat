import type { BossKind, Wave } from '../../song/structure';
import type { Enemy } from '../types';
import type { World } from '../World';
import { addDj, moveDj, onDjStep } from './dj';
import { addHypeMen, moveHypeMan, onHypeStep } from './hypeMan';
import { addJazz, moveJazz, onJazzStep } from './jazz';
import { addPopWave, movePop, onPopStep } from './pop';
import { addReviewer, moveReviewer, onReviewerStep } from './reviewer';
import { addSubwoofers, moveSubwoofer, onSubwooferStep } from './subwoofer';

/** Every enemy is a file of its own. This is the only place that knows them all. */
export function addWave(world: World, wave: Wave): void {
  if (wave.enemy === 'pop') addPopWave(world, wave);
  else if (wave.enemy === 'sub') addSubwoofers(world, wave.count);
  else if (wave.enemy === 'hype') addHypeMen(world, wave.count);
  else addJazz(world, wave.count);
}

export const addBoss: Record<BossKind, (world: World) => void> = { dj: addDj, reviewer: addReviewer };

/** What it does on every sixteenth note. */
export function onEnemyStep(world: World, enemy: Enemy, step: number): void {
  switch (enemy.kind) {
    case 'pop':
      return onPopStep(world, enemy, step);
    case 'sub':
      return onSubwooferStep(world, enemy);
    case 'hype':
      return onHypeStep(world, enemy);
    case 'dj':
      return onDjStep(world, enemy, step);
    case 'jazz':
      return onJazzStep(world, enemy, step);
    case 'reviewer':
      return onReviewerStep(world, enemy, step);
  }
}

export function moveEnemy(enemy: Enemy, dt: number): void {
  switch (enemy.kind) {
    case 'pop':
      return movePop(enemy, dt);
    case 'sub':
      return moveSubwoofer(enemy, dt);
    case 'hype':
      return moveHypeMan(enemy, dt);
    case 'dj':
      return moveDj(enemy, dt);
    case 'jazz':
      return moveJazz(enemy, dt);
    case 'reviewer':
      return moveReviewer(enemy, dt);
  }
}
