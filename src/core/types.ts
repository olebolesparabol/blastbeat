/** The band. Drums are always there, and keys are a bonus. */
export type Member = 'drums' | 'rhythm' | 'bass' | 'lead' | 'vocals' | 'keys';

export interface Thing {
  id: number;
  x: number;
  y: number;
  radius: number;
}

export interface Moving extends Thing {
  /** Velocity: pixels per second. Positive vy is down the screen. */
  vx: number;
  vy: number;
}

/** What the band fires. */
export type Shot =
  | (Moving & { kind: 'bullet' | 'chop'; damage: number })
  /** `steps` is the beats left before it goes off, in sixteenth notes. */
  | (Moving & { kind: 'grenade'; damage: number; steps: number })
  | (Moving & { kind: 'homing'; damage: number });

/** What the enemies fire. */
export type Hazard = Moving &
  (
    | { kind: 'plink' | 'glowStick' | 'wave' | 'block' | 'snap' | 'toot' | 'brass' | 'blueNote' | 'star' | 'quote' | 'hollowStar' }
    | Bounce
    | Charm
  );

/** Bounces across the floor. `hop` is the speed it takes off with. */
export interface Bounce {
  kind: 'bounce';
  gravity: number;
  hop: number;
}

/** A bad review or a kiss. It follows you, makes someone stop playing, and can be shot down. */
export interface Charm {
  kind: 'page' | 'kiss';
  health: number;
  speed: number;
}

interface EnemyBase extends Thing {
  health: number;
  /** Called back by the boss. You have won them once, so they don't count again. */
  returning?: boolean;
}

export interface PopFan extends EnemyBase {
  kind: 'pop';
  /** The first ones only dance. */
  calm: boolean;
  /** The step of this bar where it shoots, or null if it doesn't. */
  shotStep: number | null;
  /** True just before it shoots, so the player can see it coming. */
  aiming: boolean;
  /** Which move of the dance comes next. */
  move: number;
  vx: number;
  vy: number;
  moveSeconds: number;
}

export interface Subwoofer extends EnemyBase {
  kind: 'sub';
  homeX: number;
  /** Steps since it was in place. */
  steps: number;
  /** How far the build-up has come, from 0 to 1. */
  charge: number;
}

export interface HypeMan extends EnemyBase {
  kind: 'hype';
  homeX: number;
  /** Where he hides, or null if there is nobody to hide behind. */
  hiding: { x: number; y: number } | null;
  seconds: number;
}

export interface Kitten extends EnemyBase {
  kind: 'kitten';
  calm: boolean;
  /** The line they swing around, and which way they swing first. */
  middleY: number;
  side: 1 | -1;
  shotStep: number | null;
  aiming: boolean;
}

export interface Bear extends EnemyBase {
  kind: 'bear';
  homeX: number;
  steps: number;
  /** How far back he has pulled the string, from 0 to 1. */
  charge: number;
  /** Steps since he let go. */
  plucked: number;
}

export interface Crooner extends EnemyBase {
  kind: 'crooner';
  homeX: number;
  seconds: number;
  singing: boolean;
}

export interface JazzPlayer extends EnemyBase {
  kind: 'jazz';
  homeX: number;
  homeY: number;
  seconds: number;
  barsLeft: number;
  /** The steps of this bar where it shoots. Never on the beat. */
  shotSteps: number[];
  /** True just before it shoots, so the player can see it coming. */
  aiming: boolean;
}

interface BossBase extends EnemyBase {
  maxHealth: number;
  seconds: number;
  /** Bars since it arrived. */
  bars: number;
}

export interface Dj extends BossBase {
  kind: 'dj';
  /** The height of the opening in the next wall, shown before it comes. */
  nextGap: number | null;
}

export interface Bandleader extends BossBase {
  kind: 'bandleader';
  /** While he admires himself, he is wide open. */
  mirror: boolean;
  /** The trumpet is out. */
  spraying: boolean;
  /** Where the next trumpets will come, shown before they do. */
  columns: number[];
  fromBelow: boolean;
}

export interface Reviewer extends BossBase {
  kind: 'reviewer';
  /** The lanes that the next stars will fill, shown before they come. */
  lanes: number[];
}

export type Boss = Dj | Bandleader | Reviewer;
export type Enemy = PopFan | Subwoofer | HypeMan | Kitten | Bear | Crooner | JazzPlayer | Boss;

/** A band member to catch: either new, or one who just fell off the stage. */
export interface Pickup extends Moving {
  member: Member;
  /** Where it would be without the storm. It swirls around this point. */
  middleX: number;
  middleY: number;
  fallen: boolean;
  secondsLeft: number;
}

/** What the player wants. The core never knows which device it came from. */
export interface PlayerInput {
  /** Keyboard direction, from -1 to 1 each. */
  moveX: number;
  moveY: number;
  /** Mouse or finger position, or null while the keyboard is in use. */
  target: { x: number; y: number } | null;
  /** True while the band should play, which is how you shoot. */
  play: boolean;
  scream: boolean;
}

/** Something that just happened. The core reports it, and others decide how it looks and sounds. */
export type GameEvent =
  | { type: 'joined'; member: Member }
  | { type: 'fellOff'; member: Member }
  | { type: 'leftBand'; member: Member }
  /** Someone on the stage was hit, right here. */
  | { type: 'hit'; x: number; y: number }
  /** The deck stopped a shot. */
  | { type: 'blocked'; x: number; y: number }
  | { type: 'muted'; member: Member; by: Charm['kind'] }
  /** The crooner is gone, and everyone comes to their senses. */
  | { type: 'sober' }
  | { type: 'encore' }
  | { type: 'boom'; x: number; y: number }
  | { type: 'solo' }
  | { type: 'scream' }
  | { type: 'enemyHit'; kind: Enemy['kind'] }
  /** A boss is losing his grip. `mood` goes from 2 to 4. */
  | { type: 'swayed'; kind: Boss['kind']; mood: number }
  | { type: 'converted'; enemy: Enemy }
  | { type: 'enemyShot'; kind: Hazard['kind'] }
  /** The first time in a level that this kind shows up. */
  | { type: 'introduced'; kind: Enemy['kind'] }
  | { type: 'says'; quote: string }
  | { type: 'section'; name: string; tip: string }
  | { type: 'won' }
  | { type: 'gameOver' };
