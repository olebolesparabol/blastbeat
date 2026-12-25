import Phaser from 'phaser';
import type { Member } from '../core/types';
import { FIELD } from '../tuning';

/** Black and white, and one accent colour that always means danger. */
export const THEME = {
  background: 0x0b0b0d,
  far: 0x17171b,
  near: 0x222228,
  enemy: 0x8a8a92,
  enemyLight: 0xc9c9d0,
  band: 0xf4f4f0,
  danger: 0xff3b30,
  text: '#f4f4f0',
  muted: '#8f8f98',
  ink: '#0b0b0d',
  font: '"Arial Black", "Segoe UI Black", Impact, sans-serif',
  plainFont: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
};

export const MEMBER_LOOKS: Record<Member, { letter: string; name: string; does: string; seat: number }> = {
  drums: { letter: 'D', name: 'DRUMS', does: 'a blastbeat of bullets', seat: 0 },
  bass: { letter: 'B', name: 'BASS', does: 'grenades on the beat', seat: -26 },
  lead: { letter: 'G', name: 'LEAD GUITAR', does: 'a solo that cuts through a whole line', seat: 26 },
  vocals: { letter: 'V', name: 'VOCALS', does: 'press Shift or right-click to scream', seat: 52 },
  keys: { letter: 'K', name: 'KEYBOARDS', does: 'notes that find their own target', seat: -52 },
};

export function addText(scene: Phaser.Scene, x: number, y: number, text: string, size: number, options: { color?: string; plain?: boolean } = {}): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, {
      fontFamily: options.plain ? THEME.plainFont : THEME.font,
      fontSize: `${size}px`,
      color: options.color ?? THEME.text,
      align: 'center',
    })
    .setOrigin(0.5);
}

export const addLine = (scene: Phaser.Scene, y: number, text: string, size: number, options = {}): Phaser.GameObjects.Text =>
  addText(scene, FIELD.width / 2, y, text, size, options);

/** Runs `action` once, on the first click, tap or press of Space. A key that is still held from before doesn't count. */
export function onContinue(scene: Phaser.Scene, action: () => void): void {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    action();
  };
  scene.input.once(Phaser.Input.Events.POINTER_DOWN, run);
  scene.input.keyboard!.on(`${Phaser.Input.Keyboard.Events.KEY_DOWN}SPACE`, (event: KeyboardEvent) => {
    if (!event.repeat) run();
  });
}
