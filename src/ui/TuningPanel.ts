import {
  resetTuning,
  saveTuningOverrides,
  TUNING,
  TUNING_KEYS,
  TUNING_META,
} from '@/config/physics';
import { bus } from '@/core/EventBus';
import { h, uiRoot } from '@/ui/dom';
import { clamp } from '@/utils/math';

/**
 * Live physics tuning. Toggle with the backtick key.
 * [ and ] choose a value, - and = change it, 0 resets everything.
 */
export class TuningPanel {
  private root = h('pre', { class: 'tuning', hidden: true });
  private index = 0;

  constructor() {
    uiRoot().append(this.root);
    window.addEventListener('keydown', this.onKey);
  }

  toggle(): void {
    this.root.hidden = !this.root.hidden;
    this.refresh();
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKey);
    this.root.remove();
  }

  private onKey = (event: KeyboardEvent): void => {
    if (this.root.hidden) return;
    const count = TUNING_KEYS.length;
    const key = TUNING_KEYS[this.index];
    if (event.code === 'BracketLeft') this.index = (this.index + count - 1) % count;
    else if (event.code === 'BracketRight') this.index = (this.index + 1) % count;
    else if (event.code === 'Minus' || event.code === 'Equal') {
      const { step, min, max } = TUNING_META[key];
      const next = clamp(TUNING[key] + (event.code === 'Equal' ? step : -step), min, max);
      TUNING[key] = step < 1 ? Math.round(next * 100) / 100 : Math.round(next);
      saveTuningOverrides();
      bus.emit('tuning:changed', { key, value: TUNING[key] });
    } else if (event.code === 'Digit0') {
      resetTuning();
      bus.emit('tuning:changed', { key: 'all', value: 0 });
    } else return;
    this.refresh();
  };

  private refresh(): void {
    const rows = TUNING_KEYS.map((key, i) => {
      const { label, step } = TUNING_META[key];
      const value = step < 1 ? TUNING[key].toFixed(2) : String(Math.round(TUNING[key]));
      return `${i === this.index ? '>' : ' '} ${label.padEnd(22)}${value.padStart(6)}`;
    });
    this.root.textContent = [
      'Physics tuning',
      '',
      ...rows,
      '',
      '[ ] select   - = adjust   0 reset   ` close',
    ].join('\n');
  }
}
