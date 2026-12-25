import Phaser from 'phaser';
import { isBoss, moodOf } from '../core/enemies/boss';
import { BANDLEADER_LAST_QUOTE } from '../core/enemies/bandleader';
import { DJ_LAST_QUOTE } from '../core/enemies/dj';
import { LAST_QUOTE } from '../core/enemies/reviewer';
import type { Boss, Enemy, GameEvent, Member } from '../core/types';
import { starsForFans } from '../core/review';
import type { World } from '../core/World';
import { addLine, addText, MEMBER_NAMES, THEME } from './theme';
import { SCREEN } from './view/screen';

const LINE_UP: readonly Member[] = ['drums', 'bass', 'rhythm', 'lead', 'vocals', 'keys'];

/** What you notice as a boss loses his grip, by his mood. */
const SWAYED: Record<Boss['kind'], Record<number, string>> = {
  dj: { 2: 'He only pressed Play!', 3: 'He has no idea what those do!', 4: 'It isn’t even plugged in!' },
  bandleader: { 2: 'His hat is slipping!', 3: 'Is that a bald spot?', 4: 'He is purring to the drums!' },
  reviewer: { 2: 'Were those horns?', 3: 'Did he just smile?', 4: 'He is headbanging!' },
};

/** What a boss says when he has seen the light. */
const LAST_QUOTES: Record<Boss['kind'], string> = { dj: DJ_LAST_QUOTE, bandleader: BANDLEADER_LAST_QUOTE, reviewer: LAST_QUOTE };

/** A few words the first time someone shows up. The bosses don't need any. */
const INTRODUCTIONS: Partial<Record<Enemy['kind'], [name: string, tip: string]>> = {
  pop: ['K-pop fans', 'They light up just before they shoot'],
  sub: ['Bass pusher', 'Get out of the way before the drop'],
  kitten: ['Finger-snapping kittens', 'They snap on two and four'],
  bear: ['Bear with a double bass', 'His notes bounce. Go over or under'],
  crooner: ['The crooner', 'Shoot his kisses, or someone falls in love'],
  hype: ['Hype man', 'He hides behind the fans and speeds them up'],
};

/** The score, the band as a health bar, the charges, and the big messages. */
export class Hud {
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly fans: Phaser.GameObjects.Text;
  private readonly encores: Phaser.GameObjects.Text;
  private readonly solo: Phaser.GameObjects.Text;
  private readonly scream: Phaser.GameObjects.Text;
  private readonly message: Phaser.GameObjects.Text;
  private readonly detail: Phaser.GameObjects.Text;
  private readonly faces: Phaser.GameObjects.Image[];
  private readonly stars: Phaser.GameObjects.Image[];
  /** The stars the crowd is good for so far. */
  private readonly earned: Phaser.GameObjects.Image[];
  private messageSeconds = 0;
  /** Who was just lost, so their face can blink. */
  private lost: { member: Member; seconds: number } | null = null;

  constructor(
    scene: Phaser.Scene,
    private readonly world: World,
  ) {
    const middle = SCREEN.width / 2;
    this.pen = scene.add.graphics();
    this.fans = addText(scene, 8, 11, '').setOrigin(0, 0.5);
    this.encores = addText(scene, SCREEN.width - 8, 11, '').setOrigin(1, 0.5);
    this.solo = addText(scene, 8, SCREEN.height - 20, 'Solo').setOrigin(0, 0.5);
    this.scream = addText(scene, 82, SCREEN.height - 20, 'Scream').setOrigin(0, 0.5);
    this.faces = LINE_UP.map((_, i) => scene.add.image(middle + (i - 2.5) * 21, 12, 'art', 'drums-face'));
    this.stars = [0, 1, 2, 3, 4].map((i) => scene.add.image(middle + (i - 2) * 17, 41, 'art', 'star-small'));
    this.earned = [0, 1, 2].map((i) => scene.add.image(15 + i * 17, 28, 'art', 'star-small-empty'));
    this.message = addLine(scene, 186, '', { title: true });
    this.detail = addLine(scene, 204, '');
  }

