import type { Tuning } from '../tuning';

/** From, to, and the size of one step. */
type Range = readonly [from: number, to: number, step: number, label: string];

/** The same for every level. */
const LEVEL = {
  beatsPerMinute: [80, 260, 1, 'Tempo'],
  power: [0.25, 4, 0.05, 'Power of the band. Slow songs need more'],
  twoStars: [100, 5000, 50, 'Fans for two stars'],
  threeStars: [100, 5000, 50, 'Fans for three stars'],
} satisfies Record<string, Range>;

/** What the groups are called on the panel. */
export const TITLES: Record<keyof Tuning, string> = {
  stage: 'Stage',
  band: 'Band',
  drums: 'Drums',
  rhythm: 'Rhythm guitar',
  bass: 'Bass',
  lead: 'Lead guitar',
  vocals: 'Vocals',
  keys: 'Keyboards',
  crowd: 'All enemies',
  pop: 'K-pop fans',
  sub: 'Bass pusher (tank)',
  hype: 'Hype man',
  dj: 'The DJ (boss)',
  kitten: 'Kittens',
  bear: 'Bear with a double bass (tank)',
  crooner: 'Crooner',
  bandleader: 'Don Whiskers (boss)',
  jazz: 'Saxophone cats',
  reviewer: 'The critic (level 3)',
  festival: 'Level 1: the festival',
  jazzClub: 'Level 2: the jazz club',
  music: 'Music',
  effects: 'Effects',
};

/** Every number in tuning.json must have a slider. The compiler complains if one is missing. */
export const RANGES: { [Group in keyof Tuning]: { [Key in keyof Tuning[Group]]: Range } } = {
  stage: {
    speed: [200, 800, 10, 'Top speed'],
    hitSize: [0.2, 1.5, 0.05, 'Hit area, compared to the picture'],
    catchRadius: [0, 120, 5, 'How close to the stage to catch someone'],
    safeSeconds: [0, 5, 0.1, 'Safe seconds after a hit'],
  },
  band: {
    encores: [0, 9, 1, 'Encores (next game)'],
    catchSeconds: [0.5, 10, 0.1, 'Seconds to catch someone'],
    throwDistance: [50, 700, 10, 'How far they are thrown'],
    swirlSize: [0, 150, 5, 'How wildly the storm swirls them'],
    muteSeconds: [1, 20, 0.5, 'Seconds silenced by a kiss or a review'],
    barsBetweenOffers: [1, 16, 1, 'Bars between new chances'],
  },
  drums: { damage: [0, 5, 0.25, 'Damage'], speed: [300, 1100, 25, 'Bullet speed'] },
  rhythm: { damage: [0, 5, 0.25, 'Damage'], speed: [300, 1100, 25, 'Shot speed'], degrees: [0, 60, 1, 'How wide the spread is'] },
  bass: { damage: [0, 30, 1, 'Damage'], radius: [20, 200, 5, 'Blast size'], speed: [100, 900, 20, 'Throw speed'] },
  lead: {
    damage: [0, 20, 0.5, 'Damage per step'],
    chargeSeconds: [0.5, 15, 0.5, 'Seconds to charge'],
    beamSteps: [1, 32, 1, 'Length of the solo'],
    beamHalfHeight: [2, 60, 1, 'Width of the beam'],
  },
  vocals: { damage: [0, 40, 1, 'Damage'], chargeSeconds: [1, 40, 1, 'Seconds to charge'] },
  keys: { damage: [0, 10, 0.25, 'Damage'], speed: [150, 900, 10, 'Speed'] },
  crowd: { maxShots: [1, 40, 1, 'Most small shots at once'] },
  pop: {
    health: [1, 30, 1, 'Health'],
    moveDistance: [10, 120, 2, 'Size of a dance step'],
    bulletSpeed: [80, 600, 10, 'Bullet speed'],
    shotChance: [0, 1, 0.05, 'Chance to shoot, per fan and bar'],
    fans: [1, 20, 1, 'Fans won'],
  },
  sub: {
    health: [5, 200, 5, 'Health'],
    restBeats: [0, 12, 1, 'Beats of rest after each drop'],
    waveSpeed: [80, 600, 10, 'Shock wave speed'],
    fans: [1, 50, 1, 'Fans won'],
  },
  hype: {
    health: [1, 100, 1, 'Health'],
    hideDistance: [0, 150, 5, 'How far behind the crowd he hides'],
    fans: [1, 50, 1, 'Fans won'],
  },
  dj: {
    health: [50, 2500, 50, 'Health (next game)'],
    wallSpeed: [80, 600, 5, 'Speed of the wall'],
    gap: [150, 400, 5, 'Size of the opening'],
    stickSpeed: [80, 600, 10, 'Glow stick speed'],
    fans: [10, 1000, 10, 'Fans won'],
  },
  kitten: {
    health: [1, 40, 1, 'Health'],
    speed: [20, 250, 5, 'Walking speed'],
    snapSpeed: [80, 600, 5, 'Shot speed'],
    snapChance: [0, 1, 0.05, 'Chance to shoot, per kitten and bar'],
    fans: [1, 20, 1, 'Fans won'],
  },
  bear: {
    health: [5, 400, 5, 'Health'],
    restBeats: [0, 12, 1, 'Beats of rest after his notes'],
    noteSpeed: [60, 500, 10, 'Speed of the bouncing notes'],
    fans: [1, 50, 1, 'Fans won'],
  },
  crooner: {
    health: [5, 200, 5, 'Health'],
    kissSpeed: [40, 400, 10, 'Speed of a kiss'],
    kissHealth: [1, 40, 1, 'Health of a kiss'],
    fans: [1, 50, 1, 'Fans won'],
  },
  bandleader: {
    health: [50, 2500, 50, 'Health (next game)'],
    brassSpeed: [80, 800, 10, 'Speed of the brass section'],
    spraySpeed: [80, 600, 10, 'Speed of his own trumpet'],
    fans: [10, 1000, 10, 'Fans won'],
  },
  jazz: {
    health: [1, 100, 1, 'Health'],
    bulletSpeed: [80, 600, 10, 'Bullet speed'],
    shotsPerBar: [0, 10, 1, 'Shots per bar'],
    staysBars: [1, 16, 1, 'Bars before they leave'],
    fans: [1, 50, 1, 'Fans won'],
  },
  // Waiting for level 3.
  reviewer: {
    health: [50, 2500, 50, 'Health (next game)'],
    starSpeed: [100, 800, 10, 'Star speed'],
    pageSpeed: [50, 400, 10, 'Bad review speed'],
    pageHealth: [1, 40, 1, 'Bad review health'],
    spreadSpeed: [80, 600, 10, 'Quote speed'],
    fans: [10, 1000, 10, 'Fans won'],
  },
  festival: LEVEL,
  jazzClub: LEVEL,
  music: { volume: [0, 1, 0.05, 'Volume'] },
  effects: { shake: [0, 3, 0.1, 'Screen shake'] },
};
