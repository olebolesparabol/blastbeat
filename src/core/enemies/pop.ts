import { stepInBar, stepSeconds } from '../Beat';
import { between } from '../random';
import type { Wave } from '../../song/structure';
import type { PopFan } from '../types';
import type { World } from '../World';
import { FIELD } from '../../tuning';
import { isHyped } from './hypeMan';

const SPACING = 44;
/** Their arms are in the air, so they need more room upwards. */
const ROW = 58;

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
    if (shape === 'block') return { x: (i % Math.ceil(count / 3)) * SPACING, y: (Math.floor(i / Math.ceil(count / 3)) - 1) * ROW };
    const fromMiddle = i - (count - 1) / 2;
    return { x: shape === 'arrow' ? Math.abs(fromMiddle) * SPACING * 0.8 : (i % 2) * SPACING, y: fromMiddle * SPACING };
  });
}

export function addPopWave(world: World, wave: Wave, returning = false): void {
  const places = formation(wave);
  const reach = Math.max(...places.map(({ y }) => Math.abs(y))) + 40;
  const middle = between(world.random, reach + world.tuning.pop.moveDistance, FIELD.height - reach);
  places.forEach(({ x, y }) =>
    world.addEnemy({
      kind: 'pop',
      x: FIELD.width + 30 + x,
      y: middle + y,
      radius: 17,
      health: world.tuning.pop.health,
      calm: wave.calm ?? false,
      returning,
      shotStep: null,
      aiming: false,
      move: 0,
      vx: 0,
      vy: 0,
      moveSeconds: 0,
    }),
  );
}

/** How many steps before a shot it lights up. */
const WARNING = 4;

/**
 * They move as one, but each picks its own beat to shoot on. So the shots are scattered,
 * and there is always a way through.
 */
export function onPopStep(world: World, fan: PopFan, step: number): void {
  const { moveDistance, bulletSpeed, shotChance } = world.tuning.pop;
  const hyped = isHyped(world);
  if (step % (hyped ? 2 : 4) === 0) {
    const { x, y } = DANCE[fan.move % DANCE.length];
    fan.moveSeconds = stepSeconds(world.tuning.music.beatsPerMinute) * 2;
    fan.vx = (x * moveDistance) / fan.moveSeconds;
    fan.vy = (y * moveDistance) / fan.moveSeconds;
    fan.move += 1;
  }
  const now = stepInBar(step);
  if (now === 0) {
    const shoots = !fan.calm && world.random() < shotChance * (hyped ? 2 : 1);
    fan.shotStep = shoots ? 4 + 4 * Math.floor(world.random() * 3) : null; // Never on the one: that beat is the warning.
  }
  // From too close, there would be no time to react.
  const canShoot = fan.shotStep !== null && fan.x < FIELD.width && fan.x > world.stage.x + 260;
  fan.aiming = canShoot && now < fan.shotStep! && fan.shotStep! - now <= WARNING;
  if (canShoot && now === fan.shotStep) {
    world.addHazard({ kind: 'plink', x: fan.x - 15, y: fan.y, vx: -bulletSpeed, vy: 0, radius: 7 });
  }
}

export function movePop(fan: PopFan, dt: number): void {
  const time = Math.min(dt, fan.moveSeconds);
  fan.x += fan.vx * time;
  fan.y += fan.vy * time;
  fan.moveSeconds -= time;
}
