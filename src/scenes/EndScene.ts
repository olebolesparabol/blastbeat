import Phaser from 'phaser';
import { LAST_QUOTE } from '../core/enemies/reviewer';
import { newGame } from './GameScene';
import { addLine, onContinue, THEME } from './theme';

export interface EndData {
  won: boolean;
  fans: number;
}

export class EndScene extends Phaser.Scene {
  constructor() {
    super('End');
  }

  create({ won, fans }: EndData): void {
    addLine(this, 160, won ? '★★★★★' : 'THE SHOW IS OVER', won ? 84 : 56, { color: won ? THEME.goldText : THEME.text });
    addLine(this, 235, won ? LAST_QUOTE : 'The drummer went home', 22, { plain: true });
    addLine(this, 320, `${fans} new metal fans`, 32);
    // Whoever dies holding the button shouldn't skip this by accident.
    this.time.delayedCall(700, () => {
      addLine(this, 430, 'Click or press Space to play again', 22);
      onContinue(this, () => this.scene.start('Game', newGame()));
    });
  }
}
