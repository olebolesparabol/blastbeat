import { STEP_SECONDS } from '../../src/core/FixedStep';
import { between, seededRandom, type Random } from '../../src/core/random';
import type { PlayerInput } from '../../src/core/types';
import { gapToStage } from '../../src/core/stageShape';
import { reviewOf } from '../../src/core/review';
import { World, type Start } from '../../src/core/World';
import { festival } from '../../src/levels/festival';
import type { Level } from '../../src/levels/Level';
import { FIELD, type Tuning } from '../../src/tuning';

/**
 * A player made of numbers. The robot in the Breakout game never missed, so it could prove that a level was
 * possible, but not whether it was too hard. This one sees everything late, misjudges, and sometimes looks away.
 */
export interface Skill {
  /** Seconds from something happens until the robot knows. */
  reaction: number;
  /** How far off, in pixels, it judges where a shot is going. */
  error: number;
  /** Share of the time where it doesn't notice the shots at all. */
  distracted: number;
}

export const SKILLS = {
  beginner: { reaction: 0.4, error: 26, distracted: 0.3 },
  average: { reaction: 0.28, error: 15, distracted: 0.15 },
  good: { reaction: 0.2, error: 7, distracted: 0.04 },
} satisfies Record<string, Skill>;

const DECIDE_EVERY = 12;
const DIRECTIONS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]];

interface Seen {
  threats: { x: number; y: number; vx: number; vy: number; radius: number }[];
  enemies: { x: number; y: number }[];
  pickup: { x: number; y: number } | null;
}

const look = (world: World, random: Random, { error }: Skill): Seen => ({
  threats: [...world.hazards.filter(({ kind }) => kind !== 'hollowStar'), ...world.enemies.map((e) => ({ vx: 0, vy: 0, ...e }))].map(
    ({ x, y, vx, vy, radius }) => ({ x, y: y + between(random, -error, error), vx, vy, radius }),
  ),
  enemies: world.enemies.filter(({ x }) => x < FIELD.width).map(({ x, y }) => ({ x, y })),
  pickup: world.pickups.list[0] ?? null,
});

function decide(world: World, seen: Seen, skill: Skill, noticing: boolean): [number, number] {
  const { stage, tuning } = world;
  const cost = ([dx, dy]: number[]): number => {
    let total = 0;
    for (const t of [0.12, 0.3, 0.5]) {
      const x = Math.min(Math.max(stage.x + dx * tuning.stage.speed * t, 140), FIELD.width * 0.68);
      const y = Math.min(Math.max(stage.y + dy * tuning.stage.speed * t, 80), FIELD.height - 50);
      if (noticing) {
        for (const threat of seen.threats) {
          const later = t + skill.reaction;
          const gap = gapToStage({ x: threat.x + threat.vx * later, y: threat.y + threat.vy * later }, { x, y }) - threat.radius;
          if (gap < 34) total += (34 - gap) * (gap < 6 ? 12 : 3);
        }
      }
      if (seen.pickup) total += gapToStage(seen.pickup, { x, y }) * 0.5;
      else {
        const target = seen.enemies.reduce((best, e) => (Math.abs(e.y - stage.y) < Math.abs(best.y - stage.y) ? e : best), seen.enemies[0] ?? { x: 0, y: FIELD.height / 2 });
        total += Math.abs(target.y - y) * 0.25 + Math.abs(220 - x) * 0.15;
      }
    }
    return total;
  };
  const best = DIRECTIONS.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  return [best[0], best[1]];
}

export interface Result {
  won: boolean;
  seconds: number;
  /** The bar where it ended. */
  bar: number;
  fans: number;
  encoresUsed: number;
  /** Hits taken in each section, by name. */
  hits: Record<string, number>;
  /** Average number of members on the stage. */
  bandSize: number;
  hadKeys: boolean;
  /** Seconds from the boss arrived until the end. */
  bossSeconds: number;
  stars: number;
  /** How much of the level was the band's just before the boss came. */
  takeover: number;
}

export function play(tuning: Tuning, skill: Skill, seed: number, level: Level = festival, start?: Start): Result {
  const world = new World(tuning, seededRandom(seed), level, start);
  const random = seededRandom(seed + 5000);
  const memory: Seen[] = [];
  const delay = Math.round(skill.reaction / STEP_SECONDS / DECIDE_EVERY);
  const input: PlayerInput = { moveX: 0, moveY: 0, target: null, play: true, scream: false };
  const hits: Record<string, number> = {};
  let section = 'Count-in';
  let noticing = true;
  let bandSteps = 0;
  let steps = 0;
  let hadKeys = false;
  let bossAt = 0;
  let takeover = 0;
  for (; world.phase === 'playing' && steps < 360 / STEP_SECONDS; steps++) {
    if (steps % DECIDE_EVERY === 0) {
      memory.push(look(world, random, skill));
      if (steps % 96 === 0) noticing = random() >= skill.distracted;
      const seen = memory[Math.max(0, memory.length - 1 - delay)];
      [input.moveX, input.moveY] = decide(world, seen, skill, noticing);
      input.scream = seen.threats.filter(({ x, y }) => Math.hypot(x - world.stage.x, y - world.stage.y) < 220).length >= 3;
    }
    for (const event of world.step(STEP_SECONDS, input)) {
      if (event.type === 'section') section = event.name;
      if (event.type === 'section' && level.sections.at(-1)!.name === event.name) bossAt = steps;
      if (event.type === 'fellOff' || event.type === 'encore' || event.type === 'gameOver') hits[section] = (hits[section] ?? 0) + 1;
      if (event.type === 'joined' && event.member === 'keys') hadKeys = true;
    }
    if (!bossAt) takeover = world.takeover;
    bandSteps += world.band.members.length;
  }
  return {
    won: world.phase === 'won',
    seconds: steps * STEP_SECONDS,
    bar: Math.floor(world.beat.position / 16),
    fans: world.fans,
    encoresUsed: tuning.band.encores - world.encores,
    hits,
    bandSize: bandSteps / steps,
    hadKeys,
    stars: reviewOf(world).stars,
    takeover,
    bossSeconds: bossAt ? (steps - bossAt) * STEP_SECONDS : 0,
  };
}
