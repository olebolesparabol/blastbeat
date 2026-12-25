import type { Boss, Enemy } from '../types';

export const isBoss = (enemy: Enemy): enemy is Boss => enemy.kind === 'dj' || enemy.kind === 'bandleader' || enemy.kind === 'reviewer';

/** From 1 to 4, by how much health is left. A boss changes for each one, and gets harder the closer you are. */
export const moodOf = ({ health, maxHealth }: Boss): number => Math.min(4, 1 + Math.floor((1 - health / maxHealth) * 4));
