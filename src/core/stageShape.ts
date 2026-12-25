import type { Member, Thing } from './types';

/**
 * The stage as it looks on the screen, in pixels from its centre, which is the bass drum.
 * The rules and the pictures share these numbers, so what you see is what gets hit.
 */
export const SEATS: Record<Member, number> = { keys: -102, bass: -68, rhythm: -34, drums: 0, lead: 34, vocals: 68 };
const HEAD = -46;
export const FLOOR = 26;
const DECK = { left: -128, right: 100, bottom: 54 };

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const gapTo = ({ x, y }: { x: number; y: number }, box: Box): number =>
  Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));

/** The body of one member. `size` makes it a bit bigger or smaller than the picture. */
export function bodyOf(stage: { x: number; y: number }, member: Member, size: number): Box {
  const middle = (HEAD + FLOOR) / 2;
  const halfWidth = 13 * size;
  const halfHeight = ((FLOOR - HEAD) / 2) * size;
  const x = stage.x + SEATS[member];
  return { left: x - halfWidth, right: x + halfWidth, top: stage.y + middle - halfHeight, bottom: stage.y + middle + halfHeight };
}

export const touchesBody = (thing: Thing, body: Box): boolean => gapTo(thing, body) < thing.radius;

/** The deck they stand on. It stops shots without anyone getting hurt. */
export const touchesDeck = (thing: Thing, stage: { x: number; y: number }): boolean =>
  gapTo(thing, { left: stage.x + DECK.left, right: stage.x + DECK.right, top: stage.y + FLOOR, bottom: stage.y + DECK.bottom }) < thing.radius;

/** How far something is from the stage as a whole. 0 means that it is on it. */
export const gapToStage = (thing: { x: number; y: number }, stage: { x: number; y: number }): number =>
  gapTo(thing, { left: stage.x + DECK.left, right: stage.x + DECK.right, top: stage.y + HEAD, bottom: stage.y + DECK.bottom });
