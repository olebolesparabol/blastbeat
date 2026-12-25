import Phaser from 'phaser';
import type { GameEvent } from '../core/types';
import type { Note } from '../song/riffs';
import { stepSeconds } from '../core/Beat';
import type { World } from '../core/World';
import { Sfx, soundFor, type SoundName } from './Sfx';
import { SongPlayer } from './SongPlayer';

/** Everything you hear. Made once and shared by the scenes, because the instruments take a moment to build. */
export class GameAudio {
  private readonly player?: SongPlayer;
  private readonly sfx?: Sfx;

  constructor(game: Phaser.Game) {
    if (!(game.sound instanceof Phaser.Sound.WebAudioSoundManager)) return; // No audio on this machine.
    const { context, destination } = game.sound;
    this.player = new SongPlayer(context, destination);
    this.sfx = new Sfx(context, destination);
  }

  restart(): void {
    this.player?.restart();
  }

  update(world: World): void {
    this.player?.follow(world);
    this.player?.mixer.setVolume(world.tuning.music.volume);
  }

  silence(): void {
    this.player?.silence();
  }

  handle(events: readonly GameEvent[], world: World): void {
    // Five fans shooting together make one sound, not five.
    const sounds = new Set(events.map(soundFor).filter((name): name is SoundName => name !== null));
    sounds.forEach((name) => this.sfx?.play(name));
    if (events.some(({ type }) => type === 'won')) this.lastChord(world);
    if (events.some(({ type }) => type === 'scream')) this.bigNote({ instrument: 'scream', member: 'vocals' }, 10, world);
  }

  /** Everyone on the low D. The song has to end like it means it. */
  private lastChord(world: World): void {
    const chord: [Note['instrument'], Note['member'], number][] = [
      ['crash', 'drums', 0], ['kick', 'drums', 0], ['chord', 'lead', 38], ['bass', 'bass', 26],
      ['strings', 'keys', 50], ['strings', 'keys', 57], ['strings', 'keys', 62], ['strings', 'keys', 65],
    ];
    for (const [instrument, member, midi] of chord) this.bigNote({ instrument, member, midi }, 32, world);
  }

  private bigNote(note: Pick<Note, 'instrument' | 'member'> & { midi?: number }, steps: number, world: World): void {
    if (!this.player) return;
    const { context } = this.player;
    this.player.mixer.play({ midi: 0, ...note, steps }, context.currentTime, steps * stepSeconds(world.tuning.music.beatsPerMinute));
  }
}

const KEY = 'audio';
export function audioOf(scene: Phaser.Scene): GameAudio {
  if (!scene.registry.has(KEY)) scene.registry.set(KEY, new GameAudio(scene.game));
  return scene.registry.get(KEY) as GameAudio;
}
