/** A random number from 0 up to 1. Chance is a dependency, so a game can be replayed from its seed. */
export type Random = () => number;

/** Gives the same numbers every time for the same seed. */
export function seededRandom(seed: number): Random {
  let state = (seed % 2147483646) + 1;
  const next = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
  // Small seeds give a tiny first number, so throw the first few away.
  for (let i = 0; i < 5; i++) next();
  return next;
}

export const between = (random: Random, min: number, max: number): number => min + random() * (max - min);

/** Picks `count` different items. */
export function pickSome<Item>(random: Random, items: readonly Item[], count: number): Item[] {
  const left = [...items];
  const picked: Item[] = [];
  while (picked.length < count && left.length > 0) picked.push(...left.splice(Math.floor(random() * left.length), 1));
  return picked;
}
