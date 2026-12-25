import { describe, expect, it } from 'vitest';
import { addPopWave } from '../../src/core/enemies/pop';
import { FULL_BAND } from '../../src/core/Band';
import { reviewOf } from '../../src/core/review';
import { newWorld } from '../helpers';

describe('the review', () => {
  const after = (fans: number, change: (world: ReturnType<typeof newWorld>) => void = () => {}) => {
    const world = newWorld(FULL_BAND);
    Object.assign(world.tuning.festival, { twoStars: 100, threeStars: 200 });
    world.fans = fans;
    change(world);
    return reviewOf(world).stars;
  };
  const fallenApart = (world: ReturnType<typeof newWorld>) => world.band.lose('vocals');

  it('gives one to three stars for the fans, and nothing else', () => {
    expect([0, 99, 100, 199, 200].map((fans) => after(fans, fallenApart))).toEqual([1, 1, 2, 2, 3]);
  });

  it('saves the fourth for a big crowd and a perfect show, and never gives five', () => {
    expect(after(9999)).toBe(4);
    expect(after(9999, fallenApart)).toBe(3);
    expect(after(9999, (world) => (world.encores -= 1))).toBe(3);
    expect(after(150)).toBe(2);
  });

  it('counts nobody twice, so a slow boss fight is not worth more', () => {
    const won = (returning: boolean) => {
      const world = newWorld(['drums', 'bass']);
      addPopWave(world, { bar: 0, enemy: 'pop', count: 3, shape: 'line' }, returning);
      for (const fan of [...world.enemies]) {
        fan.x = 600;
        world.damageEnemy(fan, 999);
      }
      expect(world.enemies).toEqual([]);
      return world.fans;
    };
    expect(won(false)).toBe(6);
    expect(won(true)).toBe(0);
  });
});
