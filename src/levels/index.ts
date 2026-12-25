import { festival } from './festival';
import { jazzClub } from './jazzClub';
import type { Level, LevelId } from './Level';

/** In the order they are played. The band follows along from one to the next. */
export const LEVELS: readonly Level[] = [festival, jazzClub];

export const levelOf = (id: LevelId): Level => LEVELS.find((level) => level.id === id)!;
/** What comes after this one, or null if it is the last so far. */
export const levelAfter = (id: LevelId): Level | null => LEVELS[LEVELS.findIndex((level) => level.id === id) + 1] ?? null;
