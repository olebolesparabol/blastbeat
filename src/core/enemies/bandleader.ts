import { FIELD } from '../../tuning';
import { barOf, stepInBar } from '../Beat';
import { between, type Random } from '../random';
import { SEATS } from '../stageShape';
import type { Bandleader } from '../types';
import type { World } from '../World';
import { moodOf } from './boss';
import { addJazz } from './jazz';
import { addKittens } from './kitten';

const QUOTES: Record<number, readonly string[]> = {
  1: ['“Nobody plays in my joint without asking.”', '“Nice band. Be a shame if it swung.”'],
  2: ['“Watch the suit! It is Italian!”', '“You got some nerve, kid.”'],
  3: ['“The hat stays ON.”', '“I am calling my cousin.”'],
  4: ['“Nobody saw nothing!”', '“It was like that when I got here!”'],
};
export const BANDLEADER_LAST_QUOTE = '“Can you do that to MY hair?”';

/** The space the whole band needs between two columns, with a bit to spare. */
export const BAND_ROOM = 300;

/** The big band leader, who also owns the club and most of the street. Very vain, and with something to hide. */
export function addBandleader(world: World): void {
  const { health } = world.tuning.bandleader;
  world.addEnemy({
    kind: 'bandleader',
    x: FIELD.width + 140,
    y: FIELD.height / 2,
    radius: 50,
    health,
    maxHealth: health,
    seconds: 0,
    bars: -1,
    mirror: false,
    spraying: false,
    columns: [],
    fromBelow: false,
  });
}

/** Where the trumpets will come down. From the second mood there are two, with room for the band between them. */
export function pickColumns(random: Random, stageX: number, mood: number): number[] {
  const middle = stageX + (SEATS.keys + SEATS.vocals) / 2;
  if (mood === 1) return [middle + between(random, -50, 50)];
  const first = between(random, 90, 330);
  return [first, first + between(random, BAND_ROOM, BAND_ROOM + 60)];
}

/** One attack a bar: the mirror, the brass section, his own trumpet, and then he lets the others do the work. */
export function onBandleaderStep(world: World, boss: Bandleader, step: number): void {
  const now = stepInBar(step);
  if (now === 0) boss.bars += 1;
  if (boss.bars < 1) return; // Gives you a bar to see who it is.
  const turn = (boss.bars - 1) % 4;
  const mood = moodOf(boss);
  const { brassSpeed, spraySpeed } = world.tuning.bandleader;

  if (turn === 0) {
    if (now === 0) {
      boss.mirror = true;
      const quotes = QUOTES[mood];
      world.emit({ type: 'says', quote: quotes[Math.floor(barOf(step) / 4) % quotes.length] });
    }
    if (now === 8) {
      boss.columns = pickColumns(world.random, world.stage.x, mood);
      boss.fromBelow = false;
    }
  }
  if (turn === 1) {
    boss.mirror = false;
    // Bap, bap, bap.
    if ([0, 2, 4].includes(now) || (boss.fromBelow && [12, 14].includes(now))) {
      const vy = boss.fromBelow ? -brassSpeed : brassSpeed;
      for (const x of boss.columns) world.addHazard({ kind: 'brass', x, y: boss.fromBelow ? FIELD.height + 40 : -40, vx: 0, vy, radius: 15 });
    }
    if (now === 5) boss.columns = [];
    if (now === 6 && mood >= 3) {
      // The answer comes from the other side.
      boss.columns = pickColumns(world.random, world.stage.x, mood);
      boss.fromBelow = true;
    }
    if (now === 15) boss.columns = [];
  }
  boss.spraying = turn === 2;
  if (turn === 2 && now % 2 === 0) {
    // He holds the trumpet like his uncle held something else, and swings it from one end to the other.
    const middle = Math.atan2(world.stage.y - boss.y, world.stage.x - boss.x);
    const way = barOf(step) % 8 < 4 ? 1 : -1;
    const angle = middle + way * (now / 14 - 0.5) * 1.5;
    world.addHazard({ kind: 'toot', x: boss.x - 60, y: boss.y + 8, vx: Math.cos(angle) * spraySpeed, vy: Math.sin(angle) * spraySpeed, radius: 9 });
  }
  if (turn === 3 && now === 0) {
    addKittens(world, { count: 3 + mood, shape: mood >= 3 ? 'block' : 'line' }, true);
    if (mood >= 2 && !world.enemies.some(({ kind }) => kind === 'jazz')) addJazz(world, mood >= 4 ? 2 : 1, true);
  }
}

export function moveBandleader(boss: Bandleader, dt: number): void {
  // He holds still for the mirror, of course.
  boss.seconds += boss.mirror ? dt * 0.25 : dt;
  boss.x += (FIELD.width - 110 - boss.x) * Math.min(1, dt * 1.6);
  boss.y = FIELD.height / 2 + Math.sin(boss.seconds * 0.75) * 115;
}
