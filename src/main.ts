import { sfx } from '@/core/audio';
import Phaser from 'phaser';
import './game.css';
// Side-effect import: registers every entity type a level may use.
import '@/content';

import { GAME, RENDER } from '@/config/game';
import { TUNING } from '@/config/physics';
import { BootScene, TitleScene } from '@/scenes/BootScene';
import { GameScene } from '@/scenes/GameScene';
import { HudScene } from '@/scenes/HudScene';
import { LevelSelectScene } from '@/scenes/LevelSelectScene';
import { PauseScene } from '@/scenes/PauseScene';
import { PuzzleScene } from '@/scenes/PuzzleScene';
import { ResultScene } from '@/scenes/ResultScene';
import { StoryScene } from '@/scenes/StoryScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME.WIDTH * RENDER,
  height: GAME.HEIGHT * RENDER,
  backgroundColor: '#05080d',
  banner: false,
  // All sound is synthesised in core/audio.ts.
  audio: { noAudio: true },
  // The art is textured layers with soft edges of its own, so multisampling
  // adds cost and nothing else. A few large layers fill most of the screen, so
  // sampling one texture per pixel beats batching many. Both help weak GPUs.
  render: { maxTextures: 1, antialiasGL: false },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: {
    default: 'arcade',
    // Set debug to true to see every collision body.
    arcade: { gravity: { x: 0, y: TUNING.gravity }, debug: false },
  },
  scene: [
    BootScene,
    TitleScene,
    StoryScene,
    LevelSelectScene,
    GameScene,
    HudScene,
    PuzzleScene,
    PauseScene,
    ResultScene,
  ],
});

declare global {
  interface Window {
    /** Exposed for Playwright and for poking at the game in devtools. */
    __PREDATOR__?: Phaser.Game;
  }
}

window.__PREDATOR__ = game;
// Lets the browser tests hear what is playing.
game.registry.set('sound', sfx);

export default game;
