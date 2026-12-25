import Phaser from 'phaser';
import { audioOf } from '../audio/GameAudio';
import { LEVELS } from '../levels';
import type { Level } from '../levels/Level';
import { newGame } from './GameScene';
import { addLine, onContinue, THEME } from './theme';
import { SCREEN } from './view/screen';
import { Storm } from './view/Storm';

export class MenuScene extends Phaser.Scene {
  private storm!: Storm;
  private start!: Phaser.GameObjects.Text;

  constructor() {
    super('Menu');
  }

  create(): void {
    this.storm = new Storm(this, 'festival', 0.5);
    this.add.image(SCREEN.width / 2, 66, 'art', 'logo');
    // The logo is as unreadable as it should be, so here is what it says.
    addLine(this, 124, 'Blastbeat', { title: true });
    addLine(this, 147, 'Move with the mouse or the arrow keys');
    addLine(this, 162, 'Hold the left button or Space to play and shoot');
    addLine(this, 177, 'Whoever is hit falls off. Fly over and catch them');
    this.start = addLine(this, 206, 'Click or press Space to start', { title: true });
    addLine(this, 256, `P pause   M mute${import.meta.env.DEV ? '   F note   T sliders' : ''}`, { color: THEME.muted });
    const [, ...later] = LEVELS;
    later.forEach((level, i) => this.addShortcut(level, i + 2, 230 + i * 14));
    audioOf(this); // Builds the instruments now, so the first beat isn't late.
    onContinue(this, () => this.scene.start('Game', newGame('festival')));
  }

  /** For those who have been to the first level often enough. */
  private addShortcut({ id, name }: Level, number: number, y: number): void {
    const go = () => this.scene.start('Game', newGame(id));
    addLine(this, y, `${number}   Straight to ${name.replace('The', 'the')}`, { color: THEME.muted })
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.POINTER_DOWN, (_pointer: unknown, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
        event.stopPropagation(); // Or the click would start the first level as well.
        go();
      });
    this.input.keyboard!.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, ({ key }: KeyboardEvent) => {
      if (key === String(number)) go();
    });
  }

  update(time: number, delta: number): void {
    this.storm.draw(delta / 1000, { wildness: 0.6, takeover: 0.5 + Math.sin(time / 4000) * 0.12, pulse: 1 - ((time / 667) % 1) });
    this.start.setAlpha(time % 1200 < 800 ? 1 : 0.4);
  }
}
