import Phaser from 'phaser';
import type { PlayerInput } from '../core/types';
import { PIXEL } from './view/screen';

/** Turns mouse, touch and keyboard into one PlayerInput. For moving, the device used last wins. */
export class PlayerControls {
  private target: PlayerInput['target'] = null;
  private screamPressed = false;
  private readonly keys: Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key[]>;
  private readonly space: Phaser.Input.Keyboard.Key;

  constructor(private readonly scene: Phaser.Scene) {
    const { UP, DOWN, LEFT, RIGHT, W, A, S, D, SPACE, SHIFT } = Phaser.Input.Keyboard.KeyCodes;
    const keyboard = scene.input.keyboard!;
    const add = (...codes: number[]) => codes.map((code) => keyboard.addKey(code));
    this.keys = { up: add(UP, W), down: add(DOWN, S), left: add(LEFT, A), right: add(RIGHT, D) };
    [this.space] = add(SPACE);
    const [shift] = add(SHIFT);

    const scream = () => {
      this.screamPressed = true;
    };
    const follow = (pointer: Phaser.Input.Pointer) => {
      this.target = { x: pointer.x * PIXEL, y: pointer.y * PIXEL };
    };
    shift.on(Phaser.Input.Keyboard.Events.DOWN, scream);
    scene.input.mouse?.disableContextMenu();
    scene.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (this.isMain(pointer)) follow(pointer);
    });
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      if (!this.isMain(pointer) || pointer.rightButtonDown()) scream(); // On a phone: a second finger.
      else follow(pointer);
    });
  }

  read(): PlayerInput {
    const held = (name: keyof typeof this.keys) => (this.keys[name].some((key) => key.isDown) ? 1 : 0);
    const moveX = held('right') - held('left');
    const moveY = held('down') - held('up');
    if (moveX !== 0 || moveY !== 0) this.target = null;
    const { mousePointer, pointer1 } = this.scene.input;
    const play = this.space.isDown || (mousePointer?.leftButtonDown() ?? false) || (pointer1?.isDown ?? false);
    return { moveX, moveY, target: this.target, play, scream: this.screamPressed };
  }

  /** Forget the scream once a step has used it. Some frames are too short to run a step at all. */
  clearPresses(): void {
    this.screamPressed = false;
  }

  /** The mouse, or the first finger. */
  private isMain(pointer: Phaser.Input.Pointer): boolean {
    return pointer === this.scene.input.mousePointer || pointer === this.scene.input.pointer1;
  }
}
