import Phaser from 'phaser';
import { isBoss, moodOf } from '../../core/enemies/boss';
import { wallAround } from '../../core/enemies/dj';
import { isHyped } from '../../core/enemies/hypeMan';
import { laneY, LANE_HEIGHT } from '../../core/enemies/reviewer';
import { SEATS } from '../../core/stageShape';
import type { Bandleader, Bear, Dj, Enemy, GameEvent, Hazard, HypeMan, JazzPlayer, Kitten, Member, PopFan, Reviewer, Shot, Subwoofer } from '../../core/types';
import type { World } from '../../core/World';
import { sectionAt } from '../../levels/Level';
import { FIELD } from '../../tuning';
import { THEME } from '../theme';
import { SCREEN, toScreen } from './screen';
import { SpriteLayer } from './SpriteLayer';
import { Storm } from './Storm';

/** Someone who was just won over, on their way out. Only for show, so the rules don't know about them. */
interface Convert {
  x: number;
  y: number;
  /** The start of the picture's name. A number from 0 to 3 comes after it. */
  look: string;
  age: number;
}

interface Burst {
  x: number;
  y: number;
  age: number;
}

/** What someone looks like as a metal fan. */
const metalLook = ({ kind, id }: Enemy): string => {
  if (kind === 'pop') return `metal-${id % 3}`;
  return kind === 'kitten' || kind === 'jazz' ? `kitten-metal-${id % 3}` : `${kind}-metal`;
};

/** The wall is coloured like a spectrum, from the middle and out. */
const blockAt = (y: number): string => `block-${Math.min(2, Math.floor(Math.abs(y - FIELD.height / 2) / 95))}`;

/** From the back to the front, so the drummer stands behind the guitars. */
const DRAWING_ORDER: readonly Member[] = ['drums', 'keys', 'bass', 'rhythm', 'lead', 'vocals'];

/** Draws the world. It only looks, and never changes anything in it. */
export class WorldView {
  private readonly storm: Storm;
  private readonly back: SpriteLayer;
  private readonly beam: Phaser.GameObjects.Graphics;
  private readonly front: SpriteLayer;
  private readonly glow: Phaser.GameObjects.Graphics;
  private seconds = 0;
  /** Since the start. The world stands still when it is over, and this doesn't. */
  private age = 0;
  private converts: Convert[] = [];
  private booms: Burst[] = [];
  /** Where the band was hit, and where the deck stopped something. */
  private hits: Burst[] = [];
  private sparks: Burst[] = [];
  private screamAge = Infinity;
  /** The boss after he has lost. He stays, because now he wants to join. */
  private beaten: { x: number; y: number; look: string } | null = null;
  private bossHitAge = Infinity;
  private swayedAge = Infinity;

  constructor(
    scene: Phaser.Scene,
    private readonly world: World,
  ) {
    this.storm = new Storm(scene, world.level.id, world.takeover);
    this.back = new SpriteLayer(scene);
    this.beam = scene.add.graphics();
    this.front = new SpriteLayer(scene);
    this.glow = scene.add.graphics();
  }

  handle(event: GameEvent): void {
    switch (event.type) {
      case 'boom':
        this.booms.push({ x: event.x, y: event.y, age: 0 });
        break;
      case 'hit':
        this.hits.push({ x: event.x, y: event.y, age: 0 });
        break;
      case 'blocked':
        this.sparks.push({ x: event.x, y: event.y, age: 0 });
        break;
      case 'scream':
        this.screamAge = 0;
        break;
      case 'section':
        this.storm.gleam();
        break;
      case 'swayed':
        this.swayedAge = 0;
        this.storm.gleam();
        break;
      case 'enemyHit':
        if (this.world.enemies.some((enemy) => isBoss(enemy) && enemy.kind === event.kind)) this.bossHitAge = 0;
        break;
      case 'converted':
        if (isBoss(event.enemy)) this.beaten = { x: event.enemy.x, y: event.enemy.y, look: metalLook(event.enemy) };
        else this.converts.push({ x: event.enemy.x, y: event.enemy.y, look: metalLook(event.enemy), age: 0 });
        break;
    }
  }

