import {
  BOARD_COUNT,
  foldPiece,
  hardDrop,
  movePiece,
  rotatePieceXY,
  setDirection,
} from '../game/game.js';

const SWIPE_THRESHOLD = 24;
const MOVE_REPEAT_INTERVAL_MS = 140;
const ACTIVE_PIECE_SELECTOR =
  '.board-panel.is-reference .board-cell.is-current-piece, .board-panel.is-reference .board-cell.is-protruding';
const BOARD_SELECTOR = '.board-panel[data-w], .board-column-label[data-w]';

function moveToBoard(game, board) {
  const targetW = Number(board.dataset.w);
  const targetRow = Number(board.dataset.row ?? 1);
  if (
    !Number.isInteger(targetW) ||
    targetW < 0 ||
    targetW >= BOARD_COUNT ||
    !Number.isInteger(targetRow) ||
    targetRow < 0 ||
    targetRow > 2
  ) {
    return false;
  }

  let changed = false;
  const distance = (targetW - game.active.w + BOARD_COUNT) % BOARD_COUNT;
  if (distance !== 0) {
    changed = movePiece(game, { dw: distance === 2 ? -1 : distance });
  }

  const targetDirection = targetRow === 0 ? 1 : targetRow === 2 ? -1 : 0;
  const maxDepth = Math.max(...game.active.cells.map(([, , depth]) => depth));
  if (maxDepth === 0 || (targetDirection === 0 && maxDepth < 2)) {
    return changed;
  }

  while (game.active.s !== targetDirection) {
    const direction = targetDirection > game.active.s ? 1 : -1;
    if (!setDirection(game, direction)) {
      break;
    }
    changed = true;
  }

  return changed;
}

export function attachBoardTouchInput(game, onChange, matrix) {
  let activePointer = null;
  const documentTarget = matrix.ownerDocument;

  function clearRepeatTimer(pointer) {
    if (pointer.repeatTimer !== null) {
      globalThis.clearInterval(pointer.repeatTimer);
      pointer.repeatTimer = null;
    }
  }

  function handlePointerDown(event) {
    if (event.pointerType !== 'touch' || !event.isPrimary) {
      return;
    }

    activePointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startedOnPiece: Boolean(event.target?.closest(ACTIVE_PIECE_SELECTOR)),
      gesture: null,
      repeatTimer: null,
    };
    event.preventDefault();
    matrix.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    const pointer = activePointer;
    if (
      !pointer ||
      event.pointerId !== pointer.id ||
      pointer.startedOnPiece ||
      pointer.gesture
    ) {
      return;
    }

    const deltaX = event.clientX - pointer.x;
    const deltaY = event.clientY - pointer.y;
    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_THRESHOLD) {
      return;
    }

    pointer.gesture = 'swipe';
    if (Math.abs(deltaX) < Math.abs(deltaY)) {
      const changed =
        deltaY < 0 ? rotatePieceXY(game, 1) : hardDrop(game);
      if (changed) {
        onChange();
      }
      return;
    }

    const direction = deltaX < 0 ? -1 : 1;
    if (!movePiece(game, { dx: direction })) {
      return;
    }
    onChange();
    pointer.repeatTimer = globalThis.setInterval(() => {
      if (activePointer !== pointer || !movePiece(game, { dx: direction })) {
        clearRepeatTimer(pointer);
        return;
      }
      onChange();
    }, MOVE_REPEAT_INTERVAL_MS);
  }

  function handlePointerUp(event) {
    if (!activePointer || event.pointerId !== activePointer.id) {
      return;
    }

    event.preventDefault();
    const deltaX = event.clientX - activePointer.x;
    const deltaY = event.clientY - activePointer.y;
    const pointer = activePointer;
    activePointer = null;
    clearRepeatTimer(pointer);
    if (!game.active || game.gameOver) {
      return;
    }
    if (pointer.gesture) {
      return;
    }

    let changed = false;
    const isSwipe = Math.max(Math.abs(deltaX), Math.abs(deltaY)) >= SWIPE_THRESHOLD;
    if (pointer.startedOnPiece) {
      if (!isSwipe) {
        changed = foldPiece(game, 1);
      } else if (Math.abs(deltaX) >= Math.abs(deltaY)) {
        changed = foldPiece(game, deltaX < 0 ? -1 : 1);
      } else {
        changed = setDirection(game, deltaY < 0 ? 1 : -1);
      }
    } else if (isSwipe) {
      if (Math.abs(deltaX) >= Math.abs(deltaY)) {
        changed = movePiece(game, { dx: deltaX < 0 ? -1 : 1 });
      } else {
        changed = deltaY < 0 ? rotatePieceXY(game, 1) : hardDrop(game);
      }
    } else {
      const target = documentTarget.elementFromPoint(event.clientX, event.clientY);
      const board = target?.closest(BOARD_SELECTOR);
      if (board) {
        changed = moveToBoard(game, board);
      }
    }

    if (changed) {
      onChange();
    }
  }

  function handlePointerCancel(event) {
    if (activePointer?.id === event.pointerId) {
      clearRepeatTimer(activePointer);
      activePointer = null;
    }
  }

  matrix.addEventListener('pointerdown', handlePointerDown);
  matrix.addEventListener('pointermove', handlePointerMove);
  matrix.addEventListener('pointerup', handlePointerUp);
  matrix.addEventListener('pointercancel', handlePointerCancel);
  return () => {
    matrix.removeEventListener('pointerdown', handlePointerDown);
    matrix.removeEventListener('pointermove', handlePointerMove);
    matrix.removeEventListener('pointerup', handlePointerUp);
    matrix.removeEventListener('pointercancel', handlePointerCancel);
    if (activePointer) {
      clearRepeatTimer(activePointer);
    }
    activePointer = null;
  };
}
