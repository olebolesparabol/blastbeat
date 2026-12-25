import type { Member } from './types';

export const FULL_BAND: readonly Member[] = ['drums', 'rhythm', 'bass', 'lead', 'vocals'];

/** Who is on the stage. This is the health bar, the arsenal and the mix, all in one. */
export class Band {
  /** In the order they joined. The last one in is the first to fall off, so the drummer goes last. */
  readonly members: Member[];
  /** Seconds left for members that a bad review has silenced. */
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
  loseLast(): Member | null {
    if (this.members.length === 1) return null;
    const member = this.members.pop()!;
    delete this.muted[member];
    return member;
  }

  update(dt: number): void {
    for (const member of Object.keys(this.muted) as Member[]) {
      const left = this.muted[member]! - dt;
      if (left > 0) this.muted[member] = left;
      else delete this.muted[member];
    }
  }
}
