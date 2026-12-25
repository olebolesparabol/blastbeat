import Phaser from 'phaser';
import { audioOf, type GameAudio } from '../audio/GameAudio';
import { FixedStep } from '../core/FixedStep';
import { seededRandom } from '../core/random';
import { reviewOf } from '../core/review';
import type { GameEvent } from '../core/types';
import { World, type Start } from '../core/World';
import { loadTuning } from '../tuning';
import type { EndData } from './EndScene';
import { Hud } from './Hud';
import { PlayerControls } from './PlayerControls';
import { WorldView } from './view/WorldView';

export interface GameData {
  /** The same seed gives the same game. */
  seed: number;
  start: Start;
}

export const newGame = (start: Start = { bar: 0, members: ['drums'] }): GameData => ({
  seed: Math.floor(Math.random() * 1e6),
  start,
});

/** One tuning for as long as the page is open, so changes from the sliders survive a new game. */
export const TUNING = loadTuning();

export class GameScene extends Phaser.Scene {
  world!: World;
  seed!: number;
  private clock!: FixedStep;
  private controls!: PlayerControls;
  private view!: WorldView;
  private hud!: Hud;
  private audio!: GameAudio;

  constructor() {
    super('Game');
  }

  /** Runs each time the scene starts. Set everything here, because a restart reuses this object. */
  create({ seed, start }: GameData): void {
    this.seed = seed;
    this.world = new World(TUNING, seededRandom(seed), start);
    this.clock = new FixedStep();
    this.controls = new PlayerControls(this);
    this.view = new WorldView(this, this.world);
    this.hud = new Hud(this, this.world);
    this.audio = audioOf(this);
    this.audio.restart();

    const pause = () => {
      if (!this.scene.isActive()) return;
      this.audio.silence();
      this.scene.launch('Pause');
      this.scene.pause();
    };
    this.input.keyboard!.on(`${Phaser.Input.Keyboard.Events.KEY_DOWN}P`, pause);
    this.input.keyboard!.on(`${Phaser.Input.Keyboard.Events.KEY_DOWN}M`, () => (this.sound.mute = !this.sound.mute));
    this.game.events.on(Phaser.Core.Events.HIDDEN, pause);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(Phaser.Core.Events.HIDDEN, pause));
  }

  /** Runs once per frame. `delta` is the milliseconds since the last frame. */
  update(_time: number, delta: number): void {
    const input = this.controls.read();
    const events: GameEvent[] = [];
    this.clock.advance(delta / 1000, (dt) => {
      events.push(...this.world.step(dt, input));
      input.scream = false;
      this.controls.clearPresses();
    });
    events.forEach((event) => this.handle(event));
    this.audio.handle(events, this.world);
    if (this.world.phase !== 'gameOver') this.audio.update(this.world);
    this.view.draw(delta / 1000);
    this.hud.draw(delta / 1000);
  }

  silence(): void {
    this.audio.silence();
  }

  private handle(event: GameEvent): void {
    this.view.handle(event);
    this.hud.handle(event);
    if (event.type === 'boom') this.shake(0.003, 90);
    if (event.type === 'fellOff') this.shake(0.012, 220);
    if (event.type === 'encore') this.shake(0.018, 400);
    if (event.type === 'scream') this.shake(0.01, 350);
    if (event.type === 'gameOver' || event.type === 'won') {
      if (event.type === 'gameOver') this.audio.silence();
      // A moment to see what happened.
      this.time.delayedCall(event.type === 'won' ? 2600 : 1200, () => {
        this.audio.silence();
        this.scene.start('End', { review: event.type === 'won' ? reviewOf(this.world) : null, fans: this.world.fans, takeover: this.world.takeover } satisfies EndData);
      });
    }
  }

  private shake(strength: number, ms: number): void {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm) this.cameras.main.shake(ms, strength * this.world.tuning.effects.shake);
  }
}
