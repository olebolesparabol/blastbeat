import Phaser from 'phaser';
import { FIELD } from '../tuning';
import { addLine, onContinue, THEME } from './theme';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    this.add.rectangle(FIELD.width / 2, FIELD.height / 2, FIELD.width, FIELD.height, THEME.background, 0.8);
    addLine(this, 240, 'SOUNDCHECK', 48);
    addLine(this, 310, 'Click, or press Space or P to go on', 20, { plain: true });
    const resume = () => {
      this.scene.resume('Game');
      this.scene.stop();
    };
    onContinue(this, resume);
    this.input.keyboard!.once(`${Phaser.Input.Keyboard.Events.KEY_DOWN}P`, resume);
  }
}
