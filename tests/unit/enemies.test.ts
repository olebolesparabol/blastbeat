import { describe, expect, it } from 'vitest';
import { stepInBar } from '../../src/core/Beat';
import { moodOf } from '../../src/core/enemies/boss';
import { addDj } from '../../src/core/enemies/dj';
import { addHypeMen } from '../../src/core/enemies/hypeMan';
import { addReviewer } from '../../src/core/enemies/reviewer';
import { addSubwoofers } from '../../src/core/enemies/subwoofer';
import { addJazz } from '../../src/core/enemies/jazz';
import { addPopWave } from '../../src/core/enemies/pop';
import { seededRandom } from '../../src/core/random';
import type { Dj, HypeMan, Reviewer } from '../../src/core/types';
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
    const ratings = [1, 0.7, 0.45, 0.2, 0.001].map((share) => moodOf({ ...boss, health: boss.maxHealth * share }));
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
      for (const event of world.step(STEP, input())) if (event.type === 'swayed') swayed.push(event.mood);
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

describe('the subwoofer', () => {
  it('builds up for two bars, and then sends three waves that the deck cannot stop', () => {
    const world = newWorld(['drums'], seededRandom(2));
    addSubwoofers(world, 1);
    let highest = 0;
    let waves = 0;
    for (let i = 0; i < 9 / STEP && waves === 0; i++) {
      world.stage.safeSeconds = 9;
      const [sub] = world.enemies;
      waves = world.step(STEP, input()).filter((event) => event.type === 'enemyShot' && event.kind === 'wave').length;
      if (sub.kind === 'sub') highest = Math.max(highest, sub.charge);
    }
    expect(highest).toBe(1);
    expect(waves).toBe(3);
  });
});

describe('how often the subwoofer drops', () => {
  it('follows the tuning', () => {
    const drops = (restBeats: number) => {
      const world = newWorld(['drums'], seededRandom(2));
      world.tuning.sub.restBeats = restBeats;
      addSubwoofers(world, 1);
      let waves = 0;
      for (let i = 0; i < 18 / STEP; i++) {
        world.stage.safeSeconds = 9;
        waves += world.step(STEP, input()).filter((event) => event.type === 'enemyShot' && event.kind === 'wave').length;
      }
      return waves / 3;
    };
    expect(drops(2)).toBeGreaterThan(drops(6));
  });
});

describe('the hype man', () => {
  it('hides behind a crowd, and is on his own when it is gone', () => {
    const world = newWorld(['drums'], seededRandom(2));
    addPopWave(world, { bar: 0, enemy: 'pop', count: 7, shape: 'arrow', calm: true });
    run(world, 1.3);
    addHypeMen(world, 1);
    run(world, 3);
    const hype = world.enemies.find(({ kind }) => kind === 'hype') as HypeMan;
    const fans = world.enemies.filter(({ kind }) => kind === 'pop');
    expect(hype.x).toBeGreaterThan(Math.max(...fans.map(({ x }) => x)) - 10);
    // Someone stands in the line of fire.
    expect(fans.some(({ x, y }) => x < hype.x && Math.abs(y - hype.y) < 40)).toBe(true);
    world.enemies = [hype];
    run(world, 0.2);
    expect(hype.hiding).toBeNull();
  });

  it('makes the fans dance twice as fast until he is won over', () => {
    const distance = (hyped: boolean) => {
      const world = newWorld(['drums'], seededRandom(2));
      if (hyped) {
        addHypeMen(world, 1);
        world.enemies[0].x = 900;
      }
      addPopWave(world, { bar: 0, enemy: 'pop', count: 1, shape: 'line', calm: true });
      const fan = world.enemies.at(-1)!;
      const start = fan.x;
      run(world, 1.3);
      return start - fan.x;
    };
    expect(distance(true)).toBeGreaterThan(distance(false) * 1.7);
  });
});

describe('the DJ', () => {
  const withDj = () => {
    const world = newWorld(['drums', 'rhythm', 'bass', 'lead', 'vocals', 'keys'], seededRandom(5));
    addDj(world);
    return { world, boss: world.enemies[0] as Dj };
  };

  it('sends walls that always have room for the whole band, and shows where first', () => {
    const { world, boss } = withDj();
    boss.health = 1; // As hard as it gets.
    let walls = 0;
    let shown: number | null = null;
    for (let i = 0; i < 24 / STEP; i++) {
      world.stage.safeSeconds = 9;
      const before = boss.nextGap;
      const blocks = world.step(STEP, input()).filter((event) => event.type === 'enemyShot' && event.kind === 'block').length;
      if (blocks > 0) {
        walls += 1;
        shown = before;
        const heights = world.hazards.filter(({ kind, x }) => kind === 'block' && x > boss.x - 70).map(({ y }) => y);
        const above = Math.max(...heights.filter((y) => y < shown!), 0);
        const below = Math.min(...heights.filter((y) => y > shown!), 540);
        expect(below - above - 40).toBeGreaterThan(120);
      }
    }
    expect(walls).toBeGreaterThan(4);
  });

  it('pushes the blizzard back when he arrives, and loses it all in the end', () => {
    const { world, boss } = withDj();
    addPopWave(world, { bar: 0, enemy: 'pop', count: 3, shape: 'line' });
    boss.x = 800;
    expect(world.takeover).toBeCloseTo(0.45);
    world.damageEnemy(boss, boss.maxHealth / 2);
    expect(world.takeover).toBeGreaterThan(0.6);
    world.damageEnemy(boss, 9999);
    expect(world.phase).toBe('won');
    expect(world.takeover).toBe(1);
    expect(world.enemies).toEqual([]);
  });
});
