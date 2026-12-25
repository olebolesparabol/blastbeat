import type { World } from '../World';

/** The scream: the panic button. It wipes every enemy shot off the screen and hurts everyone on it. */
export class Vocals {
  /** From 0 to 1. */
  charge = 1;

  update(world: World, dt: number, wanted: boolean): void {
    if (!world.band.canPlay('vocals')) return;
    this.charge = Math.min(1, this.charge + dt / world.tuning.vocals.chargeSeconds);
    if (!wanted || this.charge < 1) return;
    this.charge = 0;
    world.hazards = [];
    for (const enemy of [...world.enemies]) world.damageEnemy(enemy, world.tuning.vocals.damage);
    world.emit({ type: 'scream' });
  }
}
