import Phaser from 'phaser';
import { LAST_QUOTE } from '../core/enemies/reviewer';
import { newGame } from './GameScene';
import { addLine, onContinue, THEME } from './theme';
import { SCREEN } from './view/screen';
import { Storm } from './view/Storm';

export interface EndData {
  won: boolean;
  fans: number;
}

export class EndScene extends Phaser.Scene {
  private storm!: Storm;
  private actor!: Phaser.GameObjects.Image;
  private won!: boolean;
  private seconds!: number;

  constructor() {
    super('End');
  }

  create({ won, fans }: EndData): void {
    this.won = won;
    this.seconds = 0;
    this.storm = new Storm(this);
    const middle = SCREEN.width / 2;
    if (won) {
      for (let i = 0; i < 5; i++) {
        // One at a time, because he still has to swallow some pride.
        const star = this.add.image(middle + (i - 2) * 44, 40, 'art', 'star').setScale(0);
        this.tweens.add({ targets: star, scale: 1, delay: 250 + i * 260, duration: 220, ease: 'Back.easeOut' });
      }
      this.actor = this.add.image(middle, 116, 'art', 'reviewer-3-3-0');
      addLine(this, 170, LAST_QUOTE, { title: true });
    } else {
      addLine(this, 46, 'The show is over', { title: true, scale: 2 });
      this.actor = this.add.image(middle, 116, 'art', 'drums-brood-0');
      addLine(this, 160, 'The drummer went home');
    }
    addLine(this, 200, `${fans} new metal fans`, { title: true, color: won ? THEME.goldText : THEME.text });
    // Whoever dies holding the button shouldn't skip this by accident.
    this.time.delayedCall(700, () => {
      addLine(this, 238, 'Click or press Space to play again');
      onContinue(this, () => this.scene.start('Game', newGame()));
    });
  }

  update(_time: number, delta: number): void {
    this.seconds += delta / 1000;
    this.storm.draw(delta / 1000, this.won ? 1.2 : 0.4);
    if (this.won) this.actor.setFrame(`reviewer-3-3-${Math.floor(this.seconds * 9) % 4}`);
    else this.actor.setFrame(`drums-brood-${Math.floor(this.seconds * 6) % 8}`);
  }
}
