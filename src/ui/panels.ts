import { sfx } from '@/core/audio';
import { settings, usesTouch } from '@/systems/Settings';
import { button, h, openLayer } from '@/ui/dom';

function modal(title: string, ...content: HTMLElement[]): void {
  let close = () => {};
  const root = h(
    'div',
    { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h(
      'div',
      { class: 'sheet' },
      h('h2', null, title),
      ...content,
      h(
        'div',
        { class: 'row' },
        button('Done', { onClick: () => close(), class: 'btn btn-main', id: 'done' }),
      ),
    ),
  );
  close = openLayer(root, { onBack: () => close() });
}

function slider(
  label: string,
  id: string,
  get: () => number,
  set: (v: number) => void,
  preview = false,
): HTMLElement {
  const out = h('output', { for: id }, `${Math.round(get() * 100)}%`);
  const input = h('input', {
    type: 'range',
    id,
    min: 0,
    max: 100,
    step: 5,
    value: Math.round(get() * 100),
    onInput: () => {
      set(Number(input.value) / 100);
      out.textContent = `${input.value}%`;
    },
    onChange: () => preview && sfx.play('evidence'),
  });
  return h('div', { class: 'setting' }, h('label', { for: id }, label), input, out);
}

function toggle(
  label: string,
  note: string,
  id: string,
  get: () => boolean,
  set: (v: boolean) => void,
): HTMLElement {
  const input = h('input', {
    type: 'checkbox',
    id,
    checked: get(),
    onChange: () => {
      set(input.checked);
      sfx.play('switch');
    },
  });
  return h(
    'div',
    { class: 'setting setting-toggle' },
    h('label', { for: id }, label, h('small', null, note)),
    input,
  );
}

export function openSettings(): void {
  modal(
    'Settings',
    slider(
      'Music and ambience',
      'set-music',
      () => settings.musicVolume,
      (v) => settings.set({ musicVolume: v }),
    ),
    slider(
      'Sound effects',
      'set-sfx',
      () => settings.sfxVolume,
      (v) => settings.set({ sfxVolume: v }),
      true,
    ),
    toggle(
      'Screen shake',
      'Impacts jolt the camera',
      'set-shake',
      () => settings.screenShake,
      (v) => settings.set({ screenShake: v }),
    ),
    toggle(
      'Reduced motion',
      'No shake, fades or typed-out text',
      'set-calm',
      () => settings.reducedMotion,
      (v) => settings.set({ reducedMotion: v }),
    ),
  );
}

const CONTROLS: Array<[string, string, string]> = [
  ['Move', 'A and D, or arrows', 'Left, Right'],
  ['Jump, and again in the air', 'Space, W or Up', 'Jump'],
  ['Lunge through enemies, boards and beams', 'Shift, X or K', 'Lunge'],
  ['Throw a quill', 'J, F or C', 'Quill'],
  ['Grapple, use, solve', 'E or L', 'Use'],
  ['Echo sense', 'Q or I', 'Sense'],
  ['Drop through a ledge', 'S or Down', 'Drop'],
  ['Pause', 'Esc or P', 'Pause'],
  ['Restart the chapter', 'R', 'In the pause menu'],
  ['Mute everything', 'M', 'Sound'],
];

export function openControls(): void {
  const touch = usesTouch();
  modal(
    'Controls',
    h(
      'dl',
      { class: 'keys' },
      ...CONTROLS.flatMap(([what, keys, tap]) => [
        h('dt', null, what),
        h('dd', null, touch ? tap : keys),
      ]),
    ),
    h(
      'p',
      { class: 'fine' },
      'Echo sense finds evidence, exposes false walls, lights the dark and holds up ledges that are no longer there. It drains while it is on.',
    ),
  );
}
