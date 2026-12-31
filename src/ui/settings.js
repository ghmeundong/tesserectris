export const SETTINGS_STORAGE_KEY = 'tesserectris.settings';

export const DEFAULT_SETTINGS = {
  bagEnabled: true,
  meshEnabled: true,
  dasMs: 170,
  arrMs: 35,
  touchArrMs: 140,
  touchBindings: {
    pieceTap: 'fold',
    pieceSwipeLeft: 'foldCounter',
    pieceSwipeRight: 'fold',
    pieceSwipeUp: 'moveZPlus',
    pieceSwipeDown: 'moveZMinus',
    boardTap: 'selectBoard',
    boardSwipeLeft: 'moveLeft',
    boardSwipeRight: 'moveRight',
    boardSwipeUp: 'rotateXY',
    boardSwipeDown: 'hardDrop',
  },
  keyBindings: {
    moveLeft: 'ArrowLeft',
    moveRight: 'ArrowRight',
    moveWLeft: 'KeyA',
    moveWRight: 'KeyD',
    moveZPlus: 'KeyW',
    moveZMinus: 'KeyS',
    rotateXY: 'ArrowUp',
    rotateXYCounter: 'ArrowDown',
    fold: 'KeyQ',
    foldCounter: 'KeyE',
    hold: 'KeyC',
    hardDrop: 'Space',
    restart: 'KeyR',
  },
};

export function loadSettings(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(SETTINGS_STORAGE_KEY));
    if (!saved || typeof saved !== 'object') {
      return structuredClone(DEFAULT_SETTINGS);
    }
    return {
      bagEnabled: saved.bagEnabled ?? DEFAULT_SETTINGS.bagEnabled,
      meshEnabled: saved.meshEnabled ?? DEFAULT_SETTINGS.meshEnabled,
      dasMs: Number.isFinite(saved.dasMs)
        ? Math.max(0, Math.min(999, saved.dasMs))
        : DEFAULT_SETTINGS.dasMs,
      arrMs: Number.isFinite(saved.arrMs)
        ? Math.max(0, Math.min(999, saved.arrMs))
        : DEFAULT_SETTINGS.arrMs,
      touchArrMs: Number.isFinite(saved.touchArrMs)
        ? Math.max(0, Math.min(999, saved.touchArrMs))
        : DEFAULT_SETTINGS.touchArrMs,
      touchBindings: { ...DEFAULT_SETTINGS.touchBindings, ...saved.touchBindings },
      keyBindings: { ...DEFAULT_SETTINGS.keyBindings, ...saved.keyBindings },
    };
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(settings, storage = globalThis.localStorage) {
  storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}
