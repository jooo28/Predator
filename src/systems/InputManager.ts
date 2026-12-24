/**
 * One global input abstraction: keyboard today, touch (and whatever you add)
 * behind the same intents.
 *
 * Game code never asks "is Space down?" — it asks for the *intent*:
 * `input.left`, `input.right`, `input.jumpHeld`, `input.consumeJump()`,
 * `input.consumeDash()`, `input.down`.
 *
 * It never calls `preventDefault()`: Phaser ignores events that were already
 * default-prevented, so page scrolling is stopped in CSS instead.
 */

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const DOWN_KEYS = ['ArrowDown', 'KeyS'];
const JUMP_KEYS = ['Space', 'KeyZ', 'KeyW', 'ArrowUp'];
const DASH_KEYS = ['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyK'];
const THROW_KEYS = ['KeyJ', 'KeyF', 'KeyC'];
const USE_KEYS = ['KeyE', 'KeyL'];
const SENSE_KEYS = ['KeyQ', 'KeyI'];

const CAPTURED = new Set([
  ...LEFT_KEYS,
  ...RIGHT_KEYS,
  ...DOWN_KEYS,
  ...JUMP_KEYS,
  ...DASH_KEYS,
  ...THROW_KEYS,
  ...USE_KEYS,
  ...SENSE_KEYS,
]);

export type TouchAction = 'left' | 'right' | 'jump' | 'dash' | 'down' | 'throw' | 'use' | 'sense';

class InputManager {
  private held = new Set<string>();
  private jumpQueued = false;
  private dashQueued = false;
  private throwQueued = false;
  private useQueued = false;
  private senseQueued = false;
  private touch: Record<TouchAction, boolean> = {
    left: false,
    right: false,
    jump: false,
    dash: false,
    down: false,
    throw: false,
    use: false,
    sense: false,
  };

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!CAPTURED.has(event.code) || event.repeat) return;
    this.held.add(event.code);
    if (JUMP_KEYS.includes(event.code)) this.jumpQueued = true;
    if (DASH_KEYS.includes(event.code)) this.dashQueued = true;
    if (THROW_KEYS.includes(event.code)) this.throwQueued = true;
    if (USE_KEYS.includes(event.code)) this.useQueued = true;
    if (SENSE_KEYS.includes(event.code)) this.senseQueued = true;
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (CAPTURED.has(event.code)) this.held.delete(event.code);
  };

  private onBlur = (): void => {
    this.held.clear();
    (Object.keys(this.touch) as TouchAction[]).forEach((key) => (this.touch[key] = false));
    this.clearTransient();
  };

  get left(): boolean {
    return this.touch.left || LEFT_KEYS.some((k) => this.held.has(k));
  }

  get right(): boolean {
    return this.touch.right || RIGHT_KEYS.some((k) => this.held.has(k));
  }

  /** Down: drop through one-way platforms. */
  get down(): boolean {
    return this.touch.down || DOWN_KEYS.some((k) => this.held.has(k));
  }

  /** True while a jump button is held — used for variable jump height. */
  get jumpHeld(): boolean {
    return this.touch.jump || JUMP_KEYS.some((k) => this.held.has(k));
  }

  /**
   * Returns true exactly once per jump press. The player calls this every
   * frame; the result feeds the jump buffer.
   */
  consumeJump(): boolean {
    if (!this.jumpQueued) return false;
    this.jumpQueued = false;
    return true;
  }

  /** Returns true exactly once per dash press. */
  consumeDash(): boolean {
    if (!this.dashQueued) return false;
    this.dashQueued = false;
    return true;
  }

  consumeThrow(): boolean {
    const queued = this.throwQueued;
    this.throwQueued = false;
    return queued;
  }

  consumeUse(): boolean {
    const queued = this.useQueued;
    this.useQueued = false;
    return queued;
  }

  consumeSense(): boolean {
    const queued = this.senseQueued;
    this.senseQueued = false;
    return queued;
  }

  /** Called by on-screen touch buttons. */
  setTouch(action: TouchAction, down: boolean): void {
    this.touch[action] = down;
    if (action === 'jump' && down) this.jumpQueued = true;
    if (action === 'dash' && down) this.dashQueued = true;
    if (action === 'throw' && down) this.throwQueued = true;
    if (action === 'use' && down) this.useQueued = true;
    if (action === 'sense' && down) this.senseQueued = true;
  }

  /** Drop transient state between levels so a held key does not leak. */
  clearTransient(): void {
    this.jumpQueued = false;
    this.dashQueued = false;
    this.throwQueued = false;
    this.useQueued = false;
    this.senseQueued = false;
  }

  destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}

export const input = new InputManager();
