import {
  foldPiece,
  hardDrop,
  holdPiece,
  movePiece,
  restartGame,
  rotatePieceXY,
  setDirection,
} from '../game/game.js';

function isLetterKey(event, letter) {
  return event.key.toLowerCase() === letter || event.code === `Key${letter.toUpperCase()}`;
}

export function dispatchVirtualKey(target, key, code) {
  for (const type of ['keydown', 'keyup']) {
    target.dispatchEvent(
      new KeyboardEvent(type, {
        key,
        code,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
}

export function attachKeyboardInput(
  game,
  onChange,
  target = document,
  onExit,
  settings = null,
) {
  const bindings = settings?.keyBindings ?? {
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
  };
  const dasMs = settings?.dasMs ?? 170;
  const arrMs = settings?.arrMs ?? 35;
  const repeatTimers = new Map();

  function clearRepeat(code) {
    const timers = repeatTimers.get(code);
    if (!timers) return;
    globalThis.clearTimeout(timers.das);
    globalThis.clearInterval(timers.arr);
    repeatTimers.delete(code);
  }

  function performAction(action) {
    if (game.gameOver && action !== 'restart') return false;
    if (action === 'moveLeft') return movePiece(game, { dx: -1 });
    if (action === 'moveRight') return movePiece(game, { dx: 1 });
    if (action === 'moveWLeft') return movePiece(game, { dw: -1 });
    if (action === 'moveWRight') return movePiece(game, { dw: 1 });
    if (action === 'moveZPlus') return setDirection(game, 1);
    if (action === 'moveZMinus') return setDirection(game, -1);
    if (action === 'rotateXY') return rotatePieceXY(game, 1);
    if (action === 'rotateXYCounter') return rotatePieceXY(game, -1);
    if (action === 'fold') return foldPiece(game, 1);
    if (action === 'foldCounter') return foldPiece(game, -1);
    if (action === 'hold') return holdPiece(game);
    if (action === 'hardDrop') return hardDrop(game);
    if (action === 'restart') {
      restartGame(game);
      return true;
    }
    return false;
  }

  function startRepeat(code, action) {
    clearRepeat(code);
    const repeatable = [
      'moveLeft', 'moveRight', 'moveWLeft', 'moveWRight',
      'moveZPlus', 'moveZMinus',
    ].includes(action);
    if (!repeatable) return;
    const timers = { das: null, arr: null };
    timers.das = globalThis.setTimeout(() => {
      if (arrMs <= 0) {
        timers.arr = globalThis.setInterval(() => {
          if (performAction(action)) onChange();
        }, 1);
      } else {
        timers.arr = globalThis.setInterval(() => {
          if (performAction(action)) onChange();
        }, arrMs);
      }
    }, dasMs);
    repeatTimers.set(code, timers);
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' || event.code === 'Escape') {
      event.preventDefault();
      onExit?.();
      return;
    }

    const action = Object.entries(bindings).find(([, code]) => code === event.code)?.[0];
    if (!action) return;
    if (event.repeat) return;

    const changed = performAction(action);
    event.preventDefault();
    if (changed) {
      onChange();
      startRepeat(event.code, action);
    }
  }

  function handleKeyUp(event) {
    clearRepeat(event.code);
  }

  target.addEventListener('keyup', handleKeyUp);
  target.addEventListener('keydown', handleKeyDown);
  return () => {
    target.removeEventListener('keydown', handleKeyDown);
    target.removeEventListener('keyup', handleKeyUp);
    for (const code of [...repeatTimers.keys()]) clearRepeat(code);
  };
}
