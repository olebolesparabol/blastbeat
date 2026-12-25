import { stepInBar } from '../Beat';
import { between, pickSome } from '../random';
import type { JazzPlayer } from '../types';
import type { World } from '../World';
import { FIELD } from '../../tuning';

/** Every sixteenth that isn't on the beat. */
const OFF_BEAT = [3, 5, 6, 7, 9, 10, 11, 13, 14, 15];
/** How many steps before a shot it lights up. */
const WARNING = 3;

/** The brass section. They only come out for the band leader. */
export function addJazz(world: World, count: number, returning = false): void {
  for (let i = 0; i < count; i++) {
    const lane = FIELD.height / count;
    const y = lane * i + between(world.random, lane * 0.3, lane * 0.7);
    world.addEnemy({
      kind: 'jazz',
      x: FIELD.width + 40,
      y,
      radius: 20,
      health: world.tuning.jazz.health,
      homeX: between(world.random, 680, 860),
      homeY: y,
      seconds: between(world.random, 0, 10),
      barsLeft: world.tuning.jazz.staysBars,
      shotSteps: [],
      aiming: false,
      returning,
    });
  }
}

/** Improvises: picks new moments to shoot in every bar, and never one that you would expect. */
export function onJazzStep(world: World, player: JazzPlayer, step: number): void {
  const now = stepInBar(step);
  if (now === 0) {
    player.barsLeft -= 1;
    player.shotSteps = player.barsLeft < 0 ? [] : pickSome(world.random, OFF_BEAT, world.tuning.jazz.shotsPerBar);
    if (player.barsLeft < 0) player.homeX = -100; // The gig is over. Leaves without a word.
  }
  player.aiming = player.shotSteps.some((shot) => shot >= now && shot - now <= WARNING);
  if (player.shotSteps.includes(now) && player.x < FIELD.width) {
    const { stage, tuning } = world;
    const angle = Math.atan2(stage.y - player.y, stage.x - player.x) + between(world.random, -0.12, 0.12);
    world.addHazard({
      kind: 'blueNote',
      x: player.x,
      y: player.y,
      vx: Math.cos(angle) * tuning.jazz.bulletSpeed,
      vy: Math.sin(angle) * tuning.jazz.bulletSpeed,
      radius: 8,
    });
  }
}

/** Sways to a rhythm of its own. */
export function moveJazz(player: JazzPlayer, dt: number): void {
  player.seconds += dt;
  const goalX = player.homeX + Math.sin(player.seconds * 1.3) * 45;
  const goalY = player.homeY + Math.sin(player.seconds * 1.9) * 38;
  const pull = Math.min(1, dt * 1.6);
  player.x += (goalX - player.x) * pull;
  player.y += (goalY - player.y) * pull;
}
