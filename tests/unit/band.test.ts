import { festival } from '../../src/levels/festival';
import { sectionAt } from '../../src/levels/Level';
import { describe, expect, it } from 'vitest';
import { hitWith, newWorld, run, STEP, input, types } from '../helpers';

describe('the band', () => {
  it('loses exactly the one who was hit', () => {
    for (const member of ['rhythm', 'bass', 'lead', 'vocals', 'keys'] as const) {
      const world = newWorld(['drums', 'rhythm', 'bass', 'lead', 'vocals', 'keys']);
      expect(hitWith(world, 'plink', member)).toContainEqual({ type: 'fellOff', member });
      expect(world.band.members).not.toContain(member);
      expect(world.band.members).toHaveLength(5);
    }
  });

  it('never loses the drummer: if he is hit, the last to join falls', () => {
    const world = newWorld(['drums', 'bass', 'lead']);
    expect(hitWith(world, 'plink', 'drums')).toContainEqual({ type: 'fellOff', member: 'lead' });
    expect(world.band.members).toEqual(['drums', 'bass']);
  });

  it('can not be hit where nobody stands', () => {
    const world = newWorld(['drums']);
    expect(types(hitWith(world, 'plink', 'vocals'))).toEqual([]);
  });

  it('is shielded by the deck', () => {
    const world = newWorld(['drums', 'bass', 'vocals']);
    expect(types(hitWith(world, 'plink', 'deck'))).toEqual(['blocked']);
    expect(world.hazards).toHaveLength(0);
  });

  it('is safe for a moment after a hit', () => {
    const world = newWorld(['drums', 'bass', 'lead']);
    hitWith(world, 'plink');
    hitWith(world, 'plink');
    expect(world.band.members).toHaveLength(2);
  });

  it('gets a member back if the player catches them', () => {
    const world = newWorld(['drums', 'bass']);
    hitWith(world, 'plink');
    const events = [];
    for (let i = 0; i < 3 / STEP; i++) {
      const [pickup] = world.pickups.list;
      events.push(...world.step(STEP, input({ target: pickup ?? null })));
    }
    expect(events).toContainEqual({ type: 'joined', member: 'bass' });
  });

  it('can not catch someone in the very moment they are knocked off', () => {
    const world = newWorld(['drums', 'bass']);
    hitWith(world, 'plink');
    expect(types(run(world, 0.2))).not.toContain('joined');
  });

  it('loses a member who is not caught in time', () => {
    const world = newWorld(['drums', 'bass']);
    hitWith(world, 'plink');
    world.stage.x = 140;
    expect(types(run(world, world.tuning.band.catchSeconds + 0.1, { moveX: -1, moveY: 1 }))).toContain('leftBand');
  });

  it('uses an encore when only the drummer is left, and then it is over', () => {
    const world = newWorld();
    world.encores = 1;
    expect(types(hitWith(world, 'plink'))).toContain('encore');
    world.stage.safeSeconds = 0;
    expect(types(hitWith(world, 'plink'))).toContain('gameOver');
    expect(world.phase).toBe('gameOver');
  });

  it('is silenced by a bad review, but loses nobody', () => {
    const world = newWorld(['drums', 'bass']);
    expect(hitWith(world, 'page', 'bass')).toContainEqual({ type: 'muted', member: 'bass', by: 'page' });
    expect(world.band.members).toHaveLength(2);
    expect(world.band.canPlay('bass')).toBe(false);
    world.band.update(world.tuning.band.muteSeconds + 0.1);
    expect(world.band.canPlay('bass')).toBe(true);
  });

  it('is not hurt by the stars that were not given', () => {
    const world = newWorld(['drums', 'bass']);
    expect(hitWith(world, 'hollowStar')).toEqual([]);
  });

  it('meets the bass player first, and then the rhythm guitarist', () => {
    const offered = (bar: number, members: Parameters<typeof newWorld>[0]) => {
      const world = newWorld(members);
      world.pickups.onBar(world, sectionAt(festival, bar).section, 0);
      return world.pickups.list.map(({ member }) => member);
    };
    expect(offered(0, ['drums'])).toEqual(['bass']);
    expect(offered(8, ['drums', 'bass'])).toEqual(['rhythm']);
  });

  it('only gets a keyboard player when it is complete', () => {
    const offered = (members: Parameters<typeof newWorld>[0]) => {
      const world = newWorld(members);
      world.pickups.onBar(world, { name: '', part: 'chorus', bars: 8, wildness: 1, unlocks: ['keys'], waves: [] }, 0);
      return world.pickups.list.map(({ member }) => member);
    };
    expect(offered(['drums', 'rhythm', 'bass', 'lead', 'vocals'])).toEqual(['keys']);
    expect(offered(['drums', 'bass', 'lead'])).not.toContain('keys');
  });
});
