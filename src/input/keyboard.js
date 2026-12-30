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

export function attachKeyboardInput(game, onChange, target = document, onExit) {
  function handleKeyDown(event) {
    if (event.repeat) {
      return;
    }

    if (event.key === 'Escape' || event.code === 'Escape') {
      event.preventDefault();
      onExit?.();
      return;
    }

    let changed = false;

    if (isLetterKey(event, 'r')) {
      restartGame(game);
      changed = true;
    } else if (game.gameOver) {
      return;
    } else if (event.key.toLowerCase() === 'arrowleft') {
      changed = movePiece(game, { dx: -1 });
    } else if (event.key.toLowerCase() === 'arrowright') {
      changed = movePiece(game, { dx: 1 });
    } else if (isLetterKey(event, 'a')) {
      changed = movePiece(game, { dw: -1 });
    } else if (isLetterKey(event, 'd')) {
      changed = movePiece(game, { dw: 1 });
    } else if (isLetterKey(event, 'w')) {
      changed = setDirection(game, 1);
    } else if (isLetterKey(event, 's')) {
      changed = setDirection(game, -1);
    } else if (event.key.toLowerCase() === 'arrowup') {
      changed = rotatePieceXY(game, 1);
    } else if (event.key.toLowerCase() === 'arrowdown') {
      changed = rotatePieceXY(game, -1);
    } else if (isLetterKey(event, 'q')) {
      changed = foldPiece(game, 1);
    } else if (isLetterKey(event, 'e')) {
      changed = foldPiece(game, -1);
    } else if (isLetterKey(event, 'c')) {
      changed = holdPiece(game);
    } else if (event.code === 'Space') {
      changed = hardDrop(game);
    } else {
      return;
    }

    event.preventDefault();
    if (changed) {
      onChange();
    }
  }

  target.addEventListener('keydown', handleKeyDown);
  return () => target.removeEventListener('keydown', handleKeyDown);
}