  draw(seconds: number): void {
    this.seconds = seconds;
    this.age += seconds;
    this.bossHitAge += seconds;
    this.swayedAge += seconds;
    this.screamAge += seconds;
    const { section } = sectionAt(this.world.level, Math.max(0, Math.floor(this.world.beat.position / 16)));
    const beat = this.world.beat.position / 4;
    this.storm.draw(seconds, { wildness: section.wildness, takeover: this.world.takeover, pulse: 1 - (beat - Math.floor(beat)) });

    this.glow.clear();
    this.beam.clear();
    this.back.begin();
    this.front.begin();
    this.drawConverts();
    if (this.beaten) this.back.draw(`${this.beaten.look}-${Math.floor(this.age * 9) % 4}`, this.beaten.x, this.beaten.y);
    // Those further down are closer, so they are drawn on top.
    [...this.world.enemies].sort((a, b) => a.y - b.y).forEach((enemy) => this.drawEnemy(enemy));
    this.world.shots.forEach((shot) => this.drawShot(shot));
    this.drawBooms();
    this.drawBeam();
    this.drawStage();
    this.drawPickups();
    this.world.hazards.forEach((hazard) => this.drawHazard(hazard));
    this.drawBursts();
    this.drawScream();
    this.back.end();
    this.front.end();
  }

  /** The sixteenth note we are at. All animations count these, so everything moves with the music. */
  private get step(): number {
    return Math.floor(this.world.beat.position) + 1600; // Never negative, not even in the count-in.
  }

  private ageAll(list: Burst[], seconds: number): Burst[] {
    list.forEach((burst) => (burst.age += this.seconds));
    return list.filter(({ age }) => age < seconds);
  }

  // The band.

  private drawStage(): void {
    const { stage, band, playing } = this.world;
    // Blinking means that nobody can be hit right now.
    const blink = stage.safeSeconds > 0 && Math.floor(stage.safeSeconds * 10) % 2 === 0;
    const alpha = blink ? 0.6 : 1;
    // Half the tempo when they only keep the groove going.
    const frame = (playing ? this.step : Math.floor(this.step / 2)) % 8;
    this.front.draw(`stage-${Math.floor(this.step / 2) % 8}`, stage.x, stage.y, { alpha });
    for (const member of DRAWING_ORDER) {
      if (!band.has(member)) continue;
      // Whoever got a bad review stands there with crossed arms.
      const pose = band.muted[member] ? 'brood' : 'play';
      const riser = member === 'drums' ? -12 : 0;
      this.front.draw(`${member}-${pose}-${frame}`, stage.x + SEATS[member], stage.y + riser, { alpha: band.muted[member] ? alpha * 0.6 : alpha });
    }
  }

  private drawPickups(): void {
    for (const pickup of this.world.pickups.list) {
      const { member, x, y, fallen, secondsLeft } = pickup;
      if (!fallen) {
        // Drifts in like a band photo.
        this.ring(x, y, 27 + (this.step % 4 === 0 ? 2 : 0), THEME.light, 0.8);
        this.front.draw(`${member}-brood-${Math.floor(this.step / 2) % 8}`, x, y);
        continue;
      }
      const { catchSeconds } = this.world.tuning.band;
      const age = catchSeconds - secondsLeft;
      const hurry = secondsLeft < 1.2 && Math.floor(secondsLeft * 10) % 2 === 0;
      this.drawWind(pickup.middleX, pickup.middleY, age);
      this.front.draw(`${member}-swirl-${Math.floor(age * 16) % 16}`, x, y, { alpha: hurry ? 0.45 : 1 });
      const width = Math.round((30 * secondsLeft) / catchSeconds);
      this.glow.fillStyle(THEME.dark).fillRect(toScreen(x) - 16, toScreen(y) + 26, 32, 4);
      this.glow.fillStyle(THEME.white).fillRect(toScreen(x) - 15, toScreen(y) + 27, width, 2);
    }
  }

  /** Snow that shows how the storm has got hold of someone. */
  private drawWind(x: number, y: number, age: number): void {
    for (let i = 0; i < 28; i++) {
      const angle = age * 5 - i * 0.16;
      const reach = (this.world.tuning.band.swirlSize * Math.min(1, age * 2)) / 2 + (i % 3) * 7;
      this.glow.fillStyle(i < 10 ? THEME.white : i < 19 ? THEME.light : THEME.grey);
      this.glow.fillRect(toScreen(x) + Math.round(Math.cos(angle) * reach), toScreen(y) + Math.round(Math.sin(angle) * reach * 0.7), 1, 1);
    }
  }

