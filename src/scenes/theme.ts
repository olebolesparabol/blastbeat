import '@fontsource/jacquard-12/latin.css';
import '@fontsource/jersey-10/latin.css';
import Phaser from 'phaser';
import type { Member } from '../core/types';
import { SCREEN } from './view/screen';

/**
 * The world is black and white. Colour tells you whose side something is on:
 * fire (red and orange) is the band's, and candy colours hurt. Gold stars are the reviewer's.
 */
export const THEME = {
  background: 0x0d0e14,
  dark: 0x1e1e28,
  grey: 0x626272,
  light: 0xa0a0ae,
  white: 0xf0f0ec,
  laser: 0xff2a1f,
  laserDark: 0x960e14,
  bomb: 0xff8c1a,
  gold: 0xffcf33,
  text: '#f0f0ec',
  goldText: '#ffcf33',
  muted: '#a0a0ae',
  title: '"Jacquard 12"',
  plain: '"Jersey 10"',
};

export const MEMBER_NAMES: Record<Member, { name: string; does: string }> = {
  drums: { name: 'Drums', does: 'Double pedal, double lasers' },
  rhythm: { name: 'Rhythm guitar', does: 'Chops that spread out to both sides' },
  bass: { name: 'Bass', does: 'Bombs that go off on the beat' },
  lead: { name: 'Lead guitar', does: 'A solo that burns through a whole line' },
  vocals: { name: 'Vocals', does: 'Press Shift or right-click to scream' },
  keys: { name: 'Keyboards', does: 'Notes that find their own target' },
};

/** The fonts must be ready before the first text is drawn, because a canvas doesn't update itself later. */
export const loadFonts = (): Promise<unknown> =>
  Promise.all([document.fonts.load(`${TITLE_SIZE}px ${THEME.title}`), document.fonts.load(`${PLAIN_SIZE}px ${THEME.plain}`)]);

/**
 * The sizes where one dot of the letters is exactly one pixel. Any other size is blurry.
 * They come from the font files: the size of the em square divided by the size of a dot.
 */
const TITLE_SIZE = 1260 / 60;
const PLAIN_SIZE = 1400 / 75;

interface TextOptions {
  color?: string;
  title?: boolean;
  /** How many times bigger than the font's own size. */
  scale?: number;
}

export function addText(scene: Phaser.Scene, x: number, y: number, text: string, options: TextOptions = {}): Phaser.GameObjects.Text {
  const size = (options.title ? TITLE_SIZE : PLAIN_SIZE) * (options.scale ?? 1);
  return scene.add
    .text(x, y, text, {
      fontFamily: options.title ? THEME.title : THEME.plain,
      fontSize: `${size}px`,
      color: options.color ?? THEME.text,
      stroke: '#0d0e14',
      strokeThickness: 2,
      align: 'center',
    })
    .setOrigin(0.5);
}

export const addLine = (scene: Phaser.Scene, y: number, text: string, options: TextOptions = {}): Phaser.GameObjects.Text =>
  addText(scene, SCREEN.width / 2, y, text, options);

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
