import Phaser from 'phaser';
import type { GameEvent, Member } from '../core/types';
import type { World } from '../core/World';
import { FIELD } from '../tuning';
import { addLine, addText, MEMBER_LOOKS, THEME } from './theme';

const LINE_UP: readonly Member[] = ['drums', 'rhythm', 'bass', 'lead', 'vocals', 'keys'];

/** What slips out when he gives up a star, by how many he is at. */
const SWAYED: Record<number, string> = { 2: 'WERE THOSE HORNS?', 3: 'DID HE JUST SMILE?', 4: 'HE IS HEADBANGING' };

/** The score, the band as a health bar, the charges, and the big messages. */
export class Hud {
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly fans: Phaser.GameObjects.Text;
  private readonly encores: Phaser.GameObjects.Text;
  private readonly solo: Phaser.GameObjects.Text;
  private readonly scream: Phaser.GameObjects.Text;
  private readonly message: Phaser.GameObjects.Text;
  private readonly detail: Phaser.GameObjects.Text;
  private readonly slots: Phaser.GameObjects.Text[];
  private messageSeconds = 0;
  /** Who was just lost, so their slot can blink. */
  private lost: { member: Member; seconds: number } | null = null;

  constructor(
    scene: Phaser.Scene,
    private readonly world: World,
  ) {
    this.pen = scene.add.graphics();
    this.fans = addText(scene, 24, 28, '', 20).setOrigin(0, 0.5);
    this.encores = addText(scene, FIELD.width - 24, 28, '', 16).setOrigin(1, 0.5);
    this.solo = addText(scene, 24, FIELD.height - 34, 'SOLO', 12).setOrigin(0, 0.5);
    this.scream = addText(scene, 204, FIELD.height - 34, 'SCREAM', 12).setOrigin(0, 0.5);
    this.slots = LINE_UP.map((member, i) => addText(scene, FIELD.width / 2 + (i - 2.5) * 30, 26, MEMBER_LOOKS[member].letter, 14));
    this.message = addLine(scene, FIELD.height * 0.72, '', 34);
    this.detail = addLine(scene, FIELD.height * 0.72 + 34, '', 18, { plain: true });
  }

  handle(event: GameEvent): void {
    const name = 'member' in event ? MEMBER_LOOKS[event.member].name : '';
    if (event.type === 'section') this.say(event.name.toUpperCase(), '', 1.6);
    if (event.type === 'joined') this.say(name, MEMBER_LOOKS[event.member].does, 2.6);
    if (event.type === 'fellOff') {
      this.lost = { member: event.member, seconds: 1.2 };
      this.say(`HIT! CATCH ${name}!`, 'Every hit costs you one band member', 1.8);
    }
    if (event.type === 'leftBand') this.say(`${name} LEFT THE BAND`, 'Creative differences', 1.8);
    if (event.type === 'muted') this.say(`${name} CAN'T PLAY`, 'That review hurt', 1.8);
    if (event.type === 'encore') this.say('ENCORE!', 'That hit cost you an encore', 2.2);
    if (event.type === 'swayed') this.say(SWAYED[event.stars] ?? '', '', 1.6);
    if (event.type === 'rating') this.say(event.quote, `${event.stars}/5`, 2.2);
  }

  draw(seconds: number): void {
    const { world, pen } = this;
    this.messageSeconds -= seconds;
    if (this.messageSeconds <= 0) this.say('', '', 0);
    this.fans.setText(`${world.fans} FANS  ×${world.band.members.length}`);
    this.encores.setText(`ENCORES ${world.encores}`);
    pen.clear();
    if (this.lost && (this.lost.seconds -= seconds) <= 0) this.lost = null;
    LINE_UP.forEach((member, i) => this.slot(member, this.slots[i]));
    this.bar(this.solo, world.band.has('lead'), world.lead.charge);
    this.bar(this.scream, world.band.has('vocals'), world.vocals.charge);
  }

  /** Filled if they are on the stage, and an empty frame if not. The keyboard player is a surprise until they join. */
  private slot(member: Member, letter: Phaser.GameObjects.Text): void {
    const present = this.world.band.has(member);
    const blinking = this.lost?.member === member && Math.floor(this.lost.seconds * 10) % 2 === 0;
    const visible = present || blinking || member !== 'keys';
    letter.setVisible(visible).setColor(present || blinking ? THEME.ink : THEME.muted);
    if (!visible) return;
    if (present || blinking) this.pen.fillStyle(blinking ? THEME.laser : THEME.band).fillRect(letter.x - 12, letter.y - 13, 24, 26);
    else this.pen.lineStyle(2, THEME.enemy, 0.6).strokeRect(letter.x - 11, letter.y - 12, 22, 24);
  }

  private bar(label: Phaser.GameObjects.Text, visible: boolean, charge: number): void {
    label.setVisible(visible);
    if (!visible) return;
    label.setAlpha(charge === 1 ? 1 : 0.55);
    this.pen.lineStyle(2, THEME.enemy).strokeRect(label.x, label.y + 11, 150, 8);
    this.pen.fillStyle(charge === 1 ? THEME.band : THEME.enemy).fillRect(label.x, label.y + 11, 150 * charge, 8);
  }

  private say(message: string, detail: string, seconds: number): void {
    this.message.setText(message);
    this.detail.setText(detail);
    this.messageSeconds = seconds;
  }
}
