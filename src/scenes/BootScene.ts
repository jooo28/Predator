import Phaser from 'phaser';
import { GAME, RENDER, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { PLAYER_SPEC } from '@/content/player';
import { registerAnimations } from '@/core/animations';
import { sfx } from '@/core/audio';
import { drawFigure, LOOKS } from '@/core/figure';
import { createScenery, type Scenery } from '@/core/scenery';
import { createGameTextures, makeTexture } from '@/core/textures';
import { chapterOf } from '@/levels/worlds';
import { continueGame, startNewGame } from '@/scenes/flow';
import { evidenceFor } from '@/story/story';
import { save } from '@/systems/SaveManager';
import { settings } from '@/systems/Settings';
import { button, confirmDialog, h, mountScreen } from '@/ui/dom';
import { openControls, openSettings } from '@/ui/panels';

/** The hackathon starter this game was built from. Shown on the title screen. */
const CREDIT = 'Built on DECODIFY for Decode December 2026';

/** Loads fonts, draws every texture, then hands over to the title. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    registerAnimations(this, PLAYER_SPEC);
    this.registry.set('evidence', evidenceFor);
    const fonts = [
      '400 20px "League Gothic"',
      '400 20px Spectral',
      'italic 400 20px Spectral',
      '600 20px Spectral',
    ];
    const loaded = Promise.all(fonts.map((font) => document.fonts.load(font)));
    // A slow font must never hold the game hostage.
    const patience = new Promise((resolve) => setTimeout(resolve, 2500));
    void Promise.race([loaded, patience])
      .catch(() => undefined)
      .then(() => {
        document.getElementById('loading')?.remove();
        this.scene.start(SCENES.TITLE);
      });
  }
}

let introduced = false;

export class TitleScene extends Phaser.Scene {
  private scenery!: Scenery;
  private scarf!: Phaser.GameObjects.Graphics;
  /** The hero's parts and where each belongs, so they can move together. */
  private hero: Array<{ part: Phaser.GameObjects.Components.Transform; y: number }> = [];

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    this.cameras.main.setZoom(RENDER);
    const theme = resolveTheme('rooftops');
    this.scenery = createScenery(this, 'rooftops', theme);
    this.drawHero();
    sfx.playMusic('title');
    sfx.playAmbience('rain');

    const progress = save.hasProgress;
    const { current, finished } = save.snapshot;
    const item = (label: string, id: string, onClick: () => void) =>
      h('li', null, button(label, { onClick, class: 'menu-item', id }));
    const first = !introduced && !settings.calm;
    introduced = true;

    const root = h(
      'main',
      { class: `title${first ? ' title-intro' : ''}` },
      h(
        'div',
        { class: 'title-lock' },
        // Hackathon rule R1: this name must stay on the title screen.
        h('p', { class: 'title-mark' }, 'DECODIFY'),
        h(
          'h1',
          null,
          h(
            'span',
            { class: 'title-name', 'aria-hidden': 'true' },
            ...[...GAME.TITLE].map((letter, i) => h('span', { style: `--i:${i}` }, letter)),
          ),
          h('span', { class: 'sr' }, `${GAME.TITLE}: `),
          h('span', { class: 'title-sub' }, GAME.SUBTITLE),
        ),
        h('p', { class: 'title-tag' }, GAME.TAGLINE.toUpperCase()),
      ),
      h(
        'nav',
        { class: 'title-menu', 'aria-label': 'Main menu' },
        h(
          'ul',
          null,
          progress && item(`Continue game`, 'continue', () => continueGame(this)),
          progress
            ? item('New game', 'new', () =>
                confirmDialog({
                  title: 'Start over?',
                  text: 'A new game erases your chapters, ranks and evidence. Your settings are kept.',
                  yes: 'Erase and start',
                  no: 'Keep my save',
                  onYes: () => startNewGame(this),
                }),
              )
            : item('Start game', 'start', () => startNewGame(this)),
          item('Chapters', 'chapters', () => this.scene.start(SCENES.LEVEL_SELECT)),
          item('Controls', 'controls', openControls),
          item('Settings', 'settings', openSettings),
        ),
        progress &&
          h(
            'p',
            { class: 'title-save' },
            finished ? 'Story complete' : `Chapter ${chapterOf(current)} in progress`,
          ),
      ),
      h('p', { class: 'title-credit' }, CREDIT),
    );

    mountScreen(this, root);
    // Any key or tap cuts the opening short.
    const settle = () => root.classList.remove('title-intro');
    if (first) {
      window.addEventListener('keydown', settle, { once: true });
      window.addEventListener('pointerdown', settle, { once: true });
      this.time.delayedCall(700, () => sfx.play('title'));
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', settle);
      window.removeEventListener('pointerdown', settle);
    });
  }

  private drawHero(): void {
    const cam = this.cameras.main;
    const x = cam.width / 2 + 262;
    const y = cam.height / 2 + 62;
    makeTexture(
      this,
      'title-hero',
      640,
      460,
      (ctx) => {
        // The parapet, then the figure on its corner, looking back over the city.
        ctx.fillStyle = '#04070c';
        ctx.beginPath();
        ctx.moveTo(70, 460);
        ctx.lineTo(84, 292);
        ctx.lineTo(62, 280);
        ctx.lineTo(62, 262);
        ctx.lineTo(640, 262);
        ctx.lineTo(640, 460);
        ctx.fill();
        ctx.fillStyle = '#6f86a6';
        ctx.fillRect(62, 261, 578, 1.6);
        ctx.translate(150, 148);
        ctx.scale(-3.6, 3.6);
        drawFigure(
          ctx,
          0,
          0,
          {
            lean: 0.16,
            legF: [0.62, -0.1],
            legB: [-0.3, -0.62],
            armF: [0.5, 1.0],
            armB: [-0.25, 0.1],
            coat: 0.9,
            hip: -1.5,
          },
          LOOKS.hero,
        );
      },
      1,
      2,
    );
    this.scarf = this.add
      .graphics({ x: x - 44, y: y - 27 })
      .setScrollFactor(0)
      .setDepth(20);
    const body = this.add
      .image(x + 130, y + 116, 'title-hero')
      .setScale(0.5)
      .setScrollFactor(0)
      .setDepth(21);
    // One turn of the scarf around the collar, over the coat.
    const collar = this.add
      .ellipse(x - 50, y - 27, 38, 15, 0xe8b23a)
      .setAngle(8)
      .setScrollFactor(0)
      .setDepth(22);
    this.hero = [this.scarf, body, collar].map((part) => ({ part, y: part.y }));
  }

  override update(time: number, delta: number): void {
    this.scenery.update(time, delta);
    if (!settings.calm) this.cameras.main.scrollX += delta * 0.006;
    // Held upright, the menu fills the lower half, so the hero stands above it.
    const lift = window.innerHeight > window.innerWidth ? 78 : 0;
    for (const { part, y } of this.hero) part.y = y - lift;
    const t = settings.calm ? 0 : time / 1000;
    const top: Phaser.Math.Vector2[] = [];
    const bottom: Phaser.Math.Vector2[] = [];
    for (let i = 0; i <= 44; i++) {
      const p = i / 44;
      const x = p * 330;
      const sway = Math.sin(p * 9 - t * 3.1) * 15 * p + Math.sin(p * 17 - t * 4.7) * 5 * p;
      const y = -p * 34 + sway;
      const width = 9 * (1 - p * 0.55) * (0.75 + 0.25 * Math.cos(p * 9 - t * 3.1));
      top.push(new Phaser.Math.Vector2(x, y - width));
      bottom.unshift(new Phaser.Math.Vector2(x, y + width));
    }
    this.scarf
      .clear()
      .fillStyle(0xe8b23a, 1)
      .fillPoints([...top, ...bottom], true)
      // Two faint outlines soften an edge the renderer would leave jagged.
      .lineStyle(1, 0xe8b23a, 0.55)
      .strokePoints([...top, ...bottom], true)
      .lineStyle(2, 0xe8b23a, 0.25)
      .strokePoints([...top, ...bottom], true);
  }
}
