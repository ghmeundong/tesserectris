import { DEFAULT_SETTINGS, saveSettings } from './settings.js';

const KEY_LABELS = {
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  Space: 'Space',
};

function getKeyLabel(code) {
  if (KEY_LABELS[code]) return KEY_LABELS[code];
  if (code?.startsWith('Key')) return code.slice(3);
  return code || 'Unassigned';
}

export function createSettingsMenu(initialSettings, onBack) {
  let settings = structuredClone(initialSettings);
  const persist = () => saveSettings(settings);
  const isTouchDevice =
    navigator.maxTouchPoints > 0 ||
    globalThis.matchMedia?.('(pointer: coarse)')?.matches === true ||
    globalThis.matchMedia?.('(max-width: 47.5em)')?.matches === true;
  const menu = document.createElement('main');
  menu.className = 'settings-menu';

  const title = document.createElement('h1');
  title.className = 'settings-title';
  title.textContent = 'Settings';
  const panel = document.createElement('div');
  panel.className = 'settings-panel';

  const bagRow = document.createElement('label');
  bagRow.className = 'settings-row';
  const bagText = document.createElement('span');
  bagText.innerHTML = '<strong>8-Bag Pieces</strong><small>Shuffle all eight tetracubes once per bag</small>';
  const bagToggle = document.createElement('input');
  bagToggle.type = 'checkbox';
  bagToggle.className = 'settings-toggle';
  bagToggle.setAttribute('aria-label', 'Use 8-Bag Pieces');
  bagToggle.checked = settings.bagEnabled;
  bagToggle.addEventListener('change', () => {
    settings.bagEnabled = bagToggle.checked;
    persist();
  });
  bagRow.append(bagText, bagToggle);
  panel.append(bagRow);

  function addNumber(labelText, key, min, max, suffix) {
    const row = document.createElement('label');
    row.className = 'settings-row settings-number';
    const text = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = labelText;
    const unit = document.createElement('small');
    unit.textContent = suffix;
    text.append(name, unit);
    const input = document.createElement('input');
    input.type = 'number';
    input.min = String(min);
    input.max = String(max);
    input.dataset.settingKey = key;
    input.value = String(settings[key]);
    input.addEventListener('input', () => {
      const next = Number(input.value);
      if (Number.isFinite(next)) {
        settings[key] = Math.max(min, Math.min(max, next));
        persist();
      }
    });
    row.append(text, input);
    panel.append(row);
  }

  if (isTouchDevice) {
    addNumber('ARR', 'touchArrMs', 0, 999, 'milliseconds');
  } else {
    addNumber('DAS', 'dasMs', 0, 999, 'milliseconds');
    addNumber('ARR', 'arrMs', 0, 999, 'milliseconds');
  }

  const meshRow = document.createElement('label');
  meshRow.className = 'settings-row';
  const meshText = document.createElement('span');
  meshText.innerHTML = '<strong>Mesh Gradient</strong><small>Show the colorful gradient behind the game</small>';
  const meshToggle = document.createElement('input');
  meshToggle.type = 'checkbox';
  meshToggle.className = 'settings-toggle';
  meshToggle.setAttribute('aria-label', 'Use Mesh Gradient');
  meshToggle.checked = settings.meshEnabled;
  meshToggle.addEventListener('change', () => {
    settings.meshEnabled = meshToggle.checked;
    document.documentElement.classList.toggle('mesh-disabled', !settings.meshEnabled);
    persist();
  });
  meshRow.append(meshText, meshToggle);
  panel.append(meshRow);

  const touchSection = document.createElement('section');
  touchSection.className = 'settings-touch-section';
  const touchHeading = document.createElement('h2');
  touchHeading.textContent = 'Touch Controls';
  const touchGrid = document.createElement('div');
  touchGrid.className = 'settings-key-grid';

  const touchNames = {
    pieceTap: 'Piece tap',
    pieceSwipeLeft: 'Piece swipe left',
    pieceSwipeRight: 'Piece swipe right',
    pieceSwipeUp: 'Piece swipe up',
    pieceSwipeDown: 'Piece swipe down',
    boardTap: 'Board tap',
    boardSwipeLeft: 'Board swipe left',
    boardSwipeRight: 'Board swipe right',
    boardSwipeUp: 'Board swipe up',
    boardSwipeDown: 'Board swipe down',
  };
  const touchActions = {
    none: 'No action',
    moveLeft: 'Move left',
    moveRight: 'Move right',
    moveWLeft: 'Move W left',
    moveWRight: 'Move W right',
    moveZPlus: 'Move Z +',
    moveZMinus: 'Move Z -',
    rotateXY: 'Rotate XY',
    rotateXYCounter: 'Rotate XY counter',
    fold: 'Fold',
    foldCounter: 'Fold counter',
    hold: 'Hold',
    hardDrop: 'Hard drop',
    restart: 'Restart',
    selectBoard: 'Select W / Z board',
  };

  for (const [gesture, label] of Object.entries(touchNames)) {
    const row = document.createElement('div');
    row.className = 'settings-key-row';
    const name = document.createElement('span');
    name.textContent = label;
    const select = document.createElement('select');
    select.className = 'settings-touch-select';
    for (const [action, actionLabel] of Object.entries(touchActions)) {
      const option = document.createElement('option');
      option.value = action;
      option.textContent = actionLabel;
      select.append(option);
    }
    select.value = settings.touchBindings[gesture];
    select.addEventListener('change', () => {
      settings.touchBindings[gesture] = select.value;
      persist();
    });
    row.append(name, select);
    touchGrid.append(row);
  }
  touchSection.append(touchHeading, touchGrid);

  const keySection = document.createElement('section');
  keySection.className = 'settings-key-section';
  const keyHeading = document.createElement('h2');
  keyHeading.textContent = 'KEYBOARD CONTROLS';
  const keyGrid = document.createElement('div');
  keyGrid.className = 'settings-key-grid';
  const keyNames = {
    moveLeft: 'Move Left', moveRight: 'Move Right',
    moveWLeft: 'W Left', moveWRight: 'W Right',
    moveZPlus: 'Z +', moveZMinus: 'Z -',
    rotateXY: 'Rotate XY', rotateXYCounter: 'Rotate XY Counter',
    fold: 'Fold', foldCounter: 'Fold Counter',
    hold: 'Hold', hardDrop: 'Hard Drop', restart: 'Restart',
  };

  for (const [action, label] of Object.entries(keyNames)) {
    const row = document.createElement('div');
    row.className = 'settings-key-row';
    const name = document.createElement('span');
    name.textContent = label;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'settings-key-button';
    button.textContent = getKeyLabel(settings.keyBindings[action]);
    button.addEventListener('click', () => {
      button.textContent = 'Press a key';
      button.classList.add('is-listening');
      const listener = (event) => {
        event.preventEventDefault?.();
        event.preventDefault();
        document.removeEventListener('keydown', listener, true);
        button.classList.remove('is-listening');
        settings.keyBindings[action] = event.code;
        button.textContent = getKeyLabel(event.code);
        persist();
      };
      document.addEventListener('keydown', listener, true);
    });
    row.append(name, button);
    keyGrid.append(row);
  }
  keySection.append(keyHeading, keyGrid);
  panel.append(isTouchDevice ? touchSection : keySection);

  const actions = document.createElement('div');
  actions.className = 'settings-actions';
  const resetButton = document.createElement('button');
  resetButton.type = 'button';
  resetButton.className = 'settings-button';
  resetButton.textContent = 'Reset';
  resetButton.addEventListener('click', () => {
    settings = structuredClone(DEFAULT_SETTINGS);
    bagToggle.checked = settings.bagEnabled;
    meshToggle.checked = settings.meshEnabled;
    document.documentElement.classList.toggle('mesh-disabled', !settings.meshEnabled);
    panel.querySelectorAll('.settings-number input').forEach((input) => {
      input.value = String(settings[input.dataset.settingKey]);
    });
    panel.querySelectorAll('.settings-touch-select').forEach((select, index) => {
      const gesture = Object.keys(touchNames)[index];
      select.value = settings.touchBindings[gesture];
    });
    panel.querySelectorAll('.settings-key-button').forEach((button, index) => {
      const action = Object.keys(keyNames)[index];
      button.textContent = getKeyLabel(settings.keyBindings[action]);
    });
    persist();
  });

  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'settings-button settings-button-primary';
  backButton.textContent = 'Back';
  let isClosed = false;
  const closeMenu = () => {
    if (isClosed) return;
    isClosed = true;
    document.removeEventListener('keydown', handleKeyDown);
    onBack(settings);
  };
  const handleKeyDown = (event) => {
    if (event.key !== 'Escape' && event.code !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    closeMenu();
  };
  document.addEventListener('keydown', handleKeyDown);
  backButton.addEventListener('click', () => {
    closeMenu();
  });
  actions.append(backButton, resetButton);

  menu.append(title, panel, actions);
  return { element: menu, getSettings: () => settings };
}
