import Phaser from 'phaser';
import { loadFonts } from './theme';

/** Loads the pictures and the fonts, and then hands over to the menu. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.setPath('assets');
    this.load.atlas('art', 'art.png', 'art.json');
    this.load.image('backdrop', 'backdrop.png');
  }

  create(): void {
    void loadFonts().finally(() => this.scene.start('Menu'));
  }
}
