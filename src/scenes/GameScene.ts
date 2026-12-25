import Phaser from 'phaser';
import { audioOf, type GameAudio } from '../audio/GameAudio';
import { FixedStep } from '../core/FixedStep';
import { seededRandom } from '../core/random';
import { reviewOf } from '../core/review';
import type { GameEvent } from '../core/types';
import { World, type Start } from '../core/World';
import { levelAfter, levelOf } from '../levels';
import type { LevelId } from '../levels/Level';
import { loadTuning } from '../tuning';
import type { EndData } from './EndScene';
import { Hud } from './Hud';
import { PlayerControls } from './PlayerControls';
import { WorldView } from './view/WorldView';

export interface GameData {
  /** The same seed gives the same game. */
  seed: number;
  level: LevelId;
  start: Start;
}

export const newGame = (level: LevelId, { bar = 0, members = levelOf(level).band }: Partial<Start> = {}): GameData => ({
  seed: Math.floor(Math.random() * 1e6),
  level,
  start: { bar, members },
});

/** One tuning for as long as the page is open, so changes from the sliders survive a new game. */
export const TUNING = loadTuning();

export class GameScene extends Phaser.Scene {
  world!: World;
  seed!: number;
  private start!: Start;
  private clock!: FixedStep;
  private controls!: PlayerControls;
  private view!: WorldView;
  private hud!: Hud;
  private audio!: GameAudio;

  constructor() {
    super('Game');
  }

  /** Runs each time the scene starts. Set everything here, because a restart reuses this object. */
  create({ seed, level, start }: GameData): void {
    this.seed = seed;
    this.start = start;
    this.world = new World(TUNING, seededRandom(seed), levelOf(level), start);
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
        this.scene.start('End', this.result(event.type === 'won'));
      });
    }
  }

  private result(won: boolean): EndData {
    const { world } = this;
    const after = won ? levelAfter(world.level.id) : null;
    return {
      review: won ? reviewOf(world) : null,
      fans: world.fans,
      takeover: world.takeover,
      level: world.level.id,
      nextStop: after?.name ?? null,
      // Whoever is on the stage comes along to the next one. If it went wrong, try again with the band you came with.
      next: after ? newGame(after.id, { members: world.band.members }) : newGame(world.level.id, { members: this.start.members }),
    };
  }

  private shake(strength: number, ms: number): void {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm) this.cameras.main.shake(ms, strength * this.world.tuning.effects.shake);
  }
}
