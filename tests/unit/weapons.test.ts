import { describe, expect, it } from 'vitest';
import { stepSeconds } from '../../src/core/Beat';
import type { World } from '../../src/core/World';
import { hitWith, newWorld, run, types } from '../helpers';

/** A target that stands still. */
function addTarget(world: World, x: number, y: number, health = 1000) {
  world.addEnemy({ kind: 'jazz', x, y, radius: 20, health, homeX: x, homeY: y, seconds: 0, barsLeft: 99, shotSteps: [], aiming: false });
  return world.enemies.at(-1)!;
}

const BAR = 16 * stepSeconds(180);

describe('weapons', () => {
  it('drums fire once per sixteenth note, and only while playing', () => {
    const world = newWorld();
    run(world, BAR / 2, { play: false });
    expect(world.shots).toHaveLength(0);
    run(world, BAR / 4, { play: true });
    expect(world.shots).toHaveLength(4);
  });

  it('the rhythm guitar spreads to both sides, half as often as the drums', () => {
    const world = newWorld(['rhythm']);
    run(world, BAR / 2, { play: true });
    const { degrees } = world.tuning.rhythm;
    const angles = world.shots.map(({ vx, vy }) => Math.round((Math.atan2(vy, vx) * 1800) / Math.PI) / 10);
    expect(world.shots).toHaveLength(2 * 4);
    expect([...new Set(angles)].sort((a, b) => a - b)).toEqual([-degrees, -degrees / 2, degrees / 2, degrees]);
  });

  it('bass grenades go off exactly on the beat, two beats later', () => {
    const world = newWorld(['drums', 'bass']);
    let boomAt = NaN;
    for (let i = 0; i < 400 && Number.isNaN(boomAt); i++) {
      if (types(run(world, 1 / 120, { play: true })).includes('boom')) boomAt = world.beat.position;
    }
    expect(Math.abs(Math.floor(boomAt) % 4)).toBe(0);
    expect(boomAt - Math.floor(boomAt)).toBeLessThan(0.11);
  });

  it('the solo cuts through everything in its line, and nothing else', () => {
    const world = newWorld(['drums', 'lead']);
    const near = addTarget(world, 500, world.stage.y);
    const far = addTarget(world, 800, world.stage.y);
    const above = addTarget(world, 500, world.stage.y - 120);
    world.lead.charge = 1;
    world.band.members.shift(); // No drums, so only the solo does damage.
    run(world, BAR / 2, { play: true });
    expect(near.health).toBeLessThan(1000);
    expect(far.health).toBe(near.health);
    expect(above.health).toBe(1000);
  });

  it('the solo waits, fully charged, until you play', () => {
    const world = newWorld(['drums', 'lead']);
    expect(types(run(world, world.tuning.lead.chargeSeconds + 1))).not.toContain('solo');
    expect(world.lead.charge).toBe(1);
    expect(types(run(world, BAR / 2, { play: true }))).toContain('solo');
  });

  it('the scream clears the screen, and then has to recharge', () => {
    const world = newWorld(['drums', 'vocals']);
    world.addHazard({ kind: 'plink', x: 700, y: 100, vx: 0, vy: 0, radius: 7 });
    expect(types(run(world, 0.05, { scream: true }))).toContain('scream');
    expect(world.hazards).toHaveLength(0);
    expect(types(run(world, 0.5, { scream: true }))).not.toContain('scream');
  });

  it('keyboard notes find a target that you are not aiming at', () => {
    const world = newWorld(['keys']);
    const target = addTarget(world, 600, 60);
    run(world, 1.3, { play: true });
    expect(target.health).toBeLessThan(1000);
  });

  it('are gone when the member who plays them is silenced', () => {
    const world = newWorld(['drums'], () => 0);
    hitWith(world, 'page');
    run(world, BAR / 4, { play: true });
    expect(world.shots).toHaveLength(0);
  });

  it('never move further in one step than they are wide', () => {
    const { tuning } = newWorld();
    expect(tuning.drums.speed / 120).toBeLessThan(2 * 5);
    expect(tuning.reviewer.starSpeed / 120).toBeLessThan(2 * tuning.stage.hitRadius);
  });
});
