import Phaser from 'phaser';
import { RENDER, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { sfx } from '@/core/audio';
import { createScenery, type Scenery } from '@/core/scenery';
import { chapterOf, getLevel, nextLevel } from '@/levels/worlds';
import { tellStory } from '@/scenes/flow';
import { gameState } from '@/systems/GameState';
import { button, h, mountScreen } from '@/ui/dom';
import { formatTime } from '@/utils/rank';
import type { Rank, RunResult } from '@/types';

const VERDICT: Record<Rank, string> = {
  S: 'Not a sound out of place.',
  A: 'Clean work.',
  B: 'You got the story. Not all of it.',
  C: 'You got out. That counts.',
};

export class ResultScene extends Phaser.Scene {
  private scenery!: Scenery;

  constructor() {
    super(SCENES.RESULT);
  }

  create(result: RunResult): void {
    const level = getLevel(result.levelId);
    const theme = resolveTheme(level?.theme);
    this.cameras.main.setZoom(RENDER);
    this.scenery = createScenery(this, level?.theme ?? 'rooftops', theme);
    sfx.playAmbience(theme.ambience);
    const won = result.outcome === 'complete';
    if (won) this.win(result, level?.name ?? '');
    else this.lose(result, level?.name ?? '');
  }

  override update(time: number, delta: number): void {
    this.scenery.update(time, delta);
  }

  private again(levelId: string): void {
    gameState.restartLevel();
    this.scene.start(SCENES.GAME, { levelId });
  }

  private win(r: RunResult, name: string): void {
    const number = chapterOf(r.levelId);
    const last = number > 0 && !nextLevel(r.levelId);
    const rank = r.rank ?? 'C';
    sfx.playMusic('dawn');
    const onward = () => {
      if (number === 0) this.scene.start(SCENES.LEVEL_SELECT);
      else tellStory(this, last ? 'ending' : 'outro', r.levelId);
    };
    mountScreen(
      this,
      h(
        'main',
        { class: 'result result-won' },
        h('div', { class: 'result-rank', 'aria-hidden': 'true' }, rank),
        h(
          'div',
          { class: 'result-body' },
          h('h1', null, number ? `${name}: complete` : 'Patrol complete'),
          h(
            'p',
            { class: 'result-verdict' },
            h('span', { class: 'sr' }, `Rank ${rank}. `),
            VERDICT[rank],
          ),
          h(
            'dl',
            { class: 'record' },
            h('dt', null, 'Score'),
            h('dd', null, r.score.toLocaleString('en')),
            h('dt', null, 'Time'),
            h('dd', null, formatTime(r.timeMs)),
            h('dt', null, 'Evidence'),
            h('dd', null, `${r.fragments} of ${r.fragmentsTotal}`),
            h('dt', null, 'Coins'),
            h('dd', null, String(r.coins)),
            h('dt', null, 'Falls'),
            h('dd', null, String(r.deaths)),
          ),
          h(
            'div',
            { class: 'row' },
            button(last ? 'See the ending' : 'Continue', {
              onClick: onward,
              class: 'btn btn-main',
              id: 'continue',
            }),
            button('Play again', { onClick: () => this.again(r.levelId), id: 'again' }),
            button('Chapters', {
              onClick: () => this.scene.start(SCENES.LEVEL_SELECT),
              class: 'btn btn-quiet',
              id: 'chapters',
            }),
          ),
        ),
      ),
      { onBack: () => this.scene.start(SCENES.LEVEL_SELECT) },
    );
  }

  private lose(r: RunResult, name: string): void {
    sfx.playMusic('lost');
    const lamp = gameState.checkpoint !== null;
    const retry = () => {
      gameState.retryFromCheckpoint();
      this.scene.start(SCENES.GAME, { levelId: r.levelId });
    };
    mountScreen(
      this,
      h(
        'main',
        { class: 'result result-lost' },
        h(
          'div',
          { class: 'result-body' },
          h('h1', null, 'The city goes quiet'),
          h(
            'p',
            { class: 'result-verdict' },
            lamp
              ? 'You fell in ' +
                  name +
                  '. Your last lamp is still burning. Returning to it costs a tenth of your score.'
              : 'You fell in ' + name + ' before you reached a lamp.',
          ),
          h(
            'dl',
            { class: 'record' },
            h('dt', null, 'Score'),
            h('dd', null, r.score.toLocaleString('en')),
            h('dt', null, 'Evidence'),
            h('dd', null, `${r.fragments} of ${r.fragmentsTotal}`),
          ),
          h(
            'div',
            { class: 'row' },
            button(lamp ? 'Return to the lamp' : 'Try again', {
              onClick: retry,
              class: 'btn btn-main',
              id: 'retry',
            }),
            lamp &&
              button('Restart chapter', { onClick: () => this.again(r.levelId), id: 'again' }),
            button('Main menu', {
              onClick: () => this.scene.start(SCENES.TITLE),
              class: 'btn btn-quiet',
              id: 'title',
            }),
          ),
        ),
      ),
      { onBack: () => this.scene.start(SCENES.TITLE) },
    );
  }
}
