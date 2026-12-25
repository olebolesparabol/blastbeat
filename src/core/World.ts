import { foundBefore, guestsBefore, sectionAt, type Level } from '../levels/Level';
import { FIELD, type Tuning } from '../tuning';
import { Band } from './Band';
import { barOf, Beat, stepInBar } from './Beat';
import { addBoss, addWave, moveEnemy, onEnemyStep } from './enemies';
import { isBoss, moodOf } from './enemies/boss';
import { Pickups } from './Pickups';
import type { Random } from './random';
import { bodyOf, SEATS, touchesBody, touchesDeck } from './stageShape';
import type { Charm, Enemy, GameEvent, Hazard, Member, PlayerInput, Shot, Thing } from './types';
import { GRAVITY, playBass } from './weapons/bass';
import { playDrums } from './weapons/drums';
import { playKeys } from './weapons/keys';
import { LeadGuitar } from './weapons/lead';
import { playRhythm } from './weapons/rhythm';
import { Vocals } from './weapons/vocals';

export type Phase = 'playing' | 'won' | 'gameOver';

export interface Start {
  /** 0 is the beginning. */
  bar: number;
  members: readonly Member[];
}

const TOO_BIG: readonly Hazard['kind'][] = ['star', 'wave', 'bounce'];
/** The small shots from the crowd. */
const CROWD_SHOTS: readonly Hazard['kind'][] = ['plink', 'snap', 'blueNote'];
const FLOOR = FIELD.height - 24;

const isCharm = (hazard: Hazard): hazard is Hazard & Charm => hazard.kind === 'page' || hazard.kind === 'kiss';

/** How far the blizzard is pushed back when the boss arrives. */
const PUSHED_BACK = 0.45;

/** `Omit` that keeps the parts of a union apart. */
type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never;

const touches = (a: Thing, b: Thing): boolean => Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius;

/**
 * The state of the game, and the order things happen in. The rules of each weapon and enemy
 * live in their own files, and use the methods at the bottom to change the world.
 */
export class World {
  phase: Phase = 'playing';
  /** The score. Each one is worth more the bigger the band is. */
  fans = 0;
  encores: number;
  readonly stage = { x: 200, y: FIELD.height / 2, safeSeconds: 0 };
  readonly band: Band;
  readonly beat: Beat;
  readonly lead = new LeadGuitar();
  readonly vocals = new Vocals();
  readonly pickups: Pickups;
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  hazards: Hazard[] = [];
  /** How many the band has won over, out of all that come before the boss. The critic counts too. */
  convinced: number;
  readonly expected: number;
  /** True if the band is playing right now. The music uses it. */
  playing = false;
  /** True in the guitar solos of the song. */
  soloing = false;

  private readonly met = new Set<Enemy['kind']>();
  private events: GameEvent[] = [];
  private lastId = 0;

  constructor(
    readonly tuning: Tuning,
    readonly random: Random,
    readonly level: Level,
    start: Start = { bar: 0, members: level.band },
  ) {
    this.encores = tuning.band.encores;
    this.band = new Band(start.members);
    this.beat = new Beat(start.bar, level.song.swing);
    this.expected = guestsBefore(level, Infinity);
    this.convinced = guestsBefore(level, start.bar); // Those we jumped over count as won.
    this.pickups = new Pickups(foundBefore(level, start.bar));
  }

  /** Move the world forward by `dt` seconds, and report what happened. */
  step(dt: number, input: PlayerInput): GameEvent[] {
    this.events = [];
    if (this.phase !== 'playing') return this.events;
    this.playing = input.play;
    this.stage.safeSeconds = Math.max(0, this.stage.safeSeconds - dt);
    this.moveStage(dt, input);
    this.band.update(dt);
    for (const step of this.beat.advance(dt, this.numbers.beatsPerMinute)) this.onStep(step, input.play);
    this.lead.update(this, dt);
    this.vocals.update(this, dt, input.scream);
    this.pickups.update(this, dt);
    this.moveShots(dt);
    this.moveEnemies(dt);
    this.moveHazards(dt);
    return this.events;
  }

  /** Everything that follows the beat. */
  private onStep(step: number, playing: boolean): void {
    if (step >= 0 && stepInBar(step) === 0) this.onBar(barOf(step));
    if (playing) {
      playDrums(this, step);
      playRhythm(this, step);
      playBass(this, step);
      playKeys(this, step);
    }
    this.lead.onStep(this, step, playing);
    for (const enemy of [...this.enemies]) onEnemyStep(this, enemy, step);
    for (const shot of [...this.shots]) {
      if (shot.kind !== 'grenade') continue;
      shot.steps -= 1;
      if (shot.steps < 0) this.explode(shot);
    }
  }

  private onBar(bar: number): void {
    const { section, barInSection, round } = sectionAt(this.level, bar);
    this.soloing = section.solo ?? false;
    if (barInSection === 0 && round === 0) {
      this.emit({ type: 'section', name: section.name, tip: section.tip ?? '' });
      if (section.boss) addBoss[section.boss](this);
    }
    for (const wave of section.waves) {
      if (wave.bar === barInSection) addWave(this, wave);
    }
    this.pickups.onBar(this, section, barInSection);
  }

