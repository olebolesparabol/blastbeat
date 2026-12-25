import Phaser from 'phaser';
import { EndScene } from './scenes/EndScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { PauseScene } from './scenes/PauseScene';
import { THEME } from './scenes/theme';
import { FIELD } from './tuning';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  ...FIELD,
  backgroundColor: THEME.background,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 2 },
  // The first scene starts by itself. The order is also the drawing order, so Pause covers Game.
  scene: [MenuScene, GameScene, PauseScene, EndScene],
});

// Lets the browser tests look inside the running game. Not part of the published build.
if (import.meta.env.DEV) {
  (window as unknown as { game: Phaser.Game }).game = game;
}
