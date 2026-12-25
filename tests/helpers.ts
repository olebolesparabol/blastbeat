import { STEP_SECONDS } from '../src/core/FixedStep';
import type { Random } from '../src/core/random';
import type { GameEvent, Member, PlayerInput } from '../src/core/types';
import { World } from '../src/core/World';
import { loadTuning } from '../src/tuning';

export const STEP = STEP_SECONDS;

export const input = (override: Partial<PlayerInput> = {}): PlayerInput => ({
  moveX: 0,
  moveY: 0,
  target: null,
  play: false,
  scream: false,
  ...override,
});

/** A world in the count-in, before any enemies, with the band you ask for. */
export function newWorld(members: readonly Member[] = ['drums'], random: Random = () => 0.5): World {
  return new World(loadTuning(), random, { bar: 0, members });
}

export function run(world: World, seconds: number, wanted: Partial<PlayerInput> = {}): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) events.push(...world.step(STEP, input(wanted)));
  return events;
}

export const types = (events: readonly GameEvent[]): string[] => events.map(({ type }) => type);

/** A shot from an enemy that is about to hit the stage. */
export function hitWith(world: World, kind: 'plink' | 'page' | 'hollowStar'): GameEvent[] {
  const { x, y } = world.stage;
  world.addHazard({ kind, x: x + 5, y, vx: 0, vy: 0, radius: 8, health: 6 } as Parameters<World['addHazard']>[0]);
  return world.step(STEP, input());
}
