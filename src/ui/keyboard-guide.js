const CONTROLS = [
  {
    keys: [
      { label: '←', key: 'ArrowLeft', code: 'ArrowLeft' },
      { label: '→', key: 'ArrowRight', code: 'ArrowRight' },
    ],
    action: 'Translate x',
  },
  {
    keys: [
      { label: '↑', key: 'ArrowUp', code: 'ArrowUp' },
      { label: '↓', key: 'ArrowDown', code: 'ArrowDown' },
    ],
    action: 'Rotate xy',
  },
  {
    keys: [
      { label: 'A', key: 'a', code: 'KeyA' },
      { label: 'D', key: 'd', code: 'KeyD' },
    ],
    action: 'Translate w',
  },
  {
    keys: [
      { label: 'W', key: 'w', code: 'KeyW' },
      { label: 'S', key: 's', code: 'KeyS' },
    ],
    action: 'Translate z',
  },
  {
    keys: [
      { label: 'Q', key: 'q', code: 'KeyQ' },
      { label: 'E', key: 'e', code: 'KeyE' },
    ],
    action: 'Rotate xz',
  },
  { keys: [{ label: 'C', key: 'c', code: 'KeyC' }], action: 'Hold' },
  { keys: [{ label: 'SPACE', key: ' ', code: 'Space' }], action: 'Hard drop' },
  { keys: [{ label: 'R', key: 'r', code: 'KeyR' }], action: 'Restart' },
];

export function createKeyboardGuide() {
  const section = document.createElement('aside');
  section.className = 'keyboard-guide';
  section.setAttribute('aria-labelledby', 'keyboard-guide-heading');

  const heading = document.createElement('h2');
  heading.id = 'keyboard-guide-heading';
  heading.className = 'section-heading';
  heading.textContent = 'Controls';

  const list = document.createElement('ul');
  list.className = 'keyboard-guide-list';

  for (const control of CONTROLS) {
    const item = document.createElement('li');
    item.className = 'keyboard-guide-item';

    const keys = document.createElement('span');
    keys.className = 'keyboard-guide-keys';
    for (const key of control.keys) {
      const keycap = document.createElement('button');
      keycap.type = 'button';
      keycap.className = `keycap${key.label === 'SPACE' ? ' is-wide' : ''}`;
      keycap.textContent = key.label;
      keycap.setAttribute('aria-label', `${key.label}: ${control.action}`);
      keycap.addEventListener('click', () => {
        document.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: key.key,
            code: key.code,
            bubbles: true,
            cancelable: true,
          }),
        );
      });
      keys.append(keycap);
    }

    const action = document.createElement('span');
    action.className = 'keyboard-guide-action';
    action.textContent = control.action;
    item.append(keys, action);
    list.append(item);
  }

  section.append(heading, list);
  return { element: section };
}