  private drawShot({ kind, x, y, vx, vy, id }: Shot): void {
    if (kind === 'grenade') this.back.draw(`bomb-${(this.step + id) % 8}`, x, y);
    else if (kind === 'homing') this.back.draw('homing', x, y);
    else this.back.draw(kind, x, y, { angle: kind === 'chop' ? Math.atan2(vy, vx) : 0 });
  }

  /** The solo starts at the lead guitar and is drawn behind the band, so nobody disappears in it. */
  private drawBeam(): void {
    const { lead, stage, tuning } = this.world;
    if (lead.beamSteps === 0) return;
    const x = toScreen(stage.x + SEATS.lead + 30);
    const y = toScreen(stage.y);
    const half = toScreen(tuning.lead.beamHalfHeight) + (this.step % 2);
    const length = SCREEN.width - x;
    this.beam.fillStyle(THEME.laserDark, 0.8).fillRect(x, y - half - 2, length, half * 2 + 4);
    this.beam.fillStyle(THEME.laser).fillRect(x, y - half, length, half * 2);
    this.beam.fillStyle(0xffd9c8).fillRect(x, y - 1, length, 2);
  }

  // The others.

  private drawEnemy(enemy: Enemy): void {
    switch (enemy.kind) {
      case 'pop':
        return this.drawFan(enemy);
      case 'sub':
        return this.drawSubwoofer(enemy);
      case 'hype':
        return this.drawHypeMan(enemy);
      case 'dj':
        return this.drawDj(enemy);
      case 'kitten':
        return this.drawKitten(enemy);
      case 'bear':
        return this.drawBear(enemy);
      case 'crooner':
        return this.back.draw(`crooner-${enemy.singing ? 1 : 0}-${Math.floor(this.step / 4) % 4}`, enemy.x, enemy.y);
      case 'bandleader':
        return this.drawBandleader(enemy);
      case 'jazz':
        return this.drawJazz(enemy);
      case 'reviewer':
        return this.drawReviewer(enemy);
    }
  }

  /** Swells as the build-up goes on, and pumps faster and faster until the drop. */
  private drawSubwoofer({ x, y, homeX, charge, health }: Subwoofer): void {
    const every = charge < 0.5 ? 4 : charge < 0.8 ? 2 : 1;
    const pumping = this.step % (every * 2) < every;
    const size = charge === 0 ? 0 : pumping ? Math.ceil(charge * 3) : Math.max(0, Math.ceil(charge * 3) - 1);
    const walk = x > homeX ? this.step % 4 : 0;
    this.back.draw(`sub-${size}-${walk}`, x + (charge > 0.8 && pumping ? 2 : 0), y);
    if (charge > 0.6 && pumping) this.ring(x - 18, y + 8, 16 + charge * 12, 0x5ce1ff, 0.8);
    this.healthBar(x, y - 72, health, this.world.tuning.sub.health);
  }

  /** Only for those who take a while, and only once they have been hit. */
  private healthBar(x: number, y: number, health: number, full: number): void {
    if (health >= full) return;
    this.glow.fillStyle(THEME.background).fillRect(toScreen(x) - 16, toScreen(y), 32, 4);
    this.glow.fillStyle(THEME.light).fillRect(toScreen(x) - 15, toScreen(y) + 1, Math.ceil((30 * Math.max(0, health)) / full), 2);
  }

  private drawKitten({ id, x, y, aiming, middleY }: Kitten): void {
    const look = (id + Math.round(middleY)) % 3;
    // On the second and the fourth beat they snap, all of them together.
    const frame = Math.floor(this.step / 4) % 4;
    this.back.draw(`kitten-${look}-${frame}${aiming && this.step % 2 === 0 ? '-aim' : ''}`, x, y);
  }

  private drawBear({ x, y, charge, plucked, health }: Bear): void {
    const pull = plucked < 5 ? 4 : Math.min(3, Math.ceil(charge * 3));
    this.back.draw(`bear-${pull}-${Math.floor(this.step / (pull === 4 ? 1 : 4)) % 4}`, x + (charge > 0.8 && this.step % 2 === 0 ? 2 : 0), y);
    if (charge > 0.6 && this.step % 4 < 2) this.ring(x - 28, y + 12, 12 + charge * 10, 0xb78cff, 0.8);
    this.healthBar(x, y - 92, health, this.world.tuning.bear.health);
  }

