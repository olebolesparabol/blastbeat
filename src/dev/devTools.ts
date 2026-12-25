import Phaser from 'phaser';
import { GameScene, newGame, TUNING } from '../scenes/GameScene';
import { levelOf, LEVELS } from '../levels';
import { foundBefore, sectionAt, startsOf, type LevelId } from '../levels/Level';
import { RANGES, TITLES } from './sliders';
import './devTools.css';

type Values = Record<string, Record<string, number>>;

/** The director's tools: F leaves a note about this very moment, and T shows the sliders. */
export function startDevTools(game: Phaser.Game): void {
  new DevTools(game);
}

class DevTools {
  private readonly toast = element('div', { className: 'dev-toast' });
  private readonly noteBox = element('form', { className: 'dev-note' });
  private readonly panel = element('div', { className: 'dev-panel' });
  private screenshot = '';
  /** The numbers as they are in tuning.json. */
  private saved = structuredClone(TUNING);

  constructor(private readonly game: Phaser.Game) {
    this.buildNoteBox();
    this.buildPanel();
    document.body.append(this.noteBox, this.panel, this.toast);
    window.addEventListener('keydown', (event) => this.onKey(event), { capture: true });
    // While the pointer is on the panel it doesn't steer the band, and typing doesn't either.
    for (const box of [this.noteBox, this.panel]) {
      for (const type of ['keydown', 'mousedown', 'touchstart']) {
        box.addEventListener(type, (event) => event.stopPropagation());
      }
    }
  }

  private get scene(): GameScene {
    return this.game.scene.getScene('Game') as GameScene;
  }

