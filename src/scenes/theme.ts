import Phaser from 'phaser';
import type { Member } from '../core/types';
import { FIELD } from '../tuning';

/**
 * The world is black and white. Colour tells you whose side something is on:
 * fire (red and orange) is the band's, and candy colours hurt. Gold stars are the reviewer's.
 */
export const THEME = {
  background: 0x0b0b0d,
  far: 0x17171b,
  near: 0x222228,
  enemy: 0x8a8a92,
  enemyLight: 0xc9c9d0,
  band: 0xf4f4f0,
  laser: 0xff2a1f,
  chop: 0xff6a2a,
  bomb: 0xffa31a,
  spark: 0xffd84a,
  /** One per fan, so a group looks like a pop video. */
  pop: [0xff6ad5, 0x5ce1ff, 0xb78cff],
  popShot: 0xff8ae2,
  jazz: 0x2fd6b5,
  jazzShot: 0x4df0d0,
  gold: 0xffcf33,
  /** Sour. */
  reviewer: 0xb6e82e,
  text: '#f4f4f0',
  goldText: '#ffcf33',
  muted: '#8f8f98',
  ink: '#0b0b0d',
  font: '"Arial Black", "Segoe UI Black", Impact, sans-serif',
  plainFont: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
};

export const MEMBER_LOOKS: Record<Member, { letter: string; name: string; does: string; seat: number }> = {
  drums: { letter: 'D', name: 'DRUMS', does: 'a blastbeat of bullets', seat: 0 },
  rhythm: { letter: 'R', name: 'RHYTHM GUITAR', does: 'chops that spread out to both sides', seat: -24 },
  bass: { letter: 'B', name: 'BASS', does: 'grenades on the beat', seat: -48 },
  lead: { letter: 'L', name: 'LEAD GUITAR', does: 'a solo that cuts through a whole line', seat: 24 },
  vocals: { letter: 'V', name: 'VOCALS', does: 'press Shift or right-click to scream', seat: 48 },
  keys: { letter: 'K', name: 'KEYBOARDS', does: 'notes that find their own target', seat: -72 },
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
