import { describe, expect, it } from 'vitest';
import { reviewOf } from '../../src/core/review';
import { newWorld } from '../helpers';

const FULL = ['drums', 'rhythm', 'bass', 'lead', 'vocals'] as const;

describe('the review', () => {
  const after = (change: (world: ReturnType<typeof newWorld>) => void) => {
    const world = newWorld(FULL);
    world.convinced = world.expected;
    change(world);
    return reviewOf(world).stars;
  };

  it('never gives five stars, not even to a perfect show', () => {
    expect(after(() => {})).toBe(4);
  });

  it('takes a star for each encore, for a crowd that left, and for a band that fell apart', () => {
    expect(after((world) => (world.encores -= 1))).toBe(3);
    expect(after((world) => (world.convinced *= 0.7))).toBe(3);
    expect(after((world) => world.band.lose('vocals'))).toBe(3);
  });

  it('never goes below one', () => {
    expect(after((world) => Object.assign(world, { encores: 0, convinced: 0 }))).toBe(1);
  });
});