  /** Mouse and keyboard have the same top speed, so neither is a cheat. */
  private moveStage(dt: number, { moveX, moveY, target }: PlayerInput): void {
    const { stage } = this;
    const reach = this.tuning.stage.speed * dt;
    const wantX = target ? target.x - stage.x : moveX * reach;
    const wantY = target ? target.y - stage.y : moveY * reach;
    const distance = Math.hypot(wantX, wantY);
    const scale = distance > reach ? reach / distance : 1;
    stage.x = Math.min(Math.max(stage.x + wantX * scale, 140), FIELD.width * 0.68);
    stage.y = Math.min(Math.max(stage.y + wantY * scale, 80), FIELD.height - 50);
  }

  private moveShots(dt: number): void {
    for (const shot of [...this.shots]) {
      if (shot.kind === 'grenade') shot.vy += GRAVITY * dt;
      if (shot.kind === 'homing') this.steer(shot, dt);
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      const charm = this.hazards.find((hazard) => isCharm(hazard) && touches(shot, hazard));
      const enemy = this.enemies.find((candidate) => touches(shot, candidate));
      if (!charm && !enemy) continue;
      if (shot.kind === 'grenade') {
        this.explode(shot);
        continue;
      }
      this.shots = this.shots.filter((other) => other !== shot);
      if (charm) this.damageHazard(charm, shot.damage);
      else this.damageEnemy(enemy!, shot.damage);
    }
    this.shots = this.shots.filter(({ x, y }) => x < FIELD.width + 20 && x > -20 && y > -120 && y < FIELD.height + 60);
  }

  /** Turns a homing note towards the nearest enemy, a bit at a time. */
  private steer(shot: Shot, dt: number): void {
    const distance = (enemy: Enemy) => Math.hypot(enemy.x - shot.x, enemy.y - shot.y);
    const onScreen = this.enemies.filter(({ x }) => x < FIELD.width);
    const goal = onScreen.reduce<Enemy | null>((best, enemy) => (!best || distance(enemy) < distance(best) ? enemy : best), null);
    const { speed } = this.tuning.keys;
    const angle = goal ? Math.atan2(goal.y - shot.y, goal.x - shot.x) : 0;
    const turn = Math.min(1, dt * 7);
    shot.vx += (Math.cos(angle) * speed - shot.vx) * turn;
    shot.vy += (Math.sin(angle) * speed - shot.vy) * turn;
  }

  private explode(grenade: Shot): void {
    this.shots = this.shots.filter((other) => other !== grenade);
    const blast = { ...grenade, radius: this.tuning.bass.radius };
    this.emit({ type: 'boom', x: grenade.x, y: grenade.y });
    this.enemies.filter((enemy) => touches(blast, enemy)).forEach((enemy) => this.damageEnemy(enemy, grenade.damage));
    this.hazards.filter((hazard) => touches(blast, hazard)).forEach((hazard) => this.damageHazard(hazard, grenade.damage));
  }

  private moveEnemies(dt: number): void {
    for (const enemy of this.enemies) moveEnemy(this, enemy, dt);
    this.enemies = this.enemies.filter(({ x }) => x > -60);
    for (const enemy of this.enemies) {
      const member = this.touchedMember(enemy);
      if (member) this.hitMember(member);
    }
  }

  private moveHazards(dt: number): void {
    for (const hazard of this.hazards) {
      if (hazard.kind === 'bounce') {
        hazard.vy = hazard.y >= FLOOR && hazard.vy > 0 ? -hazard.hop : hazard.vy + hazard.gravity * dt;
      }
      if (isCharm(hazard)) {
        const turn = Math.min(1, dt * 1.5);
        const angle = Math.atan2(this.stage.y - hazard.y, this.stage.x - hazard.x);
        hazard.vx += (Math.cos(angle) * hazard.speed - hazard.vx) * turn;
        hazard.vy += (Math.sin(angle) * hazard.speed - hazard.vy) * turn;
      }
      hazard.x += hazard.vx * dt;
      hazard.y += hazard.vy * dt;
    }
    this.hazards = this.hazards.filter(({ x, y }) => x > -50 && x < FIELD.width + 60 && y > -50 && y < FIELD.height + 50);

    if (this.stage.safeSeconds > 0) return;
    for (const hazard of this.hazards) {
      if (hazard.kind === 'hollowStar') continue;
      const member = this.touchedMember(hazard);
      // The deck is a shield, but some things are too big to stop.
      if (!member && (TOO_BIG.includes(hazard.kind) || !touchesDeck(hazard, this.stage))) continue;
      this.hazards = this.hazards.filter((other) => other !== hazard);
      if (!member) {
        this.emit({ type: 'blocked', x: hazard.x, y: hazard.y });
        continue;
      }
      if (isCharm(hazard)) this.mute(member, hazard.kind);
      else this.hitMember(member);
      return;
    }
  }

