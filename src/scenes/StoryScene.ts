import Phaser from 'phaser';
import { RENDER, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { sfx } from '@/core/audio';
import { createScenery, type Scenery } from '@/core/scenery';
import { chapterOf, getLevel, nextLevel } from '@/levels/worlds';
import { playChapter, type StoryData } from '@/scenes/flow';
import {
  CAST,
  chapter,
  ENDING_COMMON,
  ENDING_WHOLE,
  ENDING_WITHHELD,
  PROLOGUE,
  type Chapter,
  type Line,
} from '@/story/story';
import { gameState } from '@/systems/GameState';
import { settings, usesTouch } from '@/systems/Settings';
import { button, h, mountScreen, svg } from '@/ui/dom';
import { portrait } from '@/ui/portraits';
import type { ThemeName } from '@/types';

/** Prologue, chapter openings with their briefing, closings, and the ending. */
export class StoryScene extends Phaser.Scene {
  private scenery!: Scenery;
  private lines: Line[] = [];
  private at = 0;
  private typing?: ReturnType<typeof setInterval>;
  private done!: () => void;
  private stage!: HTMLElement;
  private busy = false;

  constructor() {
    super(SCENES.STORY);
  }

  create(data: StoryData): void {
    const levelId = data.levelId ?? 'ch01';
    const ch = chapter(levelId);
    const theme: ThemeName =
      data.kind === 'prologue' ? 'rooftops' : (getLevel(levelId)?.theme ?? 'rooftops');
    this.at = 0;
    this.busy = false;
    this.cameras.main.setZoom(RENDER);
    this.scenery = createScenery(this, theme, resolveTheme(theme));
    sfx.playMusic(
      data.kind === 'ending'
        ? 'dawn'
        : data.kind === 'prologue'
          ? 'title'
          : resolveTheme(theme).music,
    );
    sfx.playAmbience(resolveTheme(theme).ambience);

    this.stage = h('div', { class: 'story-stage', 'aria-live': 'polite' });
    const root = h(
      'main',
      {
        class: 'story',
        onClick: (e: Event) => {
          if (!(e.target as HTMLElement).closest('button')) this.advance();
        },
      },
      this.stage,
      h(
        'div',
        { class: 'story-foot' },
        button('Skip', { onClick: () => this.skip(), class: 'btn btn-quiet', id: 'skip' }),
        button('Next', { onClick: () => this.advance(), class: 'btn', id: 'next' }),
      ),
    );
    mountScreen(this, root, {
      focus: '[data-id="next"]',
      onBack: () => this.skip(),
      onKey: (event) => {
        if (event.repeat || (event.key !== ' ' && event.key !== 'Enter')) return false;
        if ((document.activeElement as HTMLElement | null)?.matches('button:not([data-id="next"])'))
          return false;
        this.advance();
        return true;
      },
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => clearInterval(this.typing));

    switch (data.kind) {
      case 'prologue':
        this.play(PROLOGUE, () => playChapter(this, 'ch01'));
        break;
      case 'intro':
        if (!ch) this.scene.start(SCENES.GAME, { levelId });
        else this.titleCard(ch, () => this.play(ch.intro, () => this.briefing(ch)));
        break;
      case 'outro': {
        const next = nextLevel(levelId);
        this.play(ch?.outro ?? [], () => {
          if (next)
            this.scene.start(SCENES.STORY, { kind: 'intro', levelId: next.id } satisfies StoryData);
          else this.scene.start(SCENES.TITLE);
        });
        break;
      }
      case 'ending': {
        const tail = gameState.signals.has('choice:withheld') ? ENDING_WITHHELD : ENDING_WHOLE;
        this.play([...ENDING_COMMON, ...tail], () => this.credits());
      }
    }
  }

  override update(time: number, delta: number): void {
    this.scenery.update(time, delta);
    if (!settings.calm) this.cameras.main.scrollX += delta * 0.012;
  }

  /** Letterboxed chapter title that opens like a shutter. */
  private titleCard(ch: Chapter, then: () => void): void {
    this.busy = true;
    sfx.play('transition');
    this.stage.replaceChildren(
      h(
        'div',
        { class: 'card' },
        h('p', { class: 'card-number' }, `Chapter ${chapterOf(ch.id)}`),
        h('h1', null, ch.name),
        h('p', { class: 'card-place' }, ch.place),
      ),
    );
    this.done = then;
    const timer = this.time.delayedCall(
      settings.calm ? 1400 : 3000,
      () => this.done === then && this.release(then),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => timer.remove());
  }

  private release(then: () => void): void {
    this.busy = false;
    then();
  }

  private play(lines: Line[], done: () => void): void {
    this.lines = lines;
    this.at = 0;
    this.done = done;
    if (lines.length === 0) done();
    else this.show();
  }

  private show(): void {
    const line = this.lines[this.at];
    clearInterval(this.typing);
    this.typing = undefined;
    const text = h('p', { class: 'line-text', 'aria-hidden': 'true' }, line.text);
    const art = portrait(line.who);
    const right = line.who !== 'wren';
    this.stage.replaceChildren(
      h(
        'div',
        { class: `line${art ? (right ? ' line-right' : ' line-left') : ' line-narrator'}` },
        art ? h('div', { class: 'line-face' }, svg(art)) : null,
        h(
          'div',
          { class: 'line-body' },
          CAST[line.who] ? h('p', { class: 'line-who' }, CAST[line.who]) : null,
          text,
          h('p', { class: 'sr' }, line.text),
        ),
      ),
    );
    sfx.play('talk');
    if (settings.calm) return;
    // The full line is laid out from the start, so nothing reflows as it types.
    const shown = h('span', null);
    const rest = h('span', { class: 'untyped' }, line.text);
    text.replaceChildren(shown, rest);
    let count = 0;
    this.typing = setInterval(() => {
      count += 2;
      shown.textContent = line.text.slice(0, count);
      rest.textContent = line.text.slice(count);
      if (count >= line.text.length) {
        clearInterval(this.typing);
        this.typing = undefined;
      }
    }, 28);
  }

  private advance(): void {
    if (this.busy) {
      this.release(this.done);
      return;
    }
    if (this.typing !== undefined) {
      clearInterval(this.typing);
      this.typing = undefined;
      const text = this.stage.querySelector('.line-text');
      if (text) text.textContent = this.lines[this.at].text;
      return;
    }
    this.at += 1;
    if (this.at < this.lines.length) this.show();
    else this.done();
  }

  private skip(): void {
    clearInterval(this.typing);
    this.typing = undefined;
    if (this.busy) {
      this.release(this.done);
      if (this.lines.length === 0) return;
    }
    this.done();
  }

  /** The last page before play: what, why, and what is new. */
  private briefing(ch: Chapter): void {
    const touch = usesTouch();
    const start = () => {
      sfx.play('transition');
      this.scene.start(SCENES.GAME, { levelId: ch.id });
    };
    this.lines = [];
    const root = h(
      'main',
      { class: 'briefing' },
      h(
        'div',
        { class: 'briefing-page' },
        h(
          'header',
          null,
          h('span', { class: 'briefing-number', 'aria-hidden': 'true' }, String(chapterOf(ch.id))),
          h('h1', null, ch.name),
          h('p', null, ch.place),
        ),
        h('p', { class: 'briefing-text' }, ch.briefing),
        h(
          'div',
          { class: 'briefing-goal' },
          h('h2', null, 'Objective'),
          h('p', null, ch.objective),
        ),
        h(
          'div',
          { class: 'briefing-new' },
          h('h2', null, 'Remember'),
          h(
            'dl',
            { class: 'keys' },
            ...ch.learn.flatMap(([what, key, tap]) => [
              h('dt', null, what),
              h('dd', null, (touch ? tap : key) || ''),
            ]),
          ),
        ),
        h(
          'div',
          { class: 'row' },
          button('Begin chapter', { onClick: start, class: 'btn btn-main', id: 'begin' }),
          button('Chapters', {
            onClick: () => this.scene.start(SCENES.LEVEL_SELECT),
            class: 'btn btn-quiet',
            id: 'chapters',
          }),
        ),
      ),
    );
    const old = this.stage.closest<HTMLElement>('.story');
    if (old) old.hidden = true;
    mountScreen(this, root, { onBack: () => this.scene.start(SCENES.LEVEL_SELECT) });
  }

  private credits(): void {
    const old = this.stage.closest<HTMLElement>('.story');
    if (old) old.hidden = true;
    sfx.play('bell');
    const withheld = gameState.signals.has('choice:withheld');
    mountScreen(
      this,
      h(
        'main',
        { class: 'credits' },
        h(
          'div',
          { class: 'credits-roll' },
          h('h1', null, 'The night remembers'),
          h(
            'p',
            { class: 'credits-lede' },
            withheld
              ? 'You kept one echo back. The other ending is waiting at the bell.'
              : 'You played every echo, your own included.',
          ),
          h('p', null, `Final score ${gameState.score.toLocaleString('en')}`),
          h(
            'p',
            null,
            'The city of Graven, its people, the artwork and the music were made for this game. It has no DC Comics characters or artwork, and is not affiliated with or endorsed by DC.',
          ),
          h(
            'p',
            null,
            'Set in League Gothic and Spectral, both under the SIL Open Font Licence. Made with Phaser. Built on Decodify.',
          ),
          h(
            'div',
            { class: 'row' },
            button('Main menu', {
              onClick: () => this.scene.start(SCENES.TITLE),
              class: 'btn btn-main',
              id: 'title',
            }),
            button('Chapters', {
              onClick: () => this.scene.start(SCENES.LEVEL_SELECT),
              id: 'chapters',
            }),
          ),
        ),
      ),
      { onBack: () => this.scene.start(SCENES.TITLE) },
    );
  }
}
