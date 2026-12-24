import { input, type TouchAction } from '@/systems/InputManager';
import { h, svg, uiRoot } from '@/ui/dom';

const ARROW = (d: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Thumb controls, sized in CSS pixels so they stay usable at any canvas scale. */
export class TouchControls {
  private root: HTMLElement;
  private releases: Array<() => void> = [];

  constructor() {
    this.root = h(
      'div',
      { class: 'touch', role: 'group', 'aria-label': 'Touch controls' },
      h(
        'div',
        { class: 'touch-move' },
        this.hold('left', 'Left', ARROW('M15 5 8 12l7 7')),
        this.hold('right', 'Right', ARROW('m9 5 7 7-7 7')),
        this.hold('down', 'Drop'),
      ),
      h(
        'div',
        { class: 'touch-act' },
        this.hold('sense', 'Sense'),
        this.hold('use', 'Use'),
        this.hold('throw', 'Quill'),
        this.hold('dash', 'Lunge'),
        this.hold('jump', 'Jump'),
      ),
    );
    uiRoot().append(this.root);
    window.addEventListener('blur', this.releaseAll);
  }

  private hold(action: TouchAction, label: string, icon?: string): HTMLButtonElement {
    const button = h(
      'button',
      { type: 'button', tabindex: -1, 'data-action': action, 'aria-label': label },
      icon ? svg(icon) : label,
    );
    let pointer: number | undefined;
    const release = () => {
      if (pointer === undefined) return;
      const id = pointer;
      pointer = undefined;
      input.setTouch(action, false);
      button.classList.remove('held');
      if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    };
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || pointer !== undefined) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      pointer = event.pointerId;
      input.setTouch(action, true);
      button.classList.add('held');
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      button.addEventListener(name, (event) => {
        if (event.pointerId === pointer) release();
      });
    }
    button.addEventListener('contextmenu', (event) => event.preventDefault());
    this.releases.push(release);
    return button;
  }

  private releaseAll = (): void => this.releases.forEach((release) => release());

  setVisible(visible: boolean): void {
    if (!visible) this.releaseAll();
    this.root.hidden = !visible;
  }

  destroy(): void {
    this.releaseAll();
    window.removeEventListener('blur', this.releaseAll);
    this.root.remove();
  }
}
