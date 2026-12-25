import Phaser from 'phaser';
import { toScreen } from './screen';

interface Options {
  alpha?: number;
  /** A solid white shape instead of the picture, to show that something was hit. */
  flash?: boolean;
  /** In radians. */
  angle?: number;
  scale?: number;
}

/**
 * Pictures that are placed from scratch every frame, in the order they are drawn. The objects behind them are
 * kept and used again, because making new ones all the time is slow.
 */
export class SpriteLayer {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly container: Phaser.GameObjects.Container;
  private used = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.container = scene.add.container();
  }

  begin(): void {
    this.used = 0;
  }

  /** `x` and `y` are places on the field, and the picture lands on the nearest whole pixel. */
  draw(frame: string, x: number, y: number, { alpha = 1, flash = false, angle = 0, scale = 1 }: Options = {}): void {
    let image = this.images[this.used];
    if (!image) {
      image = this.scene.make.image({ key: 'art', frame, add: false });
      this.images.push(image);
      this.container.add(image);
    }
    this.used += 1;
    image.setFrame(frame).setPosition(toScreen(x), toScreen(y)).setAlpha(alpha).setRotation(angle).setScale(scale).setVisible(true);
    if (flash) image.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else image.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  }

  end(): void {
    for (let i = this.used; i < this.images.length; i++) this.images[i].setVisible(false);
  }
}
