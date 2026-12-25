import { FIELD } from '../../tuning';
import { STEPS_PER_BAR, STEPS_PER_BEAT, stepSeconds } from '../Beat';
import { between } from '../random';
import type { Bear } from '../types';
import type { World } from '../World';

/** He takes a bar to find the string. Then two big notes, half a bar apart. */
const WIND_UP = STEPS_PER_BAR;
const NOTES = [WIND_UP, WIND_UP + 8];
/** Every bounce lasts a whole bar, so they always land on the one. */
const HOP_STEPS = STEPS_PER_BAR;

export function addBears(world: World, count: number): void {
  for (let i = 0; i < count; i++) {
    const lane = (FIELD.height - 120) / count;
    world.addEnemy({
      kind: 'bear',
      x: FIELD.width + 70 + i * 60,
      y: 60 + lane * i + between(world.random, lane * 0.35, lane * 0.65),
      radius: 38,
      health: world.tuning.bear.health,
      homeX: between(world.random, 770, 850),
      steps: 0,
      charge: 0,
      plucked: 99,
    });
  }
}

/** The tank. His notes are so heavy that they bounce across the floor, and you go over them or under them. */
export function onBearStep(world: World, bear: Bear): void {
  if (bear.x > FIELD.width - 60) return;
  const now = bear.steps % (WIND_UP + STEPS_PER_BAR + world.tuning.bear.restBeats * STEPS_PER_BEAT);
  bear.steps += 1;
  bear.plucked += 1;
  bear.charge = now < WIND_UP ? (now + 1) / WIND_UP : 0;
  if (!NOTES.includes(now)) return;
  bear.plucked = 0;
  const seconds = HOP_STEPS * stepSeconds(world.numbers.beatsPerMinute);
  const height = now === WIND_UP ? 330 : 190; // One high and one low.
  const gravity = (8 * height) / seconds ** 2;
  world.addHazard({ kind: 'bounce', x: bear.x - 30, y: bear.y, vx: -world.tuning.bear.noteSpeed, vy: 0, radius: 20, gravity, hop: (gravity * seconds) / 2 });
}

export function moveBear(bear: Bear, dt: number): void {
  if (bear.x > bear.homeX) bear.x -= 50 * dt;
}
