import saved from './tuning.json';

/**
 * Every number that affects how the game feels. The values live in tuning.json, so the sliders in the game
 * can save them. Distances are in pixels, speeds in pixels per second.
 */
export type Tuning = typeof saved;

/** The size of the playing field. Not in the JSON, because the levels are drawn for exactly this size. */
export const FIELD = { width: 960, height: 540 } as const;

/** A fresh copy each time, so two worlds with different numbers can be compared. */
export const loadTuning = (): Tuning => structuredClone(saved);
