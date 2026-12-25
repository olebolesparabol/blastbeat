import Phaser from 'phaser';
import type { Review } from '../core/review';
import type { LevelId } from '../levels/Level';
import type { GameData } from './GameScene';
import { addLine, onContinue, THEME } from './theme';
import { SCREEN } from './view/screen';
import { Storm } from './view/Storm';

export interface EndData {
  /** What the critic wrote, or null if the show stopped before he could. */
  review: Review | null;
  fans: number;
  takeover: number;
  level: LevelId;
  /** The name of the next level, or null if there isn't one. */
  nextStop: string | null;
  /** What happens when you press Space. */
  next: GameData;
}

export class EndScene extends Phaser.Scene {
  private storm!: Storm;
  private actor!: Phaser.GameObjects.Image;
  private result!: EndData;
  private seconds!: number;

  constructor() {
    super('End');
  }

  create(data: EndData): void {
    this.result = data;
    this.seconds = 0;
    this.storm = new Storm(this, data.level, data.takeover);
    if (data.review) this.showReview(data.review);
    else this.showDefeat();
    // Whoever dies holding the button shouldn't skip this by accident.
    this.time.delayedCall(700, () => {
      addLine(this, 254, `Click or press Space to ${data.nextStop ? 'go on tour' : 'play again'}`);
      onContinue(this, () => this.scene.start('Game', data.next));
    });
  }

  update(_time: number, delta: number): void {
    const { review, takeover } = this.result;
    this.seconds += delta / 1000;
    this.storm.draw(delta / 1000, { wildness: review ? 1.2 : 0.4, takeover });
    if (!review) {
      this.actor.setFrame(`drums-brood-${Math.floor(this.seconds * 6) % 8}`);
      return;
    }
    // At four stars, a fist twitches. But he isn't won over yet.
    const horns = review.stars === 4 && this.seconds % 3 > 2.2 ? 1 : 0;
    this.actor.setFrame(`reviewer-${Math.max(0, review.stars - 2)}-${horns}-${Math.floor(this.seconds * 4) % 4}`);
  }

  private showReview({ stars, quote, next }: Review): void {
    const middle = SCREEN.width / 2;
    addLine(this, 14, 'The critic was there');
    for (let i = 0; i < 5; i++) {
      this.add.image(middle + (i - 2) * 44, 46, 'art', 'hollowStar');
      if (i >= stars) continue;
      // One at a time, because each of them hurts.
      const star = this.add.image(middle + (i - 2) * 44, 46, 'art', 'star').setScale(0);
      this.tweens.add({ targets: star, scale: 1, delay: 350 + i * 320, duration: 220, ease: 'Back.easeOut' });
    }
    this.actor = this.add.image(middle, 118, 'art', 'reviewer-0-0-0');
    addLine(this, 174, quote, { title: true });
    addLine(this, 200, `${this.result.fans} new metal fans`, { color: THEME.goldText });
    addLine(this, 214, next);
    const { nextStop } = this.result;
    addLine(this, 232, `Next stop: ${nextStop ? nextStop.replace('The', 'the') : 'the car park. Coming soon'}`, { color: THEME.muted });
  }

  private showDefeat(): void {
    addLine(this, 46, 'The show is over', { title: true, scale: 2 });
    this.actor = this.add.image(SCREEN.width / 2, 116, 'art', 'drums-brood-0');
    addLine(this, 160, 'The drummer went home');
    addLine(this, 196, `${this.result.fans} new metal fans`, { title: true });
  }
}
