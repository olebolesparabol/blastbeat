import Phaser from 'phaser';
import { audioOf } from '../audio/GameAudio';
import { newGame } from './GameScene';
import { addLine, onContinue, THEME } from './theme';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    addLine(this, 130, 'BLASTBEAT', 84);
    addLine(this, 205, 'The band is your ship, your weapons, your health and your soundtrack', 18, { plain: true });
    addLine(this, 290, 'Move with the mouse or the arrow keys', 20, { plain: true });
    addLine(this, 322, 'Hold the left button or Space to play. Playing is shooting', 20, { plain: true });
    addLine(this, 354, 'Only the white dot can be hit. Every hit costs you one band member, so catch them', 20, { plain: true });
    addLine(this, 440, 'Click or press Space to start', 24);
    addLine(this, 500, `P pause   M mute${import.meta.env.DEV ? '   F leave a note   T tuning sliders' : ''}`, 14, { plain: true, color: THEME.muted });
    audioOf(this); // Builds the instruments now, so the first beat isn't late.
    onContinue(this, () => this.scene.start('Game', newGame()));
  }
}
