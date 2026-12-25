import type { World } from '../World';

/**
 * The solo: charges by itself, and goes off on the next beat you play. Stop playing to save it for a better line.
 * While it lasts, the beam follows the stage and cuts through everything.
 */
export class LeadGuitar {
  /** From 0 to 1. */
  charge = 0;
  /** Steps left of the beam. */
  beamSteps = 0;

  update(world: World, dt: number): void {
    if (world.band.canPlay('lead')) this.charge = Math.min(1, this.charge + (dt * (world.soloing ? 2 : 1)) / world.tuning.lead.chargeSeconds);
    else this.stop();
  }

  onStep(world: World, step: number, playing: boolean): void {
    const { beamSteps, beamHalfHeight } = world.tuning.lead;
    const damage = world.tuning.lead.damage * world.numbers.power;
    if (this.beamSteps > 0) this.beamSteps -= 1;
    if (playing && this.charge === 1 && step % 4 === 0 && world.band.canPlay('lead')) {
      this.charge = 0;
      this.beamSteps = beamSteps;
      world.emit({ type: 'solo' });
    }
    if (this.beamSteps === 0) return;
    const { x, y } = world.stage;
    const inBeam = (thing: { x: number; y: number; radius: number }) =>
      thing.x > x && Math.abs(thing.y - y) < thing.radius + beamHalfHeight;
    world.enemies.filter(inBeam).forEach((enemy) => world.damageEnemy(enemy, damage));
    world.hazards.filter(inBeam).forEach((hazard) => world.damageHazard(hazard, damage));
  }

  stop(): void {
    this.charge = 0;
    this.beamSteps = 0;
  }
}
