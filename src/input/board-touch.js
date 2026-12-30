import {
  BOARD_COUNT,
  foldPiece,
  hardDrop,
  holdPiece,
  movePiece,
  rotatePieceXY,
  setDirection,
} from '../game/game.js';

const SWIPE_THRESHOLD = 24;
const DROP_CANCEL_THRESHOLD = 12;
const MOVE_REPEAT_INTERVAL_MS = 140;
const FOCUSED_BOARD_SELECTOR = '.board-panel.is-reference';
const ACTIVE_BOARD_CELL_SELECTOR =
  '.board-cell.is-current-piece, .board-cell.is-protruding';
const ACTIVE_PIECE_SELECTOR = [
  `${FOCUSED_BOARD_SELECTOR} .board-cell.is-current-piece`,
  `${FOCUSED_BOARD_SELECTOR} .board-cell.is-protruding`,
].join(', ');
const BOARD_SELECTOR = '.board-panel[data-w], .board-column-label[data-w]';

function isFocusedPieceTouch(matrix, event) {
  const target = event.target;
  if (target?.closest?.(ACTIVE_PIECE_SELECTOR)) {
    return true;
  }

  const focusedBoard = matrix.querySelector(FOCUSED_BOARD_SELECTOR);
  if (!focusedBoard || target?.closest?.(FOCUSED_BOARD_SELECTOR) !== focusedBoard) {
    return false;
  }

  return [...focusedBoard.querySelectorAll(ACTIVE_BOARD_CELL_SELECTOR)].some(
    (cell) => {
      const bounds = cell.getBoundingClientRect();
      const toleranceX = bounds.width;
      const toleranceY = bounds.height;
      return (
        event.clientX >= bounds.left - toleranceX &&
        event.clientX <= bounds.right + toleranceX &&
        event.clientY >= bounds.top - toleranceY &&
        event.clientY <= bounds.bottom + toleranceY
      );
    },
  );
}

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

