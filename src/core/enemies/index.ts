import type { BossKind, Wave } from '../../levels/Level';
import type { Enemy } from '../types';
import type { World } from '../World';
import { addBandleader, moveBandleader, onBandleaderStep } from './bandleader';
import { addBears, moveBear, onBearStep } from './bear';
import { addCrooners, moveCrooner, onCroonerStep } from './crooner';
import { addDj, moveDj, onDjStep } from './dj';
import { addHypeMen, moveHypeMan, onHypeStep } from './hypeMan';
import { moveJazz, onJazzStep } from './jazz';
import { addKittens, moveKitten, onKittenStep } from './kitten';
import { addPopWave, movePop, onPopStep } from './pop';
import { addReviewer, moveReviewer, onReviewerStep } from './reviewer';
import { addSubwoofers, moveSubwoofer, onSubwooferStep } from './subwoofer';

/** Every enemy is a file of its own. This is the only place that knows them all. */
export function addWave(world: World, wave: Wave): void {
  switch (wave.enemy) {
    case 'pop':
      return addPopWave(world, wave);
    case 'sub':
      return addSubwoofers(world, wave.count);
    case 'hype':
      return addHypeMen(world, wave.count);
    case 'kitten':
      return addKittens(world, wave);
    case 'bear':
      return addBears(world, wave.count);
    case 'crooner':
      return addCrooners(world, wave.count);
  }
}

export const addBoss: Record<BossKind, (world: World) => void> = { dj: addDj, bandleader: addBandleader, reviewer: addReviewer };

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
    case 'kitten':
      return onKittenStep(world, enemy, step);
    case 'bear':
      return onBearStep(world, enemy);
    case 'crooner':
      return onCroonerStep(world, enemy, step);
    case 'bandleader':
      return onBandleaderStep(world, enemy, step);
    case 'jazz':
      return onJazzStep(world, enemy, step);
    case 'reviewer':
      return onReviewerStep(world, enemy, step);
  }
}

export function moveEnemy(world: World, enemy: Enemy, dt: number): void {
  switch (enemy.kind) {
    case 'pop':
      return movePop(enemy, dt);
    case 'sub':
      return moveSubwoofer(enemy, dt);
    case 'hype':
      return moveHypeMan(enemy, dt);
    case 'dj':
      return moveDj(enemy, dt);
    case 'kitten':
      return moveKitten(world, enemy, dt);
    case 'bear':
      return moveBear(enemy, dt);
    case 'crooner':
      return moveCrooner(enemy, dt);
    case 'bandleader':
      return moveBandleader(enemy, dt);
    case 'jazz':
      return moveJazz(enemy, dt);
    case 'reviewer':
      return moveReviewer(enemy, dt);
  }
}
