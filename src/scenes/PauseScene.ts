import Phaser from 'phaser';
import { SCENES } from '@/config/game';
import { sfx } from '@/core/audio';
import { chapterOf, getLevel } from '@/levels/worlds';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { button, confirmDialog, h, mountScreen } from '@/ui/dom';
import { openControls, openSettings } from '@/ui/panels';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PAUSE);
  }

  create({ levelId }: { levelId: string }): void {
    sfx.setPaused(true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => sfx.setPaused(false));
    const level = getLevel(levelId);
    const campaign = chapterOf(levelId) > 0;
    const leave = (key: string) => {
      this.scene.stop(SCENES.HUD);
      this.scene.stop(SCENES.GAME);
      this.scene.start(key);
    };
    const resume = () => {
      input.clearTransient();
      this.scene.resume(SCENES.GAME);
      this.scene.resume(SCENES.HUD);
      this.scene.stop();
    };
    const restart = () =>
      confirmDialog({
        title: 'Restart the chapter?',
        text: 'You go back to the beginning of this chapter and lose its lamps and evidence.',
        yes: 'Restart chapter',
        no: 'Keep playing',
        onYes: () => {
          resume();
          (this.scene.get(SCENES.GAME) as GameScene).restartChapter();
        },
      });
    const item = (label: string, id: string, onClick: () => void) =>
      h('li', null, button(label, { onClick, class: 'menu-item', id }));

    mountScreen(
      this,
      h(
        'main',
        { class: 'pause', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused' },
        h(
          'div',
          { class: 'pause-panel' },
          h('h1', null, 'Paused'),
          h('p', { class: 'pause-goal' }, level?.hint ?? ''),
          h(
            'ul',
            null,
            item('Resume', 'resume', resume),
            item('Restart chapter', 'restart', restart),
            item('Controls', 'controls', openControls),
            item('Settings', 'settings', openSettings),
            item('Chapters', 'chapters', () => leave(SCENES.LEVEL_SELECT)),
            item('Main menu', 'title', () => leave(SCENES.TITLE)),
          ),
          h(
            'p',
            { class: 'fine' },
            campaign
              ? gameState.checkpoint
                ? 'Saved at your last lamp.'
                : 'Light a lamp to save your place in this chapter.'
              : 'Night Patrols are not saved.',
          ),
        ),
      ),
      {
        mode: 'over',
        onBack: resume,
        onKey: (e) => {
          if (e.code !== 'KeyP' || e.repeat) return false;
          setTimeout(resume, 0);
          return true;
        },
      },
    );
  }
}
