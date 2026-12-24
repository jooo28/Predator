import type Phaser from 'phaser';
import { sfx } from '@/core/audio';

/**
 * Menus, dialogue and the HUD are real HTML laid over the canvas: text stays
 * sharp at any size, screen readers can read it, and buttons are buttons.
 */

type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown> & { class?: string };

function apply(el: Element, props: Props | null, children: Child[]): void {
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    } else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children) if (child || child === '') el.append(child);
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props | null = null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  apply(el, props, children);
  return el;
}

/** Parse trusted, author-written SVG markup. Never pass user or AI text here. */
export function svg(markup: string): SVGElement {
  const holder = document.createElement('template');
  holder.innerHTML = markup.trim();
  return holder.content.firstElementChild as SVGElement;
}

export interface ButtonOptions {
  onClick: () => void;
  class?: string;
  disabled?: boolean;
  id?: string;
}

export function button(
  label: Child,
  { onClick, class: cls = 'btn', disabled, id }: ButtonOptions,
): HTMLButtonElement {
  return h(
    'button',
    {
      type: 'button',
      class: cls,
      disabled,
      'data-id': id,
      onClick: () => {
        sfx.play('confirm');
        onClick();
      },
      onFocus: () => sfx.play('select'),
    },
    label,
  );
}

interface Layer {
  root: HTMLElement;
  onBack?: () => void;
  onKey?: (event: KeyboardEvent) => boolean | void;
}

/** Open screens, top last. Only the top one hears the keyboard. */
const layers: Layer[] = [];

const FOCUSABLE = 'button:not([disabled]), input, [tabindex="0"]';

function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.offsetParent !== null || el.getClientRects().length > 0,
  );
}

/** Move focus to whatever lies in the direction of the arrow. */
function step(root: HTMLElement, dx: number, dy: number): void {
  const items = focusables(root);
  const from = document.activeElement as HTMLElement | null;
  if (!from || !items.includes(from)) {
    items[0]?.focus();
    return;
  }
  const a = from.getBoundingClientRect();
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;
  let best: HTMLElement | null = null;
  let bestCost = Infinity;
  for (const el of items) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    const along = (b.left + b.width / 2 - ax) * dx + (b.top + b.height / 2 - ay) * dy;
    if (along < 4) continue;
    const across =
      Math.abs((b.left + b.width / 2 - ax) * dy) + Math.abs((b.top + b.height / 2 - ay) * dx);
    const cost = along + across * 1.6;
    if (cost < bestCost) [best, bestCost] = [el, cost];
  }
  best?.focus();
}

function onKeyDown(event: KeyboardEvent): void {
  const top = layers[layers.length - 1];
  if (!top) return;
  if (event.key === 'Tab') {
    const items = focusables(top.root);
    if (items.length === 0) return;
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = event.shiftKey
      ? at <= 0
        ? items.length - 1
        : at - 1
      : at === items.length - 1
        ? 0
        : at + 1;
    items[next].focus();
    event.preventDefault();
    return;
  }
  if (top.onKey?.(event)) {
    event.preventDefault();
    return;
  }
  if (event.key === 'Escape' && top.onBack && !event.repeat) {
    // Deferred so a scene resumed by this press does not hear it as well.
    const back = top.onBack;
    setTimeout(back, 0);
    return;
  }
  const slider = (event.target as HTMLElement | null)?.matches?.('input[type="range"]');
  const dirs: Record<string, [number, number]> = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  };
  const dir = dirs[event.key];
  if (!dir || (slider && dir[0] !== 0)) return;
  step(top.root, ...dir);
  event.preventDefault();
}

if (typeof window !== 'undefined') window.addEventListener('keydown', onKeyDown);

export function uiRoot(): HTMLElement {
  return document.getElementById('ui')!;
}

/** Add a layer above everything else. Returns a function that removes it. */
export function openLayer(
  root: HTMLElement,
  options: Omit<Layer, 'root'> & { focus?: string | false } = {},
): () => void {
  const layer: Layer = { root, onBack: options.onBack, onKey: options.onKey };
  const returnTo = document.activeElement as HTMLElement | null;
  const below = layers[layers.length - 1];
  if (below) below.root.inert = true;
  uiRoot().append(root);
  layers.push(layer);
  if (options.focus !== false) {
    (options.focus ? root.querySelector<HTMLElement>(options.focus) : focusables(root)[0])?.focus({
      preventScroll: true,
    });
  }
  let open = true;
  return () => {
    if (!open) return;
    open = false;
    const at = layers.indexOf(layer);
    if (at >= 0) layers.splice(at, 1);
    root.remove();
    const top = layers[layers.length - 1];
    if (top) top.root.inert = false;
    if (top && returnTo?.isConnected) returnTo.focus({ preventScroll: true });
  };
}

/** Mount a full screen for the life of a Phaser scene. */
export function mountScreen(
  scene: Phaser.Scene,
  root: HTMLElement,
  options: Parameters<typeof openLayer>[1] & { mode?: 'menu' | 'over' } = {},
): void {
  // Menus let the backdrop fill the window; play keeps the exact 16:9 frame.
  if (options.mode !== 'over') document.body.dataset.mode = 'menu';
  const close = openLayer(root, options);
  scene.events.once('shutdown', close);
}

export interface ConfirmOptions {
  title: string;
  text: string;
  yes: string;
  no: string;
  onYes: () => void;
}

export function confirmDialog({ title, text, yes, no, onYes }: ConfirmOptions): void {
  let close = () => {};
  const root = h(
    'div',
    { class: 'modal', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': title },
    h(
      'div',
      { class: 'sheet sheet-small' },
      h('h2', null, title),
      h('p', null, text),
      h(
        'div',
        { class: 'row' },
        button(no, { onClick: () => close(), class: 'btn btn-main', id: 'cancel' }),
        button(yes, {
          onClick: () => {
            close();
            onYes();
          },
          class: 'btn btn-danger',
          id: 'confirm',
        }),
      ),
    ),
  );
  close = openLayer(root, { onBack: () => close() });
}
