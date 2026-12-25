import type { World } from './World';

export interface Review {
  /** From 1 to 4. He saves the fifth for when you have beaten him. */
  stars: number;
  quote: string;
  /** What it takes to get one more. */
  next: string;
}

/** One for turning up, and then it is all about how many fans you win. */
export function starsForFans({ fans, numbers }: World): 1 | 2 | 3 {
  if (fans >= numbers.threeStars) return 3;
  return fans >= numbers.twoStars ? 2 : 1;
}

/** What the critic writes about a level that you have cleared. The fourth star is for a crowd *and* a perfect show. */
export function reviewOf(world: World): Review {
  const { twoStars, threeStars } = world.numbers;
  const perfect = world.band.isFull() && world.encores === world.tuning.band.encores;
  const fromFans = starsForFans(world);
  const stars: 1 | 2 | 3 | 4 = fromFans === 3 && perfect ? 4 : fromFans;
  const next = {
    1: `Two stars from ${twoStars} fans`,
    2: `Three stars from ${threeStars} fans`,
    3: 'Four stars with the whole band and no encores used',
    4: '',
  }[stars];
  return { stars, quote: world.level.quotes[stars], next };
}
