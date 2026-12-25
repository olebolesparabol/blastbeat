import type { World } from './World';

export interface Review {
  /** From 1 to 4. He saves the fifth for when you have beaten him. */
  stars: number;
  quote: string;
  /** What it takes to get one more. */
  next: string;
}

const QUOTES: Record<number, string> = {
  1: '“I asked for my money back. I got in for free.”',
  2: '“Their demo was better. I own both copies.”',
  3: '“Competent. I blame the audience.”',
  4: '“Four. Not five. Nobody gets five.”',
};

/** One for turning up, and then it is all about how many fans you win. */
export function starsForFans({ fans, tuning: { review } }: World): 1 | 2 | 3 {
  if (fans >= review.threeStars) return 3;
  return fans >= review.twoStars ? 2 : 1;
}

/** What the critic writes about a level that you have cleared. The fourth star is for a crowd *and* a perfect show. */
export function reviewOf(world: World): Review {
  const { review } = world.tuning;
  const perfect = world.band.isFull() && world.encores === world.tuning.band.encores;
  const fromFans = starsForFans(world);
  const stars = fromFans === 3 && perfect ? 4 : fromFans;
  const next = {
    1: `Two stars from ${review.twoStars} fans`,
    2: `Three stars from ${review.threeStars} fans`,
    3: 'Four stars with the whole band and no encores used',
    4: '',
  }[stars];
  return { stars, quote: QUOTES[stars], next };
}
