import Phaser from 'phaser';
import { seededRandom } from '../../core/random';
import { THEME } from '../theme';
import { SCREEN } from './screen';
import { SKY } from './sky.frag';

const random = seededRandom(1349);
const FLAKES = Array.from({ length: 90 }, (_, i) => {
  const near = i % 3 === 0;
  return { x: random() * SCREEN.width, y: random() * SCREEN.height, near, vx: (near ? 330 : 210) + random() * 90, vy: (near ? 80 : 50) + random() * 35 };
});

/** Everything behind the game: the turning sky, the hills, two rows of forest and the snow. */
export class Storm {
  private turn = 0;
  private flash = 0;
  private scroll = 0;
  private readonly layers: { strip: Phaser.GameObjects.TileSprite; speed: number }[];
  private readonly snow: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    const { width, height } = SCREEN;
    if (scene.renderer.type === Phaser.WEBGL) {
      scene.add.shader(
        {
          name: 'Sky',
          fragmentSource: SKY,
          setupUniforms: (setUniform: (name: string, value: number) => void) => {
            setUniform('uTurn', this.turn);
            setUniform('uFlash', this.flash);
          },
        },
        width / 2,
        height / 2,
        width,
        height,
      );
    } else {
      // Without a graphics card there is still a moon.
      scene.add.rectangle(width / 2, height / 2, width, height, THEME.dark);
      scene.add.image(330, 70, 'art', 'moon');
    }
    const strip = (key: string, speed: number) => {
      const tall = scene.textures.get(key).getSourceImage().height;
      return { strip: scene.add.tileSprite(0, height - tall, width, tall, key).setOrigin(0), speed };
    };
    // Each layer moves at its own speed, which is what makes a flat picture look deep.
    this.layers = [strip('hills', 8), strip('forest-far', 45), strip('forest-near', 110)];
    this.snow = scene.add.graphics();
  }

  /** A gleam in the clouds. Soft and seldom on purpose, because hard flashing can be dangerous for some people. */
  gleam(): void {
    this.flash = 1;
  }

  /** `wildness` is 1 normally. The storm follows the song. */
  draw(seconds: number, wildness = 1): void {
    this.turn += seconds * 0.38 * wildness;
    this.flash = Math.max(0, this.flash - seconds * 1.6);
    this.scroll += seconds * wildness;
    for (const { strip, speed } of this.layers) strip.tilePositionX = Math.round(this.scroll * speed);
    this.drawSnow();
  }

  private drawSnow(): void {
    const { width, height } = SCREEN;
    this.snow.clear();
    for (const flake of FLAKES) {
      const x = (((flake.x - this.scroll * flake.vx) % width) + width) % width;
      const y = (flake.y + this.scroll * flake.vy) % height;
      this.snow.fillStyle(flake.near ? 0xaab0bc : 0x5c6274);
      for (let k = 0; k < (flake.near ? 6 : 3); k++) this.snow.fillRect(Math.round(x) + k, Math.round(y - k * 0.35), 1, 1);
    }
  }
}
