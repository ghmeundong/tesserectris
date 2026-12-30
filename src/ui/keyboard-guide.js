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
  { keys: [{ label: 'ESC', key: 'Escape', code: 'Escape' }], action: 'Exit to menu' },
];

export function createKeyboardGuide(statsElement) {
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

  function createMobileKey(keyLabel, key, code, action) {
    const keycap = document.createElement('button');
    keycap.type = 'button';
    keycap.className = `keycap${keyLabel === 'SPACE' ? ' is-wide' : ''}`;
    keycap.textContent = keyLabel;
    keycap.setAttribute('aria-label', `${keyLabel}: ${action}`);
    keycap.title = action;
    keycap.addEventListener('click', () => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key,
          code,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    return keycap;
  }

  const mobileLayout = document.createElement('div');
  mobileLayout.className = 'mobile-keyboard-layout';
  mobileLayout.setAttribute('aria-label', 'Mobile keyboard controls');

  const helpButton = document.createElement('button');
  helpButton.type = 'button';
  helpButton.className = 'mobile-keyboard-help';
  helpButton.textContent = '?';
  helpButton.setAttribute('aria-label', 'Show keyboard controls');
  helpButton.setAttribute('aria-expanded', 'false');

  const helpToast = document.createElement('div');
  helpToast.id = 'mobile-keyboard-help-toast';
  helpToast.className = 'mobile-keyboard-help-toast';
  helpToast.setAttribute('role', 'status');
  helpToast.setAttribute('aria-label', 'Keyboard controls');
  helpToast.hidden = true;
  helpButton.setAttribute('aria-controls', helpToast.id);

  const helpTitle = document.createElement('strong');
  helpTitle.className = 'mobile-keyboard-help-title';
  helpTitle.textContent = 'Keyboard controls';
  const helpList = document.createElement('ul');
  helpList.className = 'mobile-keyboard-help-list';

  for (const control of CONTROLS) {
    const item = document.createElement('li');
    const keys = document.createElement('strong');
    keys.textContent = control.keys.map((key) => key.label).join(' / ');
    const action = document.createElement('span');
    action.textContent = control.action;
    item.append(keys, action);
    helpList.append(item);
  }
  helpToast.append(helpTitle, helpList);

  let helpTimeout;
  helpButton.addEventListener('click', () => {
    window.clearTimeout(helpTimeout);
    const isOpen = !helpToast.hidden;
    helpToast.hidden = isOpen;
    helpButton.setAttribute('aria-expanded', String(!isOpen));

    if (!isOpen) {
      helpTimeout = window.setTimeout(() => {
        helpToast.hidden = true;
        helpButton.setAttribute('aria-expanded', 'false');
      }, 6000);
    }
  });

  const mainCluster = document.createElement('div');
  mainCluster.className = 'mobile-keyboard-main';

  function appendMobileRow(target, rowKeys) {
    const row = document.createElement('div');
    row.className = 'mobile-keyboard-row';

    for (const rowKey of rowKeys) {
      const control = CONTROLS.find((candidate) =>
        candidate.keys.some((key) => key.key === rowKey),
      );
      const key = control?.keys.find((candidate) => candidate.key === rowKey);
      if (key) {
        row.append(createMobileKey(key.label, key.key, key.code, control.action));
      }
    }
    target.append(row);
  }

  appendMobileRow(mainCluster, ['q', 'w', 'e', 'r']);
  appendMobileRow(mainCluster, ['a', 's', 'd']);

  const arrowCluster = document.createElement('div');
  arrowCluster.className = 'mobile-keyboard-arrows';
  appendMobileRow(arrowCluster, ['ArrowUp']);
  appendMobileRow(arrowCluster, ['ArrowLeft', 'ArrowDown', 'ArrowRight']);

  const actions = document.createElement('div');
  actions.className = 'mobile-keyboard-actions';
  appendMobileRow(actions, ['c', ' ']);

  mobileLayout.append(helpButton, helpToast, mainCluster, arrowCluster, actions);
  section.append(heading, list, statsElement, mobileLayout);

  return { element: section };
}
