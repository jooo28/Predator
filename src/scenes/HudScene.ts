import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { sfx } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { chapterOf, getLevel } from '@/levels/worlds';
import type { GameScene } from '@/scenes/GameScene';
import { chapter } from '@/story/story';
import { gameState } from '@/systems/GameState';
import { settings, usesTouch } from '@/systems/Settings';
import { h, svg, uiRoot } from '@/ui/dom';
import { portraitByName } from '@/ui/portraits';
import { TouchControls } from '@/ui/TouchControls';
import { formatTime } from '@/utils/rank';

const ICON = {
  pause:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3.4"/></svg>',
  sound:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4.5v14l-5-4.5H4z" fill="currentColor"/><path class="waves" d="M16 9q3 3 0 6M18.6 6.6q5.4 5.4 0 10.8" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
};

/** The in-game overlay. It only listens to the bus; it never drives the game. */
export class HudScene extends Phaser.Scene {
  private timer!: HTMLElement;
  private shownTime = '';
  private muted?: boolean;
  private refreshSound!: () => void;

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string; hint?: string }): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(levelId);
    const number = chapterOf(levelId);
    const touch = usesTouch();
    this.shownTime = '';
    this.muted = undefined;
    document.body.dataset.mode = 'play';

    const health = h('div', { class: 'hud-health', role: 'img' });
    const energy = h('i', null);
    const sense = h('div', { class: 'hud-sense', role: 'img', 'aria-label': 'Echo sense' }, energy);
    const evidence = h('b', null);
    const coins = h('b', null);
    const score = h('b', { class: 'hud-score' });
    this.timer = h('span', { class: 'hud-time' });
    const objective = h('p', { class: 'hud-objective' }, level?.hint ?? '');
    const exposure = h('i', null);
    const seen = h(
      'div',
      { class: 'hud-seen', hidden: true },
      h('span', null, 'Hidden'),
      h('div', null, exposure),
    );
    const bossName = h('span', null);
    const bossBar = h('i', null);
    const boss = h('div', { class: 'hud-boss', hidden: true }, bossName, h('div', null, bossBar));
    const prompt = h('p', { class: 'hud-prompt', hidden: true });
    const toast = h('p', { class: 'hud-toast', role: 'status' });
    const bark = h('div', { class: 'hud-bark', 'aria-live': 'polite' });
    const file = h('div', { class: 'hud-file', role: 'status' });

    const press = (label: string, icon: string, fn: () => void) =>
      h(
        'button',
        {
          type: 'button',
          class: 'hud-button',
          'aria-label': label,
          title: label,
          tabindex: -1,
          // Keep focus off the button, or Space would press it instead of jumping.
          onPointerdown: (e: Event) => e.preventDefault(),
          onClick: fn,
        },
        svg(icon),
      );
    const sound = press('Sound', ICON.sound, () => sfx.toggleMute());
    const pause = press('Pause', ICON.pause, () =>
      (this.scene.get(SCENES.GAME) as GameScene).pauseGame(),
    );

    const root = h(
      'div',
      { class: 'hud' },
      h('div', { class: 'hud-left' }, health, sense, objective),
      h(
        'div',
        { class: 'hud-right' },
        h(
          'dl',
          { class: 'hud-stats' },
          h('div', null, h('dt', null, 'Score'), h('dd', null, score)),
          h('div', null, h('dt', null, 'Evidence'), h('dd', null, evidence)),
          h('div', null, h('dt', null, 'Coins'), h('dd', null, coins)),
          h('div', null, h('dt', null, 'Time'), h('dd', null, this.timer)),
        ),
        h('div', { class: 'hud-buttons' }, sound, pause),
      ),
      seen,
      boss,
      prompt,
      toast,
      bark,
      file,
    );

    if (!gameState.checkpoint && gameState.deaths === 0) {
      root.append(
        h(
          'div',
          { class: 'hud-card', 'aria-hidden': 'true' },
          h('strong', null, level?.name ?? levelId),
          h(
            'span',
            null,
            number ? `Chapter ${number}, ${chapter(levelId)?.place ?? ''}` : 'Night Patrol',
          ),
        ),
      );
    }
    uiRoot().prepend(root);
    const controls = touch ? new TouchControls() : undefined;
    if (touch)
      root.append(
        h('p', { class: 'hud-rotate' }, 'Turn your screen sideways for a bigger picture'),
      );

    /* Track the canvas exactly, whatever the letterboxing. */
    const place = () => {
      const box = this.game.canvas.getBoundingClientRect();
      Object.assign(root.style, {
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
      });
      root.style.setProperty('--u', `${box.width / GAME.WIDTH}px`);
    };
    this.scale.refresh();
    place();
    const later = requestAnimationFrame(() => {
      this.scale.refresh();
      place();
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, place);
    window.addEventListener('resize', place);

    const drawHealth = () => {
      health.setAttribute('aria-label', `Health ${gameState.lives} of ${GAME.MAX_LIVES}`);
      health.replaceChildren(
        ...Array.from({ length: GAME.MAX_LIVES }, (_, i) =>
          h('i', { class: i < gameState.lives ? 'on' : '' }),
        ),
      );
      health.classList.toggle('low', gameState.lives <= 1);
    };
    const drawStats = () => {
      evidence.textContent = `${gameState.fragments}/${gameState.fragmentsTotal}`;
      coins.textContent = String(gameState.coins);
      score.textContent = gameState.score.toLocaleString('en');
    };
    this.refreshSound = () => {
      if (this.muted === sfx.isMuted) return;
      this.muted = sfx.isMuted;
      sound.classList.toggle('off', this.muted);
      sound.setAttribute('aria-pressed', String(!this.muted));
    };
    drawHealth();
    drawStats();
    this.refreshSound();

    const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
    const flash = (el: HTMLElement, ms: number) => {
      clearTimeout(timers.get(el));
      el.classList.add('show');
      timers.set(
        el,
        setTimeout(() => el.classList.remove('show'), ms),
      );
    };
    const say = (text: string) => {
      if (!text) return;
      toast.textContent = text;
      flash(toast, 2600 + text.length * 22);
    };

    const off = [
      bus.on('lives:changed', drawHealth),
      bus.on('coins:changed', drawStats),
      bus.on('fragments:changed', drawStats),
      bus.on('score:changed', drawStats),
      bus.on('sense:changed', ({ active, energy: left }) => {
        energy.style.transform = `scaleX(${left / 100})`;
        sense.classList.toggle('active', active);
      }),
      bus.on('exposure:changed', ({ value, hidden }) => {
        seen.hidden = !hidden && value === 0;
        seen.classList.toggle('danger', value > 0);
        (seen.firstChild as HTMLElement).textContent = value > 0 ? 'Spotted' : 'Hidden';
        exposure.style.transform = `scaleX(${value})`;
      }),
      bus.on('boss:changed', (state) => {
        boss.hidden = state === null;
        if (!state) return;
        bossName.textContent = state.name;
        bossBar.style.transform = `scaleX(${state.hp / state.max})`;
      }),
      bus.on('objective', ({ text }) => {
        objective.textContent = text;
      }),
      bus.on('prompt', ({ text }) => {
        prompt.hidden = text === '';
        prompt.replaceChildren(h('kbd', null, touch ? 'Use' : 'E'), text);
      }),
      bus.on('toast', ({ text }) => say(text)),
      bus.on('ai:status', ({ online }) => online && say('Odile is live tonight')),
      bus.on('bark', ({ who, text }) => {
        const art = portraitByName(who);
        bark.replaceChildren(
          ...(art ? [h('div', { class: 'hud-face' }, svg(art))] : []),
          h('div', null, h('strong', null, who), h('p', null, text)),
        );
        flash(bark, 2400 + text.length * 48);
        sfx.play('talk');
      }),
      bus.on('evidence:found', ({ title, text }) => {
        file.replaceChildren(h('strong', null, title), h('p', null, text));
        flash(file, 4200 + text.length * 40);
      }),
    ];

    const cover = (covered: boolean) => () => {
      controls?.setVisible(!covered);
      root.classList.toggle('covered', covered);
    };
    this.events.on(Phaser.Scenes.Events.PAUSE, cover(true));
    this.events.on(Phaser.Scenes.Events.RESUME, cover(false));
    root.classList.toggle('calm', settings.calm);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      cancelAnimationFrame(later);
      off.forEach((fn) => fn());
      timers.forEach((timer) => clearTimeout(timer));
      this.events.off(Phaser.Scenes.Events.PAUSE);
      this.events.off(Phaser.Scenes.Events.RESUME);
      this.scale.off(Phaser.Scale.Events.RESIZE, place);
      window.removeEventListener('resize', place);
      controls?.destroy();
      root.remove();
    });
  }

  override update(): void {
    // Tenths are enough to read, and spare the page a layout every frame.
    const time = formatTime(gameState.levelTimeMs).slice(0, -1);
    if (time !== this.shownTime) this.timer.textContent = this.shownTime = time;
    this.refreshSound();
  }
}
