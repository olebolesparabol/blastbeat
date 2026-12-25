import { FIELD } from '../../tuning';
import { barOf, stepInBar } from '../Beat';
import { between } from '../random';
import type { Crooner } from '../types';
import type { World } from '../World';

export function addCrooners(world: World, count: number): void {
  for (let i = 0; i < count; i++) {
    world.addEnemy({
      kind: 'crooner',
      x: FIELD.width + 60,
      y: FIELD.height / 2,
      radius: 22,
      health: world.tuning.crooner.health,
      homeX: 850 - i * 70,
      seconds: between(world.random, 0, 6),
      singing: false,
    });
  }
}

/** The troublemaker. He blows kisses, and whoever is hit falls in love and stops playing until he is gone. */
export function onCroonerStep(world: World, crooner: Crooner, step: number): void {
  const now = stepInBar(step);
  if (crooner.x > FIELD.width - 30) return;
  crooner.singing = barOf(step) % 2 === 0;
  if (!crooner.singing || now !== 8) return;
  const { kissSpeed, kissHealth } = world.tuning.crooner;
  world.addHazard({ kind: 'kiss', x: crooner.x - 25, y: crooner.y - 10, vx: -kissSpeed, vy: 0, radius: 14, health: kissHealth, speed: kissSpeed });
}

/** Sways slowly, with his eyes closed. */
export function moveCrooner(crooner: Crooner, dt: number): void {
  crooner.seconds += dt;
  crooner.x += (crooner.homeX + Math.sin(crooner.seconds * 1.4) * 30 - crooner.x) * Math.min(1, dt * 1.4);
  crooner.y = FIELD.height / 2 + Math.sin(crooner.seconds * 0.7) * 150;
}
