import type { World } from './World';

export interface Review {
  /** From 1 to 4. He saves the fifth for when you have beaten him. */
  stars: number;
  quote: string;
}

const QUOTES: Record<number, string> = {
  1: '“I asked for my money back. I got in for free.”',
  2: '“Their demo was better. I own both copies.”',
  3: '“Competent. I blame the audience.”',
  4: '“Four. Not five. Nobody gets five.”',
};

/** What the critic writes about a level that you have cleared: were you good, and did the band stay together? */
export function reviewOf(world: World): Review {
  const missed = world.expected === 0 ? 0 : 1 - world.convinced / world.expected;
  let stars = 4 - (world.tuning.band.encores - world.encores);
  if (missed > 0.15) stars -= 1;
  if (!world.band.isFull()) stars -= 1;
  stars = Math.min(4, Math.max(1, stars));
  return { stars, quote: QUOTES[stars] };
}
