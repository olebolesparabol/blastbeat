import { describe, expect, it } from 'vitest';
import { stepInBar } from '../../src/core/Beat';
import { addReviewer, starsFor } from '../../src/core/enemies/reviewer';
import { addJazz } from '../../src/core/enemies/jazz';
import { addPopWave } from '../../src/core/enemies/pop';
import { seededRandom } from '../../src/core/random';
import type { Reviewer } from '../../src/core/types';
import { hitWith, input, newWorld, run, STEP } from '../helpers';

describe('pop fans', () => {
  it('all make the same move at the same time', () => {
    const world = newWorld();
    addPopWave(world, { bar: 0, enemy: 'pop', count: 7, shape: 'arrow' });
    const before = world.enemies.map(({ x, y }) => ({ x, y }));
    run(world, 1);
    const moves = world.enemies.map(({ x, y }, i) => `${(x - before[i].x).toFixed(3)} ${(y - before[i].y).toFixed(3)}`);
    expect(new Set(moves).size).toBe(1);
  });

  it('shoot one by one, on the beat, and light up first', () => {
    const world = newWorld(['drums'], seededRandom(8));
    addPopWave(world, { bar: 0, enemy: 'pop', count: 9, shape: 'line' });
    const shotsPerBeat: number[] = [];
    for (let i = 0; i < 6 / STEP; i++) {
      world.stage.safeSeconds = 9;
      const aiming = world.enemies.filter((enemy) => enemy.kind === 'pop' && enemy.aiming).length;
      const shots = world.step(STEP, input()).filter(({ type }) => type === 'enemyShot').length;
      if (shots === 0) continue;
      expect(stepInBar(Math.floor(world.beat.position)) % 4).toBe(0);
      expect(aiming).toBeGreaterThanOrEqual(shots);
      shotsPerBeat.push(shots);
    }
    expect(shotsPerBeat.length).toBeGreaterThan(4);
    expect(Math.max(...shotsPerBeat)).toBeLessThan(6);
  });

  it('are worth more to a bigger band', () => {
    const convert = (world: ReturnType<typeof newWorld>) => {
      addPopWave(world, { bar: 0, enemy: 'pop', count: 1, shape: 'line' });
      world.enemies[0].x = 600;
      world.damageEnemy(world.enemies[0], 99);
      return world.fans;
    };
    expect(convert(newWorld(['drums', 'bass', 'lead']))).toBe(3 * convert(newWorld()));
  });
});

describe('the crowd', () => {
  it('never has more shots in the air than the limit', () => {
    const world = newWorld(['drums'], seededRandom(3));
    addJazz(world, 9);
    let most = 0;
    for (let i = 0; i < 10 / STEP; i++) {
      world.stage.safeSeconds = 9;
      world.step(STEP, input());
      most = Math.max(most, world.hazards.length);
    }
    expect(most).toBe(world.tuning.crowd.maxShots);
  });
});

describe('jazz players', () => {
  it('never shoot on the beat', () => {
    const world = newWorld(['drums'], seededRandom(3));
    addJazz(world, 3);
    const shotsAt: number[] = [];
    for (let i = 0; i < 8 / STEP; i++) {
      world.stage.safeSeconds = 9;
      const shots = world.step(STEP, input()).filter((event) => event.type === 'enemyShot' && event.kind === 'blueNote');
      if (shots.length > 0) shotsAt.push(stepInBar(Math.floor(world.beat.position)));
    }
    expect(shotsAt.length).toBeGreaterThan(8);
    expect(shotsAt.filter((step) => step % 4 === 0)).toEqual([]);
  });

  it('light up before they shoot', () => {
    const world = newWorld(['drums'], seededRandom(3));
    addJazz(world, 1);
    let warned = false;
    for (let i = 0; i < 4 / STEP; i++) {
      const [player] = world.enemies;
      const aimed = player.kind === 'jazz' && player.aiming;
      const shot = world.step(STEP, input()).some(({ type }) => type === 'enemyShot');
      if (shot) expect(warned).toBe(true);
      warned = aimed;
    }
  });
});

describe('the reviewer', () => {
  const withBoss = () => {
    const world = newWorld(['drums'], seededRandom(5));
    addReviewer(world);
    return { world, boss: world.enemies[0] as Reviewer };
  };

  it('gives more stars the worse it goes for him, but never five', () => {
    const { boss } = withBoss();
    const ratings = [1, 0.7, 0.45, 0.2, 0.001].map((share) => starsFor({ ...boss, health: boss.maxHealth * share }));
    expect(ratings).toEqual([1, 2, 3, 4, 4]);
  });

  it('always leaves at least one lane open', () => {
    const { world, boss } = withBoss();
    boss.health = 1;
    let volleys = 0;
    for (let i = 0; i < 16 / STEP; i++) {
      world.stage.safeSeconds = 9;
      world.step(STEP, input());
      const stars = world.hazards.filter(({ kind }) => kind === 'star' || kind === 'hollowStar');
      if (stars.length === 0) continue;
      volleys += 1;
      expect(stars.filter(({ kind }) => kind === 'hollowStar').length).toBeGreaterThanOrEqual(1);
    }
    expect(volleys).toBeGreaterThan(0);
  });

  it('reacts every time he has to give one more star', () => {
    const { world, boss } = withBoss();
    boss.x = 800;
    const swayed: number[] = [];
    for (let i = 0; i < 48; i++) {
      // Hit by a bullet inside the step, as in the game.
      world.shoot({ kind: 'bullet', x: boss.x, y: boss.y, vx: 0, vy: 0, radius: 5, damage: boss.maxHealth * 0.02 });
      for (const event of world.step(STEP, input())) if (event.type === 'swayed') swayed.push(event.stars);
    }
    expect(swayed).toEqual([2, 3, 4]);
  });

  it('ends the game when he is won over', () => {
    const { world, boss } = withBoss();
    boss.x = 800;
    world.damageEnemy(boss, 9999);
    expect(world.phase).toBe('won');
    hitWith(world, 'plink');
    expect(world.phase).toBe('won');
  });
});
