import type { Section } from '../song/structure';
import { FIELD } from '../tuning';
import { FULL_BAND } from './Band';
import { between } from './random';
import type { Member, Pickup } from './types';
import type { World } from './World';

/** How quickly a thrown member loses speed. Speed divided by this is how far they fly. */
const SLOWDOWN = 2.2;

/** Band members in the air: new ones looking for a band, and those who just fell off. */
export class Pickups {
  list: Pickup[] = [];
  private readonly unlocked: Set<Member>;

  constructor(unlocked: readonly Member[]) {
    this.unlocked = new Set(unlocked);
  }

  onBar(world: World, section: Section, barInSection: number): void {
    section.unlocks?.forEach((member) => this.unlocked.add(member));
    if (barInSection % world.tuning.band.barsBetweenOffers === 0) this.offerNow(world);
    // The bonus: only a full band is good enough for the keyboard player.
    const wantsKeys = this.unlocked.has('keys') && world.band.isFull() && !world.band.has('keys');
    if (barInSection === 0 && wantsKeys && this.list.length === 0) this.offer(world, 'keys');
  }

  /** Sends in the first missing member, one at a time. So a bad moment never ruins the whole song. */
  offerNow(world: World): void {
    if (this.list.length > 0) return;
    const missing = FULL_BAND.find((member) => this.unlocked.has(member) && !world.band.has(member));
    if (missing) this.offer(world, missing);
  }

  private offer(world: World, member: Member): void {
    const y = between(world.random, 120, FIELD.height - 120);
    this.list.push({ id: world.nextId(), member, x: FIELD.width + 30, y, radius: 16, vx: -130, vy: 0, fallen: false, secondsLeft: Infinity });
  }

  /** Thrown far ahead, towards the enemies. Getting them back is a risk you choose to take, or not. */
  throwOff(world: World, member: Member): void {
    const { x, y } = world.stage;
    const { catchSeconds: secondsLeft, throwDistance } = world.tuning.band;
    const up = y > FIELD.height / 2 ? -1 : 1;
    const degrees = between(world.random, 15, 50);
    const speed = throwDistance * SLOWDOWN;
    const vx = Math.cos((degrees * Math.PI) / 180) * speed;
    const vy = up * Math.sin((degrees * Math.PI) / 180) * speed;
    this.list.push({ id: world.nextId(), member, x, y, radius: 16, vx, vy, fallen: true, secondsLeft });
  }

  update(world: World, dt: number): void {
    const { stage, band, tuning } = world;
    for (const pickup of [...this.list]) {
      pickup.x += pickup.vx * dt;
      pickup.y += pickup.vy * dt;
      pickup.secondsLeft -= dt;
      if (pickup.fallen) {
        // Slows down, so the first throw is wild and the rest is easy to follow.
        pickup.vx += (-35 - pickup.vx) * Math.min(1, dt * SLOWDOWN);
        pickup.vy -= pickup.vy * Math.min(1, dt * SLOWDOWN);
        pickup.x = Math.min(Math.max(pickup.x, 40), FIELD.width - 40);
        pickup.y = Math.min(Math.max(pickup.y, 40), FIELD.height - 40);
      }
      const justThrown = pickup.fallen && tuning.band.catchSeconds - pickup.secondsLeft < 0.5;
      const near = Math.hypot(pickup.x - stage.x, pickup.y - stage.y) < tuning.stage.catchRadius;
      if (near && !justThrown) {
        this.remove(pickup);
        band.join(pickup.member);
        world.emit({ type: 'joined', member: pickup.member });
      } else if (pickup.secondsLeft <= 0 || pickup.x < -30) {
        this.remove(pickup);
        if (pickup.fallen) world.emit({ type: 'leftBand', member: pickup.member });
      }
    }
  }

  private remove(pickup: Pickup): void {
    this.list = this.list.filter((other) => other !== pickup);
  }
}