  /** Who something touches: the closest one if there are several. */
  private touchedMember(thing: Thing): Member | null {
    const touched = this.band.members.filter((member) => touchesBody(thing, bodyOf(this.stage, member, this.tuning.stage.hitSize)));
    return touched.sort((a, b) => Math.abs(SEATS[a] + this.stage.x - thing.x) - Math.abs(SEATS[b] + this.stage.x - thing.x))[0] ?? null;
  }

  private mute(member: Member, by: Charm['kind']): void {
    this.band.muted[member] = this.tuning.band.muteSeconds;
    this.emit({ type: 'muted', member, by });
  }

  /**
   * Whoever was hit falls off. The drummer is held by his drums, so if he is hit, the last to join falls instead.
   * If he is alone, it costs an encore.
   */
  private hitMember(target: Member): void {
    if (this.stage.safeSeconds > 0 || this.phase !== 'playing') return;
    this.stage.safeSeconds = this.tuning.stage.safeSeconds;
    this.emit({ type: 'hit', x: this.stage.x + SEATS[target], y: this.stage.y - 10 });
    const member = this.band.lose(target);
    if (member) {
      this.pickups.throwOff(this, member);
      this.emit({ type: 'fellOff', member });
      return;
    }
    if (this.encores === 0) {
      this.phase = 'gameOver';
      this.emit({ type: 'gameOver' });
      return;
    }
    this.encores -= 1;
    this.hazards = [];
    this.stage.safeSeconds = this.tuning.stage.safeSeconds * 2;
    this.pickups.offerNow(this);
    this.emit({ type: 'encore' });
  }

  /**
   * How much of this place belongs to the band, from 0 to 1. It grows with everyone who is won over. The boss pushes it
   * back, and then it is a fight about the rest. The sky and the music follow it.
   */
  get takeover(): number {
    if (this.phase === 'won') return 1;
    const boss = this.enemies.find(isBoss);
    if (boss) return PUSHED_BACK + (1 - PUSHED_BACK) * (1 - boss.health / boss.maxHealth) * 0.95;
    return this.expected === 0 ? 0 : Math.min(1, this.convinced / this.expected) * 0.85;
  }

  // What the weapons and enemies use.

  /** The level's own numbers: tempo, power, and what it takes to get stars. */
  get numbers(): Tuning[Level['id']] {
    return this.tuning[this.level.id];
  }

  emit(event: GameEvent): void {
    this.events.push(event);
  }

  nextId(): number {
    this.lastId += 1;
    return this.lastId;
  }

  shoot(shot: WithoutId<Shot>): void {
    this.shots.push({ ...shot, damage: shot.damage * this.numbers.power, id: this.nextId() } as Shot);
  }

  addEnemy(enemy: WithoutId<Enemy>): void {
    this.enemies.push({ ...enemy, id: this.nextId() } as Enemy);
    if (this.met.has(enemy.kind)) return;
    this.met.add(enemy.kind);
    this.emit({ type: 'introduced', kind: enemy.kind });
  }

  addHazard(hazard: WithoutId<Hazard>): void {
    const isCrowd = ({ kind }: { kind: Hazard['kind'] }) => CROWD_SHOTS.includes(kind);
    // However many enemies there are, the screen never fills up with more than the eye can follow.
    if (isCrowd(hazard) && this.hazards.filter(isCrowd).length >= this.tuning.crowd.maxShots) return;
    this.hazards.push({ ...hazard, id: this.nextId() } as Hazard);
    this.emit({ type: 'enemyShot', kind: hazard.kind });
  }

  /** The only place where an enemy loses health. Nobody dies here: they become metal fans. */
  damageEnemy(enemy: Enemy, damage: number): void {
    if (enemy.health <= 0 || enemy.x > FIELD.width + 10) return;
    const moodBefore = isBoss(enemy) ? moodOf(enemy) : 0;
    enemy.health -= enemy.kind === 'bandleader' && enemy.mirror ? damage * 2 : damage;
    this.emit({ type: 'enemyHit', kind: enemy.kind });
    if (enemy.health > 0) {
      if (isBoss(enemy) && moodOf(enemy) > moodBefore) this.emit({ type: 'swayed', kind: enemy.kind, mood: moodOf(enemy) });
      return;
    }
    this.convert(enemy);
    if (!isBoss(enemy)) return;
    // Without their hero, the rest see the light as well.
    for (const other of [...this.enemies]) this.convert(other);
    this.phase = 'won';
    this.hazards = [];
    this.emit({ type: 'won' });
  }

  private convert(enemy: Enemy): void {
    this.enemies = this.enemies.filter((other) => other !== enemy);
    if (!enemy.returning) {
      this.fans += this.tuning[enemy.kind].fans * this.band.members.length;
      this.convinced += 1;
    }
    this.emit({ type: 'converted', enemy: { ...enemy } });
    if (enemy.kind === 'crooner' && this.band.unmute()) this.emit({ type: 'sober' });
  }

  /** Only reviews and kisses can be shot down. */
  damageHazard(hazard: Hazard, damage: number): void {
    if (!isCharm(hazard)) return;
    hazard.health -= damage;
    if (hazard.health <= 0) this.hazards = this.hazards.filter((other) => other !== hazard);
  }
}
