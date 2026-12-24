import Phaser from 'phaser';
import { SCENES } from '@/config/game';
import { sfx } from '@/core/audio';
import { PUZZLES, type Puzzle } from '@/story/puzzles';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { button, h, mountScreen, svg } from '@/ui/dom';

interface PuzzleData {
  id: string;
  onSolved: () => void;
}
type Of<K extends Puzzle['kind']> = Extract<Puzzle, { kind: K }>;

/** Machines and deductions. The world is paused while one is open. */
export class PuzzleScene extends Phaser.Scene {
  private body!: HTMLElement;
  private note!: HTMLElement;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private closing = false;
  private onSolved!: () => void;

  constructor() {
    super(SCENES.PUZZLE);
  }

  create({ id, onSolved }: PuzzleData): void {
    const puzzle = PUZZLES[id];
    this.closing = false;
    this.onSolved = onSolved;
    if (!puzzle) {
      this.leave(true);
      return;
    }
    this.body = h('div', { class: `puzzle-body puzzle-${puzzle.kind}` });
    this.note = h('p', { class: 'puzzle-note', role: 'status' });
    switch (puzzle.kind) {
      case 'dials':
        this.dials(puzzle);
        break;
      case 'tones':
        this.tones(puzzle);
        break;
      case 'deduction':
        this.deduction(puzzle, 0);
        break;
      case 'order':
        this.order(puzzle);
        break;
      case 'choice':
        this.choice(puzzle);
        break;
    }
    mountScreen(
      this,
      h(
        'main',
        { class: 'puzzle', role: 'dialog', 'aria-modal': 'true', 'aria-label': puzzle.title },
        h(
          'div',
          { class: 'sheet sheet-wide' },
          h('h1', null, puzzle.title),
          h('p', null, puzzle.brief),
          this.body,
          this.note,
          h(
            'div',
            { class: 'row' },
            button('Step away', {
              onClick: () => this.leave(false),
              class: 'btn btn-quiet',
              id: 'leave',
            }),
          ),
        ),
      ),
      { mode: 'over', onBack: () => this.leave(false) },
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.timers.forEach((t) => clearTimeout(t));
      this.timers.clear();
    });
  }

  private after(ms: number, fn: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      fn();
    }, ms);
    this.timers.add(timer);
  }

  private say(text: string, bad = false): void {
    this.note.textContent = text;
    this.note.classList.toggle('bad', bad);
    if (bad) sfx.play('wrong');
  }

  private solved(text: string): void {
    if (this.closing) return;
    this.closing = true;
    this.say(text);
    sfx.play('complete');
    this.body.inert = true;
    this.after(1100, () => this.leave(true));
  }

  private leave(success: boolean): void {
    input.clearTransient();
    this.scene.resume(SCENES.GAME);
    this.scene.resume(SCENES.HUD);
    if (success) this.onSolved();
    this.scene.stop();
  }

  /* Match your wave to the hidden one. */
  private dials(p: Of<'dials'>): void {
    const value = [...p.start];
    const wave = ([pitch, strength, phase]: number[]) => {
      const pts: string[] = [];
      for (let x = 0; x <= 600; x += 5) {
        const a = Math.sin(
          (x / 600) * Math.PI * (2 + pitch * 1.1) + (phase / p.steps) * Math.PI * 2,
        );
        pts.push(`${x} ${(80 - a * (14 + strength * 6.5)).toFixed(1)}`);
      }
      return `M${pts.join('L')}`;
    };
    const scope =
      svg(`<svg viewBox="0 0 600 160" class="scope" role="img" aria-label="Two waves on an oscilloscope">
      <path d="${wave(p.target)}" class="wave-target"/><path d="${wave(value)}" class="wave-yours"/></svg>`);
    const yours = scope.querySelector('.wave-yours')!;
    const controls = p.labels.map((label, i) => {
      const id = `dial-${i}`;
      const dial = h('input', {
        type: 'range',
        id,
        min: 0,
        max: p.steps - 1,
        step: 1,
        value: value[i],
        onInput: () => {
          value[i] = Number(dial.value);
          yours.setAttribute('d', wave(value));
          sfx.playTone(value[i] % 4);
          const near = value.filter((v, k) => v === p.target[k]).length;
          if (near === value.length) this.solved('Signal locked. There is a voice underneath.');
          else
            this.say(
              value[i] === p.target[i]
                ? `${label} is right.`
                : `${label} is ${value[i] < p.target[i] ? 'too low' : 'too high'}.`,
            );
        },
      });
      return h('div', { class: 'dial' }, h('label', { for: id }, label), dial);
    });
    this.body.append(scope, ...controls);
  }

  /* Hear a sequence, play it back. */
  private tones(p: Of<'tones'>): void {
    let round = 0;
    let at = 0;
    let listening = false;
    const pads = ['First', 'Second', 'Third', 'Fourth'].map((name, i) =>
      h(
        'button',
        {
          type: 'button',
          class: `pad pad-${i}`,
          'data-tone': i,
          'aria-label': `${name} tone`,
          onClick: () => press(i),
        },
        String(i + 1),
      ),
    );
    const light = (i: number, ms = 280) => {
      sfx.playTone(i);
      pads[i].classList.add('lit');
      this.after(ms, () => pads[i].classList.remove('lit'));
    };
    const demo = () => {
      listening = false;
      at = 0;
      this.say(`Round ${round + 1} of ${p.rounds.length}. Listen.`);
      p.rounds[round].forEach((tone, i) => this.after(650 + i * 480, () => light(tone)));
      this.after(650 + p.rounds[round].length * 480, () => {
        listening = true;
        this.say('Your turn.');
      });
    };
    const press = (i: number) => {
      if (!listening || this.closing) return;
      light(i, 200);
      if (p.rounds[round][at] !== i) {
        listening = false;
        this.say('Not that one. Listen again.', true);
        this.after(900, demo);
        return;
      }
      at += 1;
      if (at < p.rounds[round].length) return;
      round += 1;
      listening = false;
      if (round === p.rounds.length) this.solved('The lock sings back, and opens.');
      else this.after(600, demo);
    };
    this.body.append(
      h('div', { class: 'pads' }, ...pads),
      button('Hear it again', {
        onClick: () => {
          if (listening) demo();
        },
        id: 'replay',
      }),
    );
    demo();
  }

  /* Answer from the evidence. */
  private deduction(p: Of<'deduction'>, index: number): void {
    const q = p.questions[index];
    this.say(p.questions.length > 1 ? `Question ${index + 1} of ${p.questions.length}` : '');
    this.body.replaceChildren(
      h('h2', null, q.ask),
      h(
        'div',
        { class: 'answers' },
        ...q.options.map((option, i) =>
          h(
            'button',
            {
              type: 'button',
              class: 'answer',
              'data-answer': i,
              onClick: (e: Event) => {
                if (this.closing) return;
                if (i !== q.answer) {
                  (e.currentTarget as HTMLButtonElement).classList.add('struck');
                  this.say(q.wrong, true);
                  return;
                }
                if (index + 1 === p.questions.length) {
                  this.solved('That is how it happened.');
                  return;
                }
                sfx.play('evidence');
                this.deduction(p, index + 1);
                this.body.querySelector<HTMLElement>('button')?.focus();
              },
            },
            option,
          ),
        ),
      ),
    );
  }

  /* Put the reels in order. */
  private order(p: Of<'order'>): void {
    const order = [...p.shuffled];
    let held: number | null = null;
    const draw = (focus?: number) => {
      this.body.replaceChildren(
        h(
          'ol',
          { class: 'reels' },
          ...order.map((item, i) =>
            h(
              'li',
              null,
              h(
                'button',
                {
                  type: 'button',
                  class: `reel${held === i ? ' held' : ''}`,
                  'data-reel': item,
                  'aria-pressed': String(held === i),
                  onClick: () => {
                    if (this.closing) return;
                    sfx.play('switch');
                    if (held === null) held = i;
                    else {
                      [order[held], order[i]] = [order[i], order[held]];
                      held = null;
                    }
                    this.say(held === null ? '' : 'Now choose the reel to swap it with.');
                    draw(i);
                  },
                },
                p.items[item],
              ),
            ),
          ),
        ),
        button('Play the reel', {
          onClick: () => {
            if (order.every((v, i) => v === i)) this.solved('It plays clean from end to end.');
            else this.say(p.wrong, true);
          },
          class: 'btn btn-main',
          id: 'check',
        }),
      );
      if (focus !== undefined) this.body.querySelectorAll<HTMLElement>('.reel')[focus]?.focus();
    };
    this.say('Choose two reels to swap them.');
    draw();
  }

  /* The last decision. Nothing here is wrong. */
  private choice(p: Of<'choice'>): void {
    this.body.append(
      ...p.options.map((option) =>
        h(
          'button',
          {
            type: 'button',
            class: 'answer answer-choice',
            'data-choice': option.id,
            onClick: () => {
              if (this.closing) return;
              gameState.signals.delete('choice:whole');
              gameState.signals.delete('choice:withheld');
              gameState.signals.add(`choice:${option.id}`);
              sfx.play('bell');
              this.solved('The bell begins to turn.');
            },
          },
          h('strong', null, option.label),
          h('span', null, option.note),
        ),
      ),
    );
  }
}
