import Phaser from 'phaser';
import { generatePatrol } from '@/ai/sectorGenerator';
import { RENDER, SCENES } from '@/config/game';
import { resolveTheme, THEME_NAMES } from '@/config/theme';
import { sfx } from '@/core/audio';
import { createScenery, type Scenery } from '@/core/scenery';
import { CAMPAIGN, chapterOf, registerLevel } from '@/levels/worlds';
import { continueGame, playChapter } from '@/scenes/flow';
import { CHAPTERS, type Chapter } from '@/story/story';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { button, h, mountScreen, svg } from '@/ui/dom';
import { seededRandom } from '@/utils/math';
import { formatTime } from '@/utils/rank';

/** Graven at night: river, bridges and lit windows. Drawn once from a seed. */
function cityMap(): string {
  const rand = seededRandom(1961);
  const river = (x: number) => 330 + Math.sin(x / 150) * 58 + Math.sin(x / 61) * 12;
  let blocks = '';
  for (let gx = 0; gx < 34; gx++) {
    for (let gy = 0; gy < 21; gy++) {
      const x = gx * 30 + (gy % 2) * 7 + rand() * 4;
      const y = gy * 30 + rand() * 4;
      if (Math.abs(y + 11 - river(x)) < 46 || rand() < 0.1) continue;
      const harbour = Math.hypot(x - 1010, y - 330) < 180;
      if (harbour) continue;
      const w = 14 + rand() * 11;
      const d = 14 + rand() * 11;
      blocks += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}h${w.toFixed(0)}v${d.toFixed(0)}h-${w.toFixed(0)}z" fill="${rand() < 0.5 ? '#141d29' : '#101823'}"/>`;
      if (rand() < 0.3)
        blocks += `<path d="M${(x + 3 + rand() * 8).toFixed(0)} ${(y + 3 + rand() * 8).toFixed(0)}h3v3h-3z" fill="#e8b23a" opacity="${(0.25 + rand() * 0.5).toFixed(2)}"/>`;
    }
  }
  const bank = (o: number) =>
    Array.from({ length: 41 }, (_, i) => `${i * 25} ${(river(i * 25) + o).toFixed(0)}`);
  const bridges = [90, 215, 330, 450, 560, 675, 780]
    .map(
      (x) => `<path d="M${x} ${(river(x) - 44).toFixed(0)}v88" stroke="#2c3b4f" stroke-width="5"/>`,
    )
    .join('');
  return `<svg class="map-city" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
    <rect width="1000" height="620" fill="#0a1019"/>
    <path d="M${bank(-36).join('L')}L${bank(36).reverse().join('L')}Z" fill="#16273a"/>
    <circle cx="1010" cy="330" r="168" fill="#16273a"/>
    <path d="M${bank(-36).join('L')}" fill="none" stroke="#2c4560" stroke-width="1.5"/><path d="M${bank(36).join('L')}" fill="none" stroke="#2c4560" stroke-width="1.5"/>
    ${blocks}${bridges}</svg>`;
}

export class LevelSelectScene extends Phaser.Scene {
  private scenery!: Scenery;
  private detail!: HTMLElement;
  private root!: HTMLElement;
  private selected = 'ch01';

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    this.cameras.main.setZoom(RENDER);
    this.scenery = createScenery(this, 'rooftops', resolveTheme('rooftops'));
    sfx.playMusic('title');
    sfx.playAmbience('rain');
    this.selected = save.snapshot.current;