export function attachBoardTouchInput(
  game,
  onChange,
  matrix,
  touchBindings = null,
  repeatIntervalMs = MOVE_REPEAT_INTERVAL_MS,
) {
  let activePointer = null;
  const documentTarget = matrix.ownerDocument;
  const bindings = touchBindings ?? {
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
  };

  function performTouchAction(action, { eventTarget = null } = {}) {
    if (!action || action === 'none') return false;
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
    if (action === 'hold') {
      return holdPiece(game);
    }
    if (action === 'hardDrop') return hardDrop(game);
    if (action === 'restart') return false;
    if (action === 'selectBoard') {
      const board = eventTarget?.closest?.(BOARD_SELECTOR);
      return board ? moveToBoard(game, board) : false;
    }
    return false;
  }

  function clearRepeatTimer(pointer) {
    if (pointer.repeatTimer !== null) {
      globalThis.clearInterval(pointer.repeatTimer);
      pointer.repeatTimer = null;
    }
  }

  function applyVerticalSwipe(direction, prefix = 'board') {
    const action =
      prefix === 'piece'
        ? direction < 0
          ? bindings.pieceSwipeUp
          : bindings.pieceSwipeDown
        : direction < 0
          ? bindings.boardSwipeUp
          : bindings.boardSwipeDown;
    const changed = performTouchAction(action);
    if (changed) {
      onChange();
    }
  }

  function startHorizontalMove(pointer, direction) {
    clearRepeatTimer(pointer);
    const action =
      pointer.startedOnPiece
        ? direction < 0
          ? bindings.pieceSwipeLeft
          : bindings.pieceSwipeRight
        : direction < 0
          ? bindings.boardSwipeLeft
          : bindings.boardSwipeRight;
    pointer.action = { axis: 'x', direction, action };
    if (!performTouchAction(action)) {
      return;
    }
    onChange();
    pointer.repeatTimer = globalThis.setInterval(() => {
      if (
        activePointer !== pointer ||
        !game.active ||
        game.gameOver ||
        !performTouchAction(pointer.action.action)
      ) {
        clearRepeatTimer(pointer);
        return;
      }
      onChange();
    }, Math.max(1, repeatIntervalMs));
  }

  function setVerticalIntent(pointer, direction) {
    clearRepeatTimer(pointer);
    if (!pointer.action && direction > 0) {
      pointer.startedDownward = true;
    }
    pointer.action = { axis: 'y', direction };
    if (direction < 0 && !pointer.startedDownward) {
      applyVerticalSwipe(direction, pointer.startedOnPiece ? 'piece' : 'board');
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
      lastX: event.clientX,
      lastY: event.clientY,
      pendingX: 0,
      pendingY: 0,
      startedOnPiece: isFocusedPieceTouch(matrix, event),
      action: null,
      startedDownward: false,
      dropCanceled: false,
      repeatTimer: null,
    };
    event.preventDefault();
    matrix.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    const pointer = activePointer;
    if (!pointer || event.pointerId !== pointer.id || pointer.startedOnPiece) {
      return;
    }

    pointer.pendingX += event.clientX - pointer.lastX;
    pointer.pendingY += event.clientY - pointer.lastY;
    pointer.lastX = event.clientX;
    pointer.lastY = event.clientY;

    const absX = Math.abs(pointer.pendingX);
    const absY = Math.abs(pointer.pendingY);
    if (
      pointer.action?.axis === 'y' &&
      pointer.action.direction > 0 &&
      (absX >= DROP_CANCEL_THRESHOLD ||
        pointer.pendingY <= -DROP_CANCEL_THRESHOLD)
    ) {
      pointer.dropCanceled = true;
    }
    if (Math.max(absX, absY) < SWIPE_THRESHOLD) {
      return;
    }

    const axis = absX >= absY ? 'x' : 'y';
    const direction =
      axis === 'x'
        ? pointer.pendingX < 0
          ? -1
          : 1
        : pointer.pendingY < 0
          ? -1
          : 1;
    pointer.pendingX = 0;
    pointer.pendingY = 0;

    if (
      pointer.action?.axis === axis &&
      pointer.action.direction === direction
    ) {
      return;
    }

    if (
      pointer.action?.axis === 'y' &&
      pointer.action.direction > 0
    ) {
      pointer.dropCanceled = true;
    }

    if (axis === 'x') {
      startHorizontalMove(pointer, direction);
    } else {
      setVerticalIntent(pointer, direction);
    }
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
    if (pointer.action) {
      if (
        pointer.action.axis === 'y' &&
        pointer.action.direction > 0 &&
        !pointer.dropCanceled &&
        Math.abs(deltaY) >= SWIPE_THRESHOLD &&
        Math.abs(deltaY) > Math.abs(deltaX)
      ) {
        applyVerticalSwipe(deltaY < 0 ? -1 : 1, pointer.startedOnPiece ? 'piece' : 'board');
      }
      return;
    }

    let changed = false;
    const isSwipe = Math.max(Math.abs(deltaX), Math.abs(deltaY)) >= SWIPE_THRESHOLD;
    if (pointer.startedOnPiece) {
      if (!isSwipe) {
        changed = performTouchAction(bindings.pieceTap);
      } else if (Math.abs(deltaX) >= Math.abs(deltaY)) {
        changed = performTouchAction(
          deltaX < 0 ? bindings.pieceSwipeLeft : bindings.pieceSwipeRight,
        );
      } else {
        changed = performTouchAction(
          deltaY < 0 ? bindings.pieceSwipeUp : bindings.pieceSwipeDown,
        );
      }
    } else if (isSwipe) {
      if (Math.abs(deltaX) >= Math.abs(deltaY)) {
        changed = performTouchAction(
          deltaX < 0 ? bindings.boardSwipeLeft : bindings.boardSwipeRight,
        );
      } else {
        changed = performTouchAction(
          deltaY < 0 ? bindings.boardSwipeUp : bindings.boardSwipeDown,
        );
      }
    } else {
      const target = documentTarget.elementFromPoint(event.clientX, event.clientY);
      changed = performTouchAction(bindings.boardTap, { eventTarget: target });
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
