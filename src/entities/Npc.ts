import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface NpcOptions {
  name: string;
  lines: string[];
  texture?: string;
}

/** Someone to talk to: a person, or one of Odile's call boxes. */
export class Npc extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;
  readonly npcName: string;
  private lines: string[];
  private lineIndex = 0;
  private nextTalkAt = 0;

  constructor(scene: GameScene, x: number, y: number, options: NpcOptions) {
    super(scene, x, y + (scene.level?.tileSize ?? GAME.TILE_SIZE) / 2, options.texture ?? TEX.npc);
    this.setOrigin(0.5, 1).setScale(SCALE).setDepth(DEPTH.npcs);
    this.npcName = options.name;
    this.lines = options.lines.length > 0 ? options.lines : ['...'];
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(60, 60);
    scene.groups.npcs.add(this);
  }

  /** Replace the dialogue and start again (used by the optional AI track). */
  setLines(lines: string[]): void {
    if (lines.length === 0) return;
    this.lines = lines;
    this.lineIndex = 0;
  }

  /** Say the next line. Ignored while the last one is still up. */
  talk(time: number): void {
    if (time < this.nextTalkAt || this.lineIndex >= this.lines.length) return;
    const text = this.lines[this.lineIndex++];
    this.nextTalkAt = time + 1600 + text.length * 34;
    bus.emit('bark', { who: this.npcName, text });
  }
}