  private drawBandleader(boss: Bandleader): void {
    const hit = Math.max(0, 1 - this.bossHitAge / 0.12);
    const shake = hit * 2 + Math.max(0, 1 - this.swayedAge / 1.2) * 7;
    const x = boss.x + (this.step % 2 === 0 ? shake : -shake);
    const beat = Math.floor(this.step / 2) % 4;
    this.back.draw(`bandleader-${moodOf(boss) - 1}-${beat}${boss.mirror ? '-mirror' : boss.spraying ? '-spray' : ''}`, x, boss.y, { flash: hit > 0.6 && this.step % 4 === 0 });
    if (boss.mirror) {
      // A gleam from the mirror: now is the time.
      const size = 3 + (this.step % 4) * 2;
      const [left, top] = [toScreen(x - 46), toScreen(boss.y - 58)];
      this.glow.fillStyle(THEME.white).fillRect(left - size, top, size * 2 + 1, 1).fillRect(left, top - size, 1, size * 2 + 1);
    }
    // A spotlight on the floor where the trumpets will come.
    const strong = this.step % 4 < 2;
    for (const column of boss.columns) {
      const width = 22;
      this.beam.fillStyle(0x5ce1ff, strong ? 0.26 : 0.14).fillRect(toScreen(column) - width / 2, 0, width, SCREEN.height);
      if (strong) this.front.draw(boss.fromBelow ? 'brass-up' : 'brass-down', column, boss.fromBelow ? FIELD.height - 26 : 26, { alpha: 0.7 });
    }
  }

  private drawHypeMan({ x, y }: HypeMan): void {
    this.back.draw(`hype-${Math.floor(this.step / 2) % 4}`, x, y);
  }

  private drawDj(boss: Dj): void {
    const mood = moodOf(boss);
    const hit = Math.max(0, 1 - this.bossHitAge / 0.12);
    const swayed = Math.max(0, 1 - this.swayedAge / 1.2);
    const shake = hit * 2 + swayed * 7;
    this.back.draw(`dj-${mood - 1}-${this.step % 4}`, boss.x + (this.step % 2 === 0 ? shake : -shake), boss.y, { flash: hit > 0.6 && this.step % 4 === 0 });
    if (boss.nextGap === null) return;
    // The build-up shows the wall before it comes, so you know where to go.
    const alpha = this.step % 4 < 2 ? 0.45 : 0.2;
    for (const y of wallAround(this.world, boss, boss.nextGap)) this.back.draw(blockAt(y), boss.x - 90, y, { alpha });
  }

  private drawFan({ id, x, y, move, aiming }: PopFan): void {
    const look = id % 3;
    this.back.draw(`fan-${look}-${move % 4}${aiming && this.step % 2 === 0 ? '-aim' : ''}`, x, y + 6);
    // Little sparks of borrowed enthusiasm.
    if (isHyped(this.world) && (this.step + id) % 3 === 0) {
      this.glow.fillStyle(0xffffff).fillRect(toScreen(x) - 9, toScreen(y) - 15, 1, 4).fillRect(toScreen(x) + 9, toScreen(y) - 13, 1, 4);
    }
  }

  private drawJazz({ id, x, y, seconds, aiming }: JazzPlayer): void {
    // Not on the step like everyone else, but on a clock of his own. That's jazz.
    const frame = Math.floor(seconds * 7 + id) % 8;
    this.back.draw(`jazz-${frame}${aiming && this.step % 2 === 0 ? '-aim' : ''}`, x, y + 6);
  }

  /** He shakes when he is hit, and the more stars he has given, the less he can hide that he likes it. */
  private drawReviewer(boss: Reviewer): void {
    const stars = moodOf(boss);
    const hit = Math.max(0, 1 - this.bossHitAge / 0.12);
    const swayed = Math.max(0, 1 - this.swayedAge / 1.8);
    const shake = hit * 3 + swayed * 6;
    const x = boss.x + (this.step % 2 === 0 ? shake : -shake);
    // The fist shoots up when he forgets himself, and sinks again when he remembers who he is.
    let horns = 0;
    if (swayed > 0) horns = swayed > 0.35 ? 3 : swayed > 0.15 ? 2 : 1;
    else if (stars === 4) horns = this.step % 16 < 12 ? 3 : 2;
    else if (stars === 3) horns = 1;
    this.back.draw(`reviewer-${stars - 1}-${horns}-${this.step % 4}`, x, boss.y, { flash: hit > 0.6 && this.step % 4 === 0 });

    // The lanes where the next stars will come.
    for (const lane of boss.lanes) {
      const top = toScreen(laneY(lane) - LANE_HEIGHT / 2) + 4;
      const strong = this.step % 4 < 2;
      this.beam.fillStyle(THEME.gold, strong ? 0.2 : 0.1).fillRect(0, top, SCREEN.width, toScreen(LANE_HEIGHT) - 8);
      if (strong) this.front.draw('star-small', FIELD.width - 24, laneY(lane));
    }
  }