  private onKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const typing = event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement;
    if (event.key === 'Escape' && this.isOpen(this.noteBox)) this.closeNote();
    if (typing || event.repeat || this.isOpen(this.noteBox)) return;
    if (event.key.toLowerCase() === 'f' && this.game.scene.isActive('Game')) {
      event.preventDefault(); // Or the note would begin with an "f".
      this.openNote();
    }
    if (event.key.toLowerCase() === 't') this.panel.classList.toggle('open');
  }

  private isOpen = (box: HTMLElement): boolean => box.classList.contains('open');

  // Notes.

  private buildNoteBox(): void {
    this.noteBox.innerHTML = `
      <label for="dev-text">What about this moment?</label>
      <textarea id="dev-text" rows="3" placeholder="Unfair, epic, too long, what if…"></textarea>
      <div>
        <button value="works">👍 Works</button>
        <button value="does not work">👎 Doesn't work</button>
        <button value="idea">💡 Idea</button>
        <button type="button">Cancel</button>
      </div>`;
    this.noteBox.querySelector('button[type=button]')!.addEventListener('click', () => this.closeNote());
    this.noteBox.addEventListener('submit', (event) => {
      event.preventDefault();
      const verdict = (event.submitter as HTMLButtonElement | null)?.value ?? 'idea';
      void this.saveNote(verdict);
    });
  }

  private openNote(): void {
    this.game.renderer.snapshot((image) => {
      this.screenshot = (image as HTMLImageElement).src;
      this.scene.silence();
      this.scene.scene.pause();
      this.keyboard(false);
      this.noteBox.classList.add('open');
      this.text.value = '';
      this.text.focus();
    });
  }

  private closeNote(): void {
    this.noteBox.classList.remove('open');
    this.text.blur();
    this.keyboard(true);
    this.scene.scene.resume();
  }

  private async saveNote(verdict: string): Promise<void> {
    const { world, seed } = this.scene;
    const { section, barInSection } = sectionAt(world.level, Math.max(0, Math.floor(world.beat.position / 16)));
    const saved = await this.send('note', {
      verdict,
      text: this.text.value.trim(),
      when: { level: world.level.id, section: section.name, barInSection: barInSection + 1, bar: Math.floor(world.beat.position / 16) },
      band: world.band.members,
      muted: Object.keys(world.band.muted),
      encores: world.encores,
      fans: world.fans,
      enemies: count(world.enemies),
      hazards: count(world.hazards),
      stage: { x: Math.round(world.stage.x), y: Math.round(world.stage.y) },
      seed,
      tuning: world.tuning,
      screenshot: this.screenshot,
    });
    if (saved) this.closeNote();
  }

  private get text(): HTMLTextAreaElement {
    return this.noteBox.querySelector('textarea')!;
  }

  /** Phaser listens to the whole window and swallows Space and the arrows, so it has to look away while you type. */
  private keyboard(on: boolean): void {
    const manager = this.game.input.keyboard!;
    manager.enabled = on;
    manager.preventDefault = on;
    this.scene.input.keyboard!.resetKeys();
  }

  // Sliders.

  private buildPanel(): void {
    const head = element('div', { className: 'dev-head' });
    const save = element('button', { textContent: 'Save' });
    const undo = element('button', { textContent: 'Back to saved' });
    save.addEventListener('click', () => void this.saveTuning());
    undo.addEventListener('click', () => this.undo());
    head.append(save, undo);

    const jump = element('select');
    jump.append(element('option', { textContent: 'Jump to…', value: '' }));
    for (const level of LEVELS) {
      const group = element('optgroup', { label: level.name });
      startsOf(level).forEach((bar, i) => group.append(element('option', { textContent: level.sections[i].name, value: `${level.id} ${bar}` })));
      jump.append(group);
    }
    jump.addEventListener('change', () => {
      if (jump.value === '') return;
      const [id, start] = jump.value.split(' ');
      const level = levelOf(id as LevelId);
      const bar = Number(start);
      const members = [...new Set([...level.band, ...foundBefore(level, bar).filter((member) => member !== 'keys')])];
      for (const name of ['Menu', 'Pause', 'End']) this.game.scene.stop(name);
      this.game.scene.start('Game', newGame(level.id, { bar, members }));
      jump.value = '';
      jump.blur();
    });
    head.append(jump);
    this.panel.append(head);

    const values = TUNING as unknown as Values;
    for (const [group, ranges] of Object.entries(RANGES)) {
      const box = element('details');
      box.append(element('summary', { textContent: TITLES[group as keyof typeof TITLES] }));
      for (const [key, [min, max, step, label]] of Object.entries(ranges)) {
        const row = element('label');
        const number = element('output');
        const slider = element('input', { type: 'range', min: String(min), max: String(max), step: String(step) });
        slider.dataset.path = `${group}.${key}`;
        const show = () => {
          slider.value = String(values[group][key]);
          number.textContent = String(values[group][key]);
        };
        slider.addEventListener('input', () => {
          values[group][key] = Number(slider.value);
          show();
        });
        slider.addEventListener('change', () => slider.blur()); // Give the keys back to the game.
        slider.addEventListener('refresh', show);
        show();
        row.append(element('span', { textContent: label }), number, slider);
        box.append(row);
      }
      this.panel.append(box);
    }
  }

  private async saveTuning(): Promise<void> {
    if (await this.send('tuning', TUNING)) this.saved = structuredClone(TUNING);
  }

  private undo(): void {
    for (const [group, values] of Object.entries(this.saved)) Object.assign((TUNING as unknown as Values)[group], values);
    this.panel.querySelectorAll('input').forEach((slider) => slider.dispatchEvent(new Event('refresh')));
    this.say('Back to the saved numbers');
  }

  private async send(action: 'note' | 'tuning', body: unknown): Promise<boolean> {
    try {
      const response = await fetch(`/__playtest/${action}`, { method: 'POST', body: JSON.stringify(body) });
      if (!response.ok) throw new Error(await response.text());
      this.say(action === 'note' ? 'Note saved' : 'Saved in tuning.json');
      return true;
    } catch (error) {
      this.say(`Not saved: ${(error as Error).message}`);
      return false;
    }
  }

  private say(message: string): void {
    this.toast.textContent = message;
    this.toast.classList.add('open');
    setTimeout(() => this.toast.classList.remove('open'), 2500);
  }
}

function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  properties: Partial<HTMLElementTagNameMap[Tag]> = {},
): HTMLElementTagNameMap[Tag] {
  return Object.assign(document.createElement(tag), properties);
}

const count = (things: readonly { kind: string }[]): Record<string, number> =>
  things.reduce<Record<string, number>>((all, { kind }) => ({ ...all, [kind]: (all[kind] ?? 0) + 1 }), {});
