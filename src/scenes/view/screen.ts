import { FIELD } from '../../tuning';

/**
 * The game is drawn in real pixels, half the size of the field that the rules use, and then blown up to fit
 * the window. So nothing can ever be smaller than a pixel, which is what makes pixel art look right.
 */
export const PIXEL = 2;
export const SCREEN = { width: FIELD.width / PIXEL, height: FIELD.height / PIXEL } as const;
export const toScreen = (distance: number): number => Math.round(distance / PIXEL);