    this.detail = h('section', { class: 'dossier', 'aria-live': 'polite' });
    this.root = h('main', { class: 'chapters' });
    this.draw();
    mountScreen(this, this.root, {
      focus: `[data-id="${this.selected}"]`,
      onBack: () => this.scene.start(SCENES.TITLE),
      onKey: (event) => {
        if (event.repeat) return false;
        if (event.code === 'KeyU') {
          // Judges and testers: open every chapter at once.
          save.unlockAll(CAMPAIGN.map((level) => level.id));
          sfx.play('complete');
          this.draw();
          this.root.querySelector<HTMLElement>(`[data-id="${this.selected}"]`)?.focus();
          return true;
        }
        if (event.code === 'KeyG') {
          void this.patrol();
          return true;
        }
        return false;
      },
    });
  }

  override update(time: number, delta: number): void {
    this.scenery.update(time, delta);
  }

  private draw(): void {
    const cleared = (c: Chapter) => save.bestFor(c.id) !== undefined;
    const done = CHAPTERS.filter(cleared).length;
    const nodes = CHAPTERS.map((c, i) => {
      const open = save.isUnlocked(c.id);
      const state = cleared(c) ? 'done' : open ? 'open' : 'locked';
      const status = state === 'done' ? 'complete' : state === 'open' ? 'open' : 'locked';
      return h(
        'button',
        {
          type: 'button',
          class: `node node-${state}`,
          'data-id': c.id,
          style: `left:${c.map[0]}%;top:${c.map[1]}%`,
          'aria-label': `Chapter ${i + 1}, ${open ? c.name : 'unknown'}, ${status}`,
          onFocus: () => this.select(c.id),
          onClick: () => this.select(c.id),
        },
        String(i + 1),
      );
    });
    const points = CHAPTERS.map((c) => c.map);
    const trail = points
      .slice(1)
      .map((p, i) => {
        const [a, b] = points[i];
        const lit = save.isUnlocked(CHAPTERS[i + 1].id);
        return `<path d="M${a * 10} ${b * 6.2}Q${(a + p[0]) * 5 + (b - p[1]) * 1.2} ${(b + p[1]) * 3.1 + (p[0] - a) * 1.2} ${p[0] * 10} ${p[1] * 6.2}" class="${lit ? 'trail-lit' : 'trail'}"/>`;
      })
      .join('');
    this.root.replaceChildren(
      h(
        'header',
        { class: 'chapters-head' },
        h('h1', null, 'Chapters'),
        h('p', null, `${done} of ${CHAPTERS.length} complete`),
        button('Main menu', {
          onClick: () => this.scene.start(SCENES.TITLE),
          class: 'btn btn-quiet',
          id: 'back',
        }),
      ),
      h(
        'div',
        { class: 'map' },
        svg(cityMap()),
        svg(
          `<svg class="map-trail" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">${trail}</svg>`,
        ),
        ...nodes,
      ),
      this.detail,
    );
    this.select(this.selected, true);
  }

  private select(id: string, force = false): void {
    if (!force && id === this.selected && this.detail.childElementCount > 0) return;
    if (!force) sfx.play('select');
    this.selected = id;
    this.root
      .querySelectorAll('.node')
      .forEach((n) => n.toggleAttribute('data-current', (n as HTMLElement).dataset.id === id));
    const c = CHAPTERS.find((entry) => entry.id === id)!;
    const number = chapterOf(id);
    const best = save.bestFor(id);
    const open = save.isUnlocked(id);
    const { run, current } = save.snapshot;
    const resume = run !== null && run.levelId === id && current === id;

    if (!open) {
      this.detail.replaceChildren(
        h('h2', null, 'Not yet'),
        h('p', { class: 'dossier-place' }, `Chapter ${number}`),
        h('p', null, `Finish chapter ${number - 1} to follow the signal here.`),
      );
    } else {
      this.detail.replaceChildren(
        h('h2', null, c.name),
        h('p', { class: 'dossier-place' }, `Chapter ${number}, ${c.place}`),
        h('p', null, c.briefing),
        best
          ? h(
              'dl',
              { class: 'record' },
              h('dt', null, 'Rank'),
              h('dd', { class: `rank rank-${best.rank ?? 'C'}` }, best.rank ?? 'C'),
              h('dt', null, 'Evidence'),
              h('dd', null, `${best.fragments ?? 0} of 3`),
              h('dt', null, 'Best time'),
              h('dd', null, best.timeMs === undefined ? 'None' : formatTime(best.timeMs)),
              h('dt', null, 'Best score'),
              h('dd', null, best.score.toLocaleString('en')),
            )
          : h('p', { class: 'dossier-status' }, resume ? 'In progress' : 'Not played yet'),
        h(
          'div',
          { class: 'row' },
          resume &&
            button('Resume', {
              onClick: () => continueGame(this),
              class: 'btn btn-main',
              id: 'resume',
            }),
          button(best ? 'Play again' : resume ? 'Start over' : 'Play chapter', {
            onClick: () => playChapter(this, id),
            class: resume ? 'btn' : 'btn btn-main',
            id: 'play',
          }),
        ),
      );
    }
    this.detail.append(
      h(
        'div',
        { class: 'patrol' },
        h('p', null, 'Night Patrol builds a new street every time. It does not affect the story.'),
        button('Start a patrol', {
          onClick: () => void this.patrol(),
          class: 'btn btn-quiet',
          id: 'patrol',
        }),
      ),
    );
  }

  private loading = false;

  private async patrol(): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    const theme = THEME_NAMES[Math.floor(Math.random() * THEME_NAMES.length)];
    const { level } = await generatePatrol(theme);
    this.loading = false;
    if (!this.scene.isActive()) return;
    registerLevel(level);
    gameState.startRun(level.id);
    this.scene.start(SCENES.GAME, { levelId: level.id });
  }
}
