import { describe, expect, it } from 'vitest';
import { stepInBar } from '../../src/core/Beat';
import { addBandleader, BAND_ROOM, pickColumns } from '../../src/core/enemies/bandleader';
import { addBears } from '../../src/core/enemies/bear';
import { addCrooners } from '../../src/core/enemies/crooner';
import { addKittens } from '../../src/core/enemies/kitten';
import { seededRandom } from '../../src/core/random';
import { SEATS } from '../../src/core/stageShape';
import type { Bandleader, GameEvent, Hazard } from '../../src/core/types';
import type { World } from '../../src/core/World';
import { jazzClub } from '../../src/levels/jazzClub';
import { input, newWorld, run, STEP, types } from '../helpers';

const club = (seed = 3, members = jazzClub.band) => newWorld(members, seededRandom(seed), jazzClub);

/** Plays on while nobody can be hit, and looks at every step. */
function watch(world: World, seconds: number, look: (events: GameEvent[]) => void): void {
  for (let i = 0; i < seconds / STEP; i++) {
    world.stage.safeSeconds = 9;
    look(world.step(STEP, input()));
  }
}
const shotsOf = (events: GameEvent[], kind: Hazard['kind']) => events.filter((event) => event.type === 'enemyShot' && event.kind === kind).length;

describe('kittens', () => {
  it('follow each other along the same line', () => {
    const world = club();
    addKittens(world, { count: 5, shape: 'line', calm: true });
    const trails = new Map<number, Map<number, number>>();
    watch(world, 8, () => {
      for (const { id, x, y } of world.enemies) trails.set(id, (trails.get(id) ?? new Map()).set(Math.round(x / 4), y));
    });
    const [first, second] = [...trails.values()];
    const shared = [...first.keys()].filter((x) => second.has(x));
    expect(shared.length).toBeGreaterThan(20);
    for (const x of shared) expect(Math.abs(first.get(x)! - second.get(x)!)).toBeLessThan(8);
  });

  it('snap on two and four, and light up first', () => {
    const world = club();
    world.enemies = [];
    addKittens(world, { count: 9, shape: 'block' });
    let snaps = 0;
    let ready = 0;
    watch(world, 9, (events) => {
      const count = shotsOf(events, 'snap');
      const lit = ready;
      ready = world.enemies.filter((enemy) => enemy.kind === 'kitten' && enemy.aiming).length;
      if (count === 0) return;
      snaps += count;
      expect([4, 12]).toContain(stepInBar(Math.floor(world.beat.position)));
      expect(lit).toBeGreaterThanOrEqual(count);
    });
    expect(snaps).toBeGreaterThan(3);
  });
});

describe('the bear', () => {
  it('sends notes that bounce on the floor and never leave through it', () => {
    const world = club();
    addBears(world, 1);
    let lowest = 0;
    let bounces = 0;
    let before = 0;
    watch(world, 9, () => {
      const note = world.hazards.find(({ kind }) => kind === 'bounce');
      if (!note) return;
      lowest = Math.max(lowest, note.y);
      if (before > 0 && note.vy < 0) bounces += 1;
      before = note.vy;
    });
    expect(bounces).toBeGreaterThanOrEqual(1);
    expect(lowest).toBeLessThan(540);
  });
});

describe('the crooner', () => {
  const kiss = (world: World) => world.addHazard({ kind: 'kiss', x: world.stage.x + SEATS.bass, y: world.stage.y, vx: 0, vy: 0, radius: 14, health: 5, speed: 0 });

  it('makes someone stop playing, but nobody falls off', () => {
    const world = club();
    kiss(world);
    expect(world.step(STEP, input())).toContainEqual({ type: 'muted', member: 'bass', by: 'kiss' });
    expect(world.band.canPlay('bass')).toBe(false);
    expect(world.band.members).toHaveLength(6);
  });

  it('takes the love with him when he is won over', () => {
    const world = club();
    addCrooners(world, 1);
    kiss(world);
    world.step(STEP, input());
    const [crooner] = world.enemies;
    crooner.x = 700;
    world.shoot({ kind: 'bullet', x: 700, y: crooner.y, vx: 0, vy: 0, radius: 5, damage: 999 });
    expect(types(world.step(STEP, input()))).toContain('sober');
    expect(world.band.canPlay('bass')).toBe(true);
  });

  it('blows kisses that can be shot down', () => {
    const world = club(3, ['drums']);
    world.addHazard({ kind: 'kiss', x: world.stage.x + 200, y: world.stage.y, vx: 0, vy: 0, radius: 14, health: 5, speed: 100 });
    run(world, 0.9, { play: true });
    expect(world.hazards).toEqual([]);
    expect(world.band.muted).toEqual({});
  });
});

describe('the bandleader', () => {
  const withBoss = () => {
    const world = club(5);
    addBandleader(world);
    return { world, boss: world.enemies[0] as Bandleader };
  };

  it('is wide open while he looks in the mirror', () => {
    const { world, boss } = withBoss();
    boss.x = 800;
    world.damageEnemy(boss, 10);
    const normal = boss.maxHealth - boss.health;
    boss.mirror = true;
    world.damageEnemy(boss, 10);
    expect(boss.maxHealth - boss.health).toBe(normal * 3);
  });

  it('always leaves room for the whole band between the trumpets, or beside them', () => {
    const random = seededRandom(9);
    for (let i = 0; i < 300; i++) {
      const stageX = 140 + random() * 510;
      const columns = pickColumns(random, stageX, 1 + (i % 4));
      // Anywhere the stage can go, with a bit of air on each side.
      const free = Array.from({ length: 52 }, (_, k) => 140 + k * 10).some((x) =>
        columns.every((column) => column < x + SEATS.keys - 30 || column > x + SEATS.vocals + 30),
      );
      expect(free, `${columns}`).toBe(true);
      if (columns.length === 2) expect(columns[1] - columns[0]).toBeGreaterThanOrEqual(BAND_ROOM);
    }
  });

  it('shows where the trumpets come before they do', () => {
    const { world, boss } = withBoss();
    boss.health = 1;
    let shown: number[] = [];
    let volleys = 0;
    watch(world, 20, (events) => {
      if (shotsOf(events, 'brass') > 0) {
        volleys += 1;
        const columns = world.hazards.filter((hazard) => hazard.kind === 'brass').map(({ x }) => x);
        expect(columns.some((x) => shown.includes(x))).toBe(true);
      }
      if (boss.columns.length > 0) shown = [...boss.columns];
    });
    expect(volleys).toBeGreaterThan(4);
  });
});

describe('the guitar solos of the song', () => {
  it('charge the solo twice as fast', () => {
    const charged = (bar: number) => {
      const world = club();
      world.beat.position = bar * 16;
      world.soloing = bar > 0;
      world.lead.update(world, 1);
      return world.lead.charge;
    };
    expect(charged(20)).toBeCloseTo(charged(0) * 2);
  });
});
