import Phaser from 'phaser';
import { audioOf } from '../audio/GameAudio';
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
    this.storm = new Storm(this, 0.5);
    this.add.image(SCREEN.width / 2, 66, 'art', 'logo');
    // The logo is as unreadable as it should be, so here is what it says.
    addLine(this, 124, 'Blastbeat', { title: true });
    addLine(this, 147, 'Move with the mouse or the arrow keys');
    addLine(this, 162, 'Hold the left button or Space to play and shoot');
    addLine(this, 177, 'Whoever is hit falls off. Fly over and catch them');
    this.start = addLine(this, 208, 'Click or press Space to start', { title: true });
    addLine(this, 256, `P pause   M mute${import.meta.env.DEV ? '   F note   T sliders' : ''}`, { color: THEME.muted });
    audioOf(this); // Builds the instruments now, so the first beat isn't late.
    onContinue(this, () => this.scene.start('Game', newGame()));
  }

  update(time: number, delta: number): void {
    this.storm.draw(delta / 1000, { wildness: 0.6, takeover: 0.5 + Math.sin(time / 4000) * 0.12, pulse: 1 - ((time / 667) % 1) });
    this.start.setAlpha(time % 1200 < 800 ? 1 : 0.4);
  }
}
