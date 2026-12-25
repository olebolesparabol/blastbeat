import Phaser from 'phaser';
import { laneY, LANE_HEIGHT, starsFor } from '../core/enemies/reviewer';
import type { Enemy, GameEvent, Member, Reviewer } from '../core/types';
import type { World } from '../core/World';
import { FIELD } from '../tuning';
import { MEMBER_LOOKS, THEME } from './theme';

/** Someone who was just won over, on their way out. Only for show, so the rules don't know about them. */
interface Convert {
  x: number;
  y: number;
  size: number;
  age: number;
}

/**
 * Draws the whole world as simple boxes, from scratch every frame. It is meant to be thrown away: when the game
 * is fun like this, real art replaces this one file.
 */
export class GreyBoxView {
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly letters: Phaser.GameObjects.Text[] = [];
  private lettersUsed = 0;
  private converts: Convert[] = [];
  private booms: { x: number; y: number; age: number }[] = [];
  private screamAge = Infinity;
  private hitAge = Infinity;
  /** Seconds since the reviewer was last hit, and since he last gave up a star. */
  private bossHitAge = Infinity;
  private swayedAge = Infinity;
  private scroll = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly world: World,
  ) {
    this.pen = scene.add.graphics();
  }

  handle(event: GameEvent): void {
    if (event.type === 'boom') this.booms.push({ x: event.x, y: event.y, age: 0 });
    if (event.type === 'scream') this.screamAge = 0;
    if (event.type === 'enemyHit' && event.kind === 'reviewer') this.bossHitAge = 0;
    if (event.type === 'swayed') this.swayedAge = 0;
    if (event.type === 'fellOff' || event.type === 'encore' || event.type === 'muted') this.hitAge = 0;
    if (event.type === 'converted') {
      const { x, y, radius } = event.enemy;
      this.converts.push({ x, y, size: radius, age: 0 });
    }
  }

  draw(seconds: number): void {
    this.pen.clear();
    this.lettersUsed = 0;
    this.scroll += seconds * 120;
    this.bossHitAge += seconds;
    this.swayedAge += seconds;
    this.drawBackground();
    this.drawConverts(seconds);
    this.world.enemies.forEach((enemy) => this.drawEnemy(enemy));
    this.drawShots();
    this.drawStage();
    this.drawPickups();
    this.drawHazards();
    this.drawBlasts(seconds);
    this.letters.slice(this.lettersUsed).forEach((letter) => letter.setVisible(false));
  }

  /** 1 on the beat, fading to 0 before the next. Everything nods with it. */
  private get nod(): number {
    const beat = this.world.beat.position / 4;
    return 1 - (beat - Math.floor(beat));
  }

  private drawBackground(): void {
    const { pen, scroll } = this;
    // Each layer moves at its own speed, which is what makes a flat picture look deep.
    for (const { color, speed, gap, width, height } of [
      { color: THEME.far, speed: 0.25, gap: 190, width: 120, height: 190 },
      { color: THEME.near, speed: 0.8, gap: 260, width: 90, height: 95 },
    ]) {
      const first = Math.floor((scroll * speed) / gap);
      for (let i = first; i < first + FIELD.width / gap + 2; i++) {
        const tall = height * (0.55 + 0.45 * Math.abs(Math.sin(i * 12.9)));
        pen.fillStyle(color).fillRect(i * gap - scroll * speed, FIELD.height - tall, width, tall);
      }
    }
    // Rain, so you can feel the speed.
    pen.lineStyle(1, 0xffffff, 0.09);
    for (let i = 0; i < 40; i++) {
      const x = (((i * 137.5 - scroll * 5) % 1000) + 1000) % 1000;
      const y = (i * 89 + scroll * 2) % FIELD.height;
      pen.lineBetween(x, y, x - 26, y + 10);
    }
  }

  private drawStage(): void {
    const { pen, world, nod } = this;
    const { x, y, safeSeconds } = world.stage;
    const alpha = safeSeconds > 0 && Math.floor(safeSeconds * 12) % 2 === 0 ? 0.35 : 1;
    pen.fillStyle(THEME.enemyLight, alpha).fillRect(x - 86, y + 13, 150, 9);
    pen.lineStyle(2, THEME.enemy, alpha);
    for (let i = -81; i < 59; i += 20) {
      pen.lineBetween(x + i, y + 22, x + i + 10, y + 34);
      pen.lineBetween(x + i + 10, y + 34, x + i + 20, y + 22);
    }
    for (const member of world.band.members) {
      const seatX = x + MEMBER_LOOKS[member].seat;
      const silent = world.band.muted[member] !== undefined;
      this.drawMember(member, seatX, y - (world.playing && !silent ? nod * 5 : 0), alpha, silent);
    }
    // The only spot that can be hit, on top of everything and glowing with the beat.
    pen.fillStyle(0xffffff, 0.12 + nod * 0.2).fillCircle(x, y, world.stage.radius + 9);
    pen.fillStyle(0x000000).fillCircle(x, y, world.stage.radius + 2);
    pen.fillStyle(0xffffff).fillCircle(x, y, world.stage.radius - 1);
  }

  private drawMember(member: Member, x: number, y: number, alpha: number, silent = false): void {
    if (silent) this.pen.lineStyle(2, THEME.band, 0.5).strokeRect(x - 10, y - 14, 20, 26);
    else this.pen.fillStyle(THEME.band, alpha).fillRect(x - 11, y - 15, 22, 28);
    this.letter(MEMBER_LOOKS[member].letter, x, y - 2, 13, silent ? THEME.muted : THEME.ink);
  }

  private drawPickups(): void {
    for (const { member, x, y, fallen, secondsLeft } of this.world.pickups.list) {
      const hurry = fallen && secondsLeft < 1.2 && Math.floor(secondsLeft * 10) % 2 === 0;
      this.pen.lineStyle(3, THEME.band, hurry ? 0.2 : 0.9).strokeCircle(x, y, 26 + this.nod * 5);
      this.drawMember(member, x, y, hurry ? 0.3 : 1);
      if (fallen) this.pen.fillStyle(THEME.band).fillRect(x - 25, y + 38, (50 * secondsLeft) / this.world.tuning.band.catchSeconds, 4);
    }
  }

  private drawShots(): void {
    const { pen, world } = this;
    for (const { kind, x, y, vx, vy } of world.shots) {
      if (kind === 'bullet') pen.fillStyle(THEME.laser).fillRect(x - 11, y - 2, 22, 4);
      else if (kind === 'chop') pen.lineStyle(4, THEME.chop).lineBetween(x - vx * 0.011, y - vy * 0.011, x + vx * 0.011, y + vy * 0.011);
      else if (kind === 'grenade') pen.fillStyle(THEME.bomb).fillCircle(x, y, 8).fillStyle(THEME.spark).fillCircle(x + 3, y - 3, 3);
      else pen.fillStyle(THEME.bomb).fillCircle(x, y, 5).fillRect(x + 3, y - 14, 2, 14);
    }
    if (world.lead.beamSteps > 0) {
      const { x, y } = world.stage;
      const half = world.tuning.lead.beamHalfHeight;
      pen.fillStyle(THEME.laser, 0.45).fillRect(x + 40, y - half * 1.8, FIELD.width, half * 3.6);
      pen.fillStyle(0xffffff).fillRect(x + 40, y - half * 0.7, FIELD.width, half * 1.4);
    }
  }

  private drawEnemy(enemy: Enemy): void {
    const { pen, nod } = this;
    const { x, y, radius } = enemy;
    switch (enemy.kind) {
      case 'pop':
        pen.fillStyle(THEME.pop[enemy.id % THEME.pop.length]).fillRect(x - radius, y - radius, radius * 2, radius * 2);
        if (enemy.aiming) pen.lineStyle(3, 0xffffff).strokeRect(x - radius, y - radius, radius * 2, radius * 2);
        this.letter('P', x, y, 14, THEME.ink);
        break;
      case 'jazz':
        pen.fillStyle(THEME.jazz).fillEllipse(x, y, radius * 2.1, radius * 2.4);
        pen.fillRect(x - 24, y - radius - 4, 48, 6).fillRect(x - 14, y - radius - 16, 28, 14); // The hat.
        if (enemy.aiming) pen.lineStyle(4, 0xffffff).strokeCircle(x, y, radius + 9);
        this.letter('J', x, y + 2, 16, THEME.ink);
        break;
      case 'reviewer': {
        for (const lane of enemy.lanes) {
          pen.fillStyle(THEME.gold, 0.08 + nod * 0.12).fillRect(0, laneY(lane) - LANE_HEIGHT / 2 + 8, FIELD.width, LANE_HEIGHT - 16);
        }
        this.drawReviewer(enemy);
        const width = 420;
        const left = FIELD.width / 2 - width / 2;
        pen.lineStyle(2, THEME.enemyLight).strokeRect(left, 52, width, 10);
        pen.fillStyle(THEME.enemyLight).fillRect(left, 52, (width * enemy.health) / enemy.maxHealth, 10);
        for (let i = 0; i < 5; i++) this.star(FIELD.width / 2 - 48 + i * 24, 80, 10, i < starsFor(enemy), i < starsFor(enemy) ? THEME.gold : THEME.enemyLight);
      }
    }
  }

  /** He shakes when he is hit, and the more stars he has given, the less he can hide that he likes it. */
  private drawReviewer(boss: Reviewer): void {
    const { pen, nod } = this;
    const stars = starsFor(boss);
    const share = Math.max(0, 1 - this.bossHitAge / 0.12);
    const swayed = Math.max(0, 1 - this.swayedAge / 1.6);
    const shake = share * 3 + swayed * 7;
    const x = boss.x + Math.sin(this.scroll * 1.7) * shake;
    const y = boss.y + Math.cos(this.scroll * 2.3) * shake * 0.6;
    const { radius } = boss;
    const bang = nod * (stars - 1) * 4; // The head starts to follow the beat.

    pen.fillStyle(share > 0.5 ? 0xffffff : THEME.enemyLight).fillRect(x - radius, y - radius + bang, radius * 2, radius * 2.2 - bang);
    pen.lineStyle(4, THEME.background).strokeCircle(x - 16, y - 12 + bang, 14).strokeCircle(x + 20, y - 12 + bang, 14);
    const smile = (stars - 1) * 5 - 6;
    pen.lineBetween(x - 2, y - 12 + bang, x + 6, y - 12 + bang);
    pen.lineBetween(x - 18, y + 24 + bang, x, y + 24 + smile + bang).lineBetween(x, y + 24 + smile + bang, x + 18, y + 22 + bang);

    // The horns shoot up when he forgets himself, and go down again. At four stars he has stopped hiding them.
    const up = Math.max(Math.min(1, swayed * 3), stars === 4 ? 0.75 : 0);
    if (up > 0) this.horns(x - radius - 24, y + 50 - up * 70 + bang, 1 + swayed * 0.5);
  }

  private horns(x: number, y: number, size: number): void {
    const { pen } = this;
    pen.fillStyle(THEME.enemyLight);
    pen.fillRect(x - 13 * size, y - 10 * size, 26 * size, 20 * size).fillRect(x - 9 * size, y + 10 * size, 18 * size, 26 * size);
    for (const side of [-13, 6]) pen.fillRect(x + side * size, y - 34 * size, 7 * size, 26 * size);
    pen.lineStyle(2, THEME.background).lineBetween(x - 2 * size, y - 9 * size, x - 2 * size, y + size).lineBetween(x - 11 * size, y + 2 * size, x + 8 * size, y + 2 * size);
  }

  private drawHazards(): void {
    const { pen } = this;
    for (const { kind, x, y, radius } of this.world.hazards) {
      if (kind === 'star') {
        this.star(x, y, radius * 1.3, true, 0xffffff);
        this.star(x, y, radius * 1.1, true, THEME.gold);
      } else if (kind === 'hollowStar') this.star(x, y, radius * 1.15, false, THEME.enemy);
      else if (kind === 'page') {
        pen.fillStyle(THEME.reviewer).fillRect(x - 13, y - 17, 26, 34);
        pen.lineStyle(2, THEME.background);
        for (let i = -10; i <= 10; i += 6) pen.lineBetween(x - 8, y + i, x + 8, y + i);
      } else {
        const color = kind === 'plink' ? THEME.popShot : kind === 'blueNote' ? THEME.jazzShot : THEME.reviewer;
        // Round, with a white rim: the band's own shots never look like this, even without the colours.
        pen.fillStyle(0xffffff).fillCircle(x, y, radius + 2).fillStyle(color).fillCircle(x, y, radius);
      }
    }
  }

  /** New metal fans fall away, headbanging. */
  private drawConverts(seconds: number): void {
    for (const convert of this.converts) {
      convert.age += seconds;
      convert.x -= seconds * 90;
      convert.y += seconds * (60 + convert.age * 260);
      const { x, y, size, age } = convert;
      const bang = this.nod * size * 0.6;
      this.pen.fillStyle(THEME.band, Math.max(0, 1 - age / 1.6));
      this.pen.fillRect(x - size * 0.7, y, size * 1.4, size).fillRect(x - size * 0.5 - bang * 0.6, y - size + bang, size, size);
      this.pen.fillRect(x + size * 0.6, y - size * 1.2, 4, size * 1.4).fillRect(x + size * 0.6 + 9, y - size * 1.2, 4, size * 1.4); // Horns.
    }
    this.converts = this.converts.filter(({ age }) => age < 1.6);
  }

  private drawBlasts(seconds: number): void {
    const { pen, world } = this;
    for (const boom of this.booms) {
      boom.age += seconds;
      const share = boom.age / 0.3;
      const reach = world.tuning.bass.radius * Math.min(1, 0.4 + share);
      pen.fillStyle(THEME.bomb, Math.max(0, 0.5 - share / 2)).fillCircle(boom.x, boom.y, reach);
      pen.lineStyle(6 * (1 - share) + 1, THEME.spark, Math.max(0, 1 - share)).strokeCircle(boom.x, boom.y, reach);
    }
    this.booms = this.booms.filter(({ age }) => age < 0.3);
    this.hitAge += seconds;
    if (this.hitAge < 0.45) {
      // You have to feel this one: the edges flash, and a ring bursts from the stage.
      const share = this.hitAge / 0.45;
      const { x, y } = world.stage;
      pen.lineStyle(28 * (1 - share), 0xffffff, 0.9 * (1 - share)).strokeRect(0, 0, FIELD.width, FIELD.height);
      pen.lineStyle(10 * (1 - share) + 1, 0xffffff, 1 - share).strokeCircle(x, y, 20 + share * 150);
      if (this.hitAge < 0.07) pen.fillStyle(0xffffff, 0.35).fillRect(0, 0, FIELD.width, FIELD.height);
    }
    this.screamAge += seconds;
    if (this.screamAge > 0.7) return;
    for (const delay of [0, 0.1, 0.2]) {
      const age = this.screamAge - delay;
      if (age > 0) pen.lineStyle(8, 0xffffff, Math.max(0, 0.8 - age * 1.4)).strokeCircle(world.stage.x, world.stage.y, age * 1500);
    }
  }

  private star(x: number, y: number, size: number, filled: boolean, color: number): void {
    const points = Array.from({ length: 10 }, (_, i) => {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const reach = i % 2 === 0 ? size : size * 0.45;
      return new Phaser.Math.Vector2(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    });
    if (filled) this.pen.fillStyle(color).fillPoints(points, true);
    else this.pen.lineStyle(2, color, 0.6).strokePoints(points, true);
  }

  /** Reuses the same text objects every frame, because making new ones is slow. */
  private letter(text: string, x: number, y: number, size: number, color: string): void {
    let letter = this.letters[this.lettersUsed];
    if (!letter) {
      letter = this.scene.add.text(0, 0, '', { fontFamily: THEME.font, fontSize: '16px' }).setOrigin(0.5);
      this.letters.push(letter);
    }
    this.lettersUsed += 1;
    if (letter.text !== text) letter.setText(text);
    if (letter.style.color !== color) letter.setColor(color);
    letter.setPosition(x, y).setScale(size / 16).setVisible(true);
  }
}
