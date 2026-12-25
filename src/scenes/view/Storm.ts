import Phaser from 'phaser';
import { seededRandom } from '../../core/random';
import type { LevelId } from '../../levels/Level';
import { THEME } from '../theme';
import { BACKDROP } from './backdrop.frag';
import { SCREEN } from './screen';

const random = seededRandom(1349);
const FLAKES = Array.from({ length: 90 }, (_, i) => {
  const near = i % 3 === 0;
  return { x: random() * SCREEN.width, y: random() * SCREEN.height, near, vx: (near ? 330 : 210) + random() * 90, vy: (near ? 80 : 50) + random() * 35 };
});
/** Muted, so that nobody takes the confetti for a shot. */
const CONFETTI = [0x8a4a86, 0x3f7f98, 0x6d58a0, 0x8f7a4a];

/** The place where it all happens: their festival or their club, and the blizzard that rolls in over it from the left. */
export class Storm {
  private turn = 0;
  private flash = 0;
  private scroll = 0;
  private seconds = 0;
  private pulse = 0;
  /** How much of the place the blizzard covers on the screen. It follows the real number a little slower. */
  private covered: number;
  private readonly snow: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    private readonly place: LevelId,
    takeover = 1,
  ) {
    this.covered = takeover;
    const { width, height } = SCREEN;
    if (scene.renderer.type === Phaser.WEBGL) {
      scene.add.shader(
        {
          name: 'Backdrop',
          fragmentSource: BACKDROP,
          setupUniforms: (setUniform: (name: string, value: number) => void) => {
            setUniform('uStrips', 0);
            setUniform('uTurn', this.turn);
            setUniform('uFlash', this.flash);
            setUniform('uScroll', this.scroll);
            setUniform('uTime', this.seconds);
            setUniform('uPulse', this.pulse);
            setUniform('uFront', this.front);
            setUniform('uPlace', this.place === 'jazzClub' ? 1 : 0);
          },
        },
        width / 2,
        height / 2,
        width,
        height,
        ['backdrop'],
      );
    } else {
      // Without a graphics card there is still a moon.
      scene.add.rectangle(width / 2, height / 2, width, height, THEME.dark);
      scene.add.image(330, 70, 'art', 'moon');
    }
    this.snow = scene.add.graphics();
  }

  /** Where the blizzard ends, in pixels from the left. At 0 and 1 the ragged edge is outside the screen. */
  private get front(): number {
    return -45 + this.covered * (SCREEN.width + 90);
  }

  /** A gleam in the clouds. Soft and seldom on purpose, because hard flashing can be dangerous for some people. */
  gleam(): void {
    this.flash = 1;
  }

  /** `wildness` is 1 normally, and the storm follows the song. `pulse` is 1 on the beat and fades to 0. */
  draw(seconds: number, { wildness = 1, takeover = 1, pulse = 0 } = {}): void {
    this.seconds += seconds;
    this.pulse = pulse;
    this.turn += seconds * 0.38 * wildness;
    this.flash = Math.max(0, this.flash - seconds * 1.6);
    this.scroll += seconds * wildness;
    this.covered += (takeover - this.covered) * Math.min(1, seconds * 1.1);
    this.drawSnow();
  }

  /** Snow in the blizzard, and confetti at the party. */
  private drawSnow(): void {
    const { width, height } = SCREEN;
    this.snow.clear();
    FLAKES.forEach((flake, i) => {
      const x = Math.round((((flake.x - this.scroll * flake.vx) % width) + width) % width);
      const y = (flake.y + this.scroll * flake.vy) % height;
      if (x < this.front) {
        this.snow.fillStyle(flake.near ? 0xaab0bc : 0x5c6274);
        for (let k = 0; k < (flake.near ? 6 : 3); k++) this.snow.fillRect(x + k, Math.round(y - k * 0.35), 1, 1);
      }
      if (i % 2 === 1 || this.place === 'jazzClub') return; // Nobody throws confetti in a jazz club.
      const driftX = Math.round((((flake.x - this.scroll * 26 + Math.sin(this.seconds * 2 + i) * 5) % width) + width) % width);
      if (driftX < this.front) return;
      const flat = Math.floor(this.seconds * 5 + i) % 2 === 0; // It turns as it falls.
      this.snow.fillStyle(CONFETTI[i % CONFETTI.length]).fillRect(driftX, Math.round((flake.y + this.seconds * flake.vy * 0.4) % height), flat ? 2 : 1, flat ? 1 : 2);
    });
  }
}
