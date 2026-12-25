import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { EndScene } from './scenes/EndScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { PauseScene } from './scenes/PauseScene';
import { THEME } from './scenes/theme';
import { SCREEN } from './scenes/view/screen';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  ...SCREEN,
  pixelArt: true,
  backgroundColor: THEME.background,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 2 },
  // The first scene starts by itself. The order is also the drawing order, so Pause covers Game.
  scene: [BootScene, MenuScene, GameScene, PauseScene, EndScene],
});

// Only while developing: the director's tools, and a way for the browser tests to look inside the running game.
if (import.meta.env.DEV) {
  (window as unknown as { game: Phaser.Game }).game = game;
  void import('./dev/devTools').then(({ startDevTools }) => startDevTools(game));
}
