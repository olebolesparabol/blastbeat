import { barOf, stepInBar } from '../Beat';
import { pickSome } from '../random';
import type { Reviewer } from '../types';
import type { World } from '../World';
import { FIELD } from '../../tuning';

const LANES = [0, 1, 2, 3, 4];
export const LANE_HEIGHT = FIELD.height / LANES.length;
export const laneY = (lane: number): number => (lane + 0.5) * LANE_HEIGHT;

/** The better you do, the better the rating, and the harder it is to survive. */
const QUOTES: Record<number, readonly string[]> = {
  1: ['“Derivative.”', '“Are the amplifiers broken?”', '“I left during the first song.”'],
  2: ['“Louder than it is good.”', '“The support act had a flute.”', '“Drums were audible.”'],
  3: ['“Competent, I suppose.”', '“My nephew would like this.”', '“Some notes were correct.”'],
  4: ['“Annoyingly memorable.”', '“I have heard worse. Once.”', '“Fine. But is it jazz?”'],
};
export const LAST_QUOTE = '“I always believed in them.”';

export function addReviewer(world: World): void {
  const { health } = world.tuning.reviewer;
  world.addEnemy({
    kind: 'reviewer',
    x: FIELD.width + 120,
    y: FIELD.height / 2,
    radius: 52,
    health,
    maxHealth: health,
    seconds: 0,
    bars: -1,
    lanes: [],
  });
}

/** From 1 to 4 stars, by how much health is left. The fifth star is for beating it. */
export const starsFor = ({ health, maxHealth }: Reviewer): number =>
  Math.min(4, 1 + Math.floor((1 - health / maxHealth) * 4));

/** One attack a bar: announce the rating, send the stars, mail a bad review, and then a burst of quotes. */
export function onReviewerStep(world: World, boss: Reviewer, step: number): void {
  const now = stepInBar(step);
  if (now === 0) boss.bars += 1;
  if (boss.bars < 1) return; // Gives you a bar to see who it is.
  const turn = (boss.bars - 1) % 4;

  if (turn === 0 && now === 0) {
    const stars = starsFor(boss);
    boss.lanes = pickSome(world.random, LANES, stars);
    const quotes = QUOTES[stars];
    world.emit({ type: 'rating', stars, quote: quotes[barOf(step) % quotes.length] });
  }
  if (turn === 1 && now === 0) {
    for (const lane of LANES) {
      const kind = boss.lanes.includes(lane) ? 'star' : 'hollowStar';
      world.addHazard({ kind, x: boss.x - 40, y: laneY(lane), vx: -world.tuning.reviewer.starSpeed, vy: 0, radius: 30 });
    }
    boss.lanes = [];
  }
  if (turn === 2 && now === 0) {
    const { pageSpeed, pageHealth } = world.tuning.reviewer;
    world.addHazard({ kind: 'page', x: boss.x - 60, y: boss.y, vx: -pageSpeed, vy: 0, radius: 16, health: pageHealth });
  }
  if (turn === 3 && (now === 0 || now === 8)) {
    const { spreadSpeed } = world.tuning.reviewer;
    const middle = Math.atan2(world.stage.y - boss.y, world.stage.x - boss.x);
    // Far enough apart that the whole band can slip through.
    for (const i of now === 0 ? [-1, 0, 1] : [-0.5, 0.5]) {
      const angle = middle + i * 0.32;
      world.addHazard({
        kind: 'quote',
        x: boss.x - 40,
        y: boss.y,
        vx: Math.cos(angle) * spreadSpeed,
        vy: Math.sin(angle) * spreadSpeed,
        radius: 8,
      });
    }
  }
}

export function moveReviewer(boss: Reviewer, dt: number): void {
  boss.seconds += dt;
  boss.x += (FIELD.width - 110 - boss.x) * Math.min(1, dt * 2);
  boss.y = FIELD.height / 2 + Math.sin(boss.seconds * 0.8) * 130;
}