  handle(event: GameEvent): void {
    const name = 'member' in event ? MEMBER_NAMES[event.member].name : '';
    if (event.type === 'section') this.say(event.name, event.tip, event.tip ? 2.6 : 1.6);
    if (event.type === 'joined') this.say(name, MEMBER_NAMES[event.member].does, 2.6);
    if (event.type === 'fellOff') {
      this.lost = { member: event.member, seconds: 1.2 };
      this.say(`${name} was hit!`, 'Fly over and catch them', 1.8);
    }
    if (event.type === 'leftBand') this.say(`${name} left the band`, 'Creative differences', 1.8);
    if (event.type === 'muted') this.say(`${name} won't play`, event.by === 'kiss' ? 'In love. Get rid of the crooner' : 'That review hurt', 1.8);
    if (event.type === 'sober') this.say('It was only a crush', 'Everyone plays again', 1.8);
    if (event.type === 'encore') this.say('Encore!', 'The drummer was hit, and that cost you an encore', 2.2);
    if (event.type === 'introduced') {
      const [title, tip] = INTRODUCTIONS[event.kind] ?? [];
      if (title && tip) this.say(title, tip, 2.8);
    }
    if (event.type === 'won') this.say(LAST_QUOTES[this.world.level.sections.at(-1)!.boss!], '', 3);
    if (event.type === 'swayed') this.say(SWAYED[event.kind][event.mood] ?? '', '', 1.8);
    if (event.type === 'says') this.say(event.quote, '', 2.2);
  }

  draw(seconds: number): void {
    const { world, pen } = this;
    this.messageSeconds -= seconds;
    if (this.messageSeconds <= 0) this.say('', '', 0);
    this.fans.setText(`${world.fans} fans ×${world.band.members.length}`);
    this.earned.forEach((star, i) => star.setFrame(i < starsForFans(world) ? 'star-small' : 'star-small-empty'));
    this.encores.setText(`Encores ${world.encores}`);
    pen.clear();
    if (this.lost && (this.lost.seconds -= seconds) <= 0) this.lost = null;
    LINE_UP.forEach((member, i) => this.drawFace(member, this.faces[i]));
    this.bar(this.solo, world.band.has('lead'), world.lead.charge, THEME.laser);
    this.bar(this.scream, world.band.has('vocals'), world.vocals.charge, THEME.white);
    this.drawBoss();
  }

  /** The keyboard player is a surprise until they join. */
  private drawFace(member: Member, face: Phaser.GameObjects.Image): void {
    const present = this.world.band.has(member);
    const blinking = this.lost?.member === member && Math.floor(this.lost.seconds * 10) % 2 === 0;
    face.setVisible(present || blinking || member !== 'keys').setFrame(`${member}-${present || blinking ? 'face' : 'gone'}`);
    if (blinking) face.setTint(THEME.laser);
    else face.clearTint();
  }

  private drawBoss(): void {
    const boss = this.world.enemies.find(isBoss);
    this.stars.forEach((star, i) => {
      star.setVisible(boss?.kind === 'reviewer');
      if (boss) star.setFrame(i < moodOf(boss) ? 'star-small' : 'star-small-empty');
    });
    if (!boss) return;
    const left = SCREEN.width / 2 - 90;
    this.pen.fillStyle(THEME.background).fillRect(left - 2, 25, 184, 7);
    this.pen.fillStyle(THEME.dark).fillRect(left, 27, 180, 3);
    this.pen.fillStyle(THEME.light).fillRect(left, 27, Math.ceil((180 * boss.health) / boss.maxHealth), 3);
  }

  private bar(label: Phaser.GameObjects.Text, visible: boolean, charge: number, color: number): void {
    label.setVisible(visible);
    if (!visible) return;
    const full = charge === 1;
    label.setAlpha(full ? 1 : 0.6);
    this.pen.fillStyle(THEME.background).fillRect(label.x - 1, SCREEN.height - 12, 66, 6);
    this.pen.fillStyle(THEME.dark).fillRect(label.x, SCREEN.height - 11, 64, 4);
    this.pen.fillStyle(full ? color : THEME.grey).fillRect(label.x, SCREEN.height - 11, Math.round(64 * charge), 4);
  }

  private say(message: string, detail: string, seconds: number): void {
    this.message.setText(message);
    this.detail.setText(detail);
    this.messageSeconds = seconds;
  }
}
