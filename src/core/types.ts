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

/** What the enemies fire. A `page` is a bad review: it follows you, mutes a member, and can be shot down. */
export type Hazard = Moving &
  ({ kind: 'plink' | 'glowStick' | 'wave' | 'block' | 'blueNote' | 'star' | 'quote' } | { kind: 'hollowStar' } | { kind: 'page'; health: number });

interface EnemyBase extends Thing {
  health: number;
}

export interface PopFan extends EnemyBase {
  kind: 'pop';
  /** The first ones only dance. */
  calm: boolean;
  /** Called back by the DJ. You have won them once, so they don't count again. */
  returning: boolean;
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

export interface Reviewer extends BossBase {
  kind: 'reviewer';
  /** The lanes that the next stars will fill, shown before they come. */
  lanes: number[];
}

export type Boss = Dj | Reviewer;
export type Enemy = PopFan | Subwoofer | HypeMan | JazzPlayer | Boss;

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
  | { type: 'muted'; member: Member }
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
  | { type: 'section'; name: string }
  | { type: 'won' }
  | { type: 'gameOver' };
