import type { Member } from './types';

/** In the order they turn up. */
export const FULL_BAND: readonly Member[] = ['drums', 'bass', 'rhythm', 'lead', 'vocals'];

/** Who is on the stage. This is the health bar, the arsenal and the mix, all in one. */
export class Band {
  /** In the order they joined. The drummer is always first, and never falls off. */
  readonly members: Member[];
  /** Seconds left for members that a review or a kiss has silenced. */
  readonly muted: Partial<Record<Member, number>> = {};

  constructor(members: readonly Member[] = ['drums']) {
    this.members = [...members];
  }

  has(member: Member): boolean {
    return this.members.includes(member);
  }

  /** On the stage, and not silenced. */
  canPlay(member: Member): boolean {
    return this.has(member) && !this.muted[member];
  }

  isFull(): boolean {
    return FULL_BAND.every((member) => this.has(member));
  }

  join(member: Member): void {
    if (!this.has(member)) this.members.push(member);
  }

  /** Returns who fell off, or null if only the drummer is left. */
  lose(target: Member): Member | null {
    if (this.members.length === 1) return null;
    const member = target === 'drums' ? this.members.at(-1)! : target;
    this.members.splice(this.members.indexOf(member), 1);
    delete this.muted[member];
    return member;
  }

  /** Everyone plays again. Returns true if that made a difference. */
  unmute(): boolean {
    const silent = Object.keys(this.muted) as Member[];
    silent.forEach((member) => delete this.muted[member]);
    return silent.length > 0;
  }

  update(dt: number): void {
    for (const member of Object.keys(this.muted) as Member[]) {
      const left = this.muted[member]! - dt;
      if (left > 0) this.muted[member] = left;
      else delete this.muted[member];
    }
  }
}