  private drawHazard({ kind, x, y, vx, vy, id }: Hazard): void {
    if (kind === 'page') this.front.draw(`page-${(this.step + id) % 4}`, x, y);
    else if (kind === 'bounce' || kind === 'kiss') this.front.draw(`${kind}-${Math.floor((this.step + id) / 2) % 4}`, x, y);
    else if (kind === 'brass') this.front.draw(vy < 0 ? 'brass-up' : 'brass-down', x, y);
    else if (kind === 'glowStick') this.front.draw(`glowStick-${(this.step + id) % 8}`, x, y);
    else if (kind === 'block') this.front.draw(blockAt(y), x, y);
    else if (kind === 'wave') this.front.draw(kind, x, y, { angle: Math.atan2(vy, vx) + Math.PI });
    else this.front.draw(kind, x, y);
  }

  /** New metal fans fall away, headbanging. */
  private drawConverts(): void {
    for (const convert of this.converts) {
      convert.age += this.seconds;
      convert.x -= this.seconds * 60;
      convert.y += this.seconds * (30 + convert.age * 230);
      const bang = this.step % 4 < 2 ? 4 : 0;
      this.back.draw(`${convert.look}-${this.step % 4}`, convert.x, convert.y + bang, { alpha: Math.min(1, (1.8 - convert.age) * 2) });
    }
    this.converts = this.converts.filter(({ age }) => age < 1.8);
  }

  // Effects.

  private drawBooms(): void {
    this.booms = this.ageAll(this.booms, 0.4);
    const scale = this.world.tuning.bass.radius / 75;
    for (const { x, y, age } of this.booms) this.back.draw(`boom-${Math.floor(age * 20)}`, x, y, { scale });
  }

  /** You have to feel this one: a white burst right where it hit, and a flash along the edges. */
  private drawBursts(): void {
    this.hits = this.ageAll(this.hits, 0.45);
    for (const { x, y, age } of this.hits) {
      const share = age / 0.45;
      if (age < 0.08) this.glow.fillStyle(THEME.white, 0.35).fillRect(0, 0, SCREEN.width, SCREEN.height);
      const edge = Math.ceil(12 * (1 - share));
      this.glow.lineStyle(edge, THEME.laser, 0.9 * (1 - share)).strokeRect(0, 0, SCREEN.width, SCREEN.height);
      this.spikes(x, y, 14 + share * 34, 12, THEME.white, 1 - share);
      this.ring(x, y, 12 + share * 60, THEME.white, 1 - share);
    }
    this.sparks = this.ageAll(this.sparks, 0.2);
    for (const { x, y, age } of this.sparks) this.spikes(x, y, 3 + age * 45, 6, THEME.light, 1);
  }

  private drawScream(): void {
    if (this.screamAge > 0.9) return;
    const { x, y } = this.world.stage;
    for (const delay of [0, 0.08, 0.16, 0.24]) {
      const age = this.screamAge - delay;
      if (age > 0) this.ring(x + SEATS.vocals, y - 30, age * 620, THEME.white, Math.max(0, 0.9 - age * 1.3), 3);
    }
  }

  private ring(x: number, y: number, radius: number, color: number, alpha: number, thickness = 1): void {
    this.glow.lineStyle(thickness, color, alpha).strokeCircle(toScreen(x), toScreen(y), radius);
  }

  private spikes(x: number, y: number, reach: number, count: number, color: number, alpha: number): void {
    this.glow.lineStyle(2, color, alpha);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + 0.2;
      const long = i % 2 === 0 ? 1 : 0.7;
      const at = (share: number) => [toScreen(x) + Math.cos(angle) * reach * share * long, toScreen(y) + Math.sin(angle) * reach * share * long] as const;
      this.glow.lineBetween(...at(0.55), ...at(1));
    }
  }
}
