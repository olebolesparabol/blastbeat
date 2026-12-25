import { stepSeconds } from '../Beat';
import { between } from '../random';
import type { Wave } from '../../song/structure';
import type { PopFan } from '../types';
import type { World } from '../World';
import { FIELD } from '../../tuning';

const SPACING = 44;

/** Four moves, over and over, like the four chords in every pop song. */
const DANCE = [
  { x: -1, y: 0 },
  { x: 0, y: -1 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
];

/** Where each fan stands in the group. Negative y is up. */
function formation({ shape, count }: Wave): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, i) => {
    if (shape === 'block') return { x: (i % Math.ceil(count / 3)) * SPACING, y: (Math.floor(i / Math.ceil(count / 3)) - 1) * SPACING };
    const fromMiddle = i - (count - 1) / 2;
    return { x: shape === 'arrow' ? Math.abs(fromMiddle) * SPACING * 0.8 : 0, y: fromMiddle * SPACING };
  });
}

export function addPopWave(world: World, wave: Wave): void {
  const places = formation(wave);
  const reach = Math.max(...places.map(({ y }) => Math.abs(y))) + 40;
  const middle = between(world.random, reach + world.tuning.pop.moveDistance, FIELD.height - reach);
  places.forEach(({ x, y }, i) =>
    world.addEnemy({
      kind: 'pop',
      x: FIELD.width + 30 + x,
      y: middle + y,
      radius: 15,
      health: world.tuning.pop.health,
      shoots: !wave.calm && i % 2 === 0,
      move: 0,
      vx: 0,
      vy: 0,
      moveSeconds: 0,
    }),
  );
}

/** They only move on the beat, all of them, in the same direction. */
export function onPopStep(world: World, fan: PopFan, step: number): void {
  const { moveDistance, bulletSpeed, barsBetweenShots } = world.tuning.pop;
  if (step % 4 === 0) {
    const { x, y } = DANCE[fan.move % DANCE.length];
    fan.moveSeconds = stepSeconds(world.tuning.music.beatsPerMinute) * 2;
    fan.vx = (x * moveDistance) / fan.moveSeconds;
    fan.vy = (y * moveDistance) / fan.moveSeconds;
    fan.move += 1;
  }
  const onTheOne = step % (16 * barsBetweenShots) === 0;
  // From too close, there would be no time to react.
  if (onTheOne && fan.shoots && fan.x < FIELD.width && fan.x > world.stage.x + 180) {
    world.addHazard({ kind: 'plink', x: fan.x - 15, y: fan.y, vx: -bulletSpeed, vy: 0, radius: 7 });
  }
}

export function movePop(fan: PopFan, dt: number): void {
  const time = Math.min(dt, fan.moveSeconds);
  fan.x += fan.vx * time;
  fan.y += fan.vy * time;
  fan.moveSeconds -= time;
}
