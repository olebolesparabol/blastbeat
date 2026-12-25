import Phaser from 'phaser';
import { addLine, onContinue, THEME } from './theme';
import { SCREEN } from './view/screen';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    const { width, height } = SCREEN;
    this.add.rectangle(width / 2, height / 2, width, height, THEME.background, 0.75);
    addLine(this, 118, 'Soundcheck', { title: true, scale: 2 });
    addLine(this, 152, 'Click, or press Space or P to go on');
    const resume = () => {
      this.scene.resume('Game');
      this.scene.stop();
    };
    onContinue(this, resume);
    this.input.keyboard!.once(`${Phaser.Input.Keyboard.Events.KEY_DOWN}P`, resume);
  }
}
