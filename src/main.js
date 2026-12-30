import './style.css';
import {
  createGame,
  holdPiece,
  processLockDelay,
  refreshLockDelay,
  tickGravity,
} from './game/game.js';
import { attachKeyboardInput } from './input/keyboard.js';
import { attachBoardTouchInput } from './input/board-touch.js';
import { createGameLayout } from './ui/game-layout.js';
import { createStartMenu } from './ui/start-menu.js';

const app = document.querySelector('#app');

if (!app) {
  throw new Error('App root element was not found.');
}

let gravityInterval = null;
let lockDelayInterval = null;
let detachKeyboardInput = null;
let detachBoardTouchInput = null;
let detachHoldInput = null;
let currentGame = null;
let currentMode = null;
let startMenu;
let isGameActive = false;

function requestGameFullscreen() {
  try {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } catch {
    // Continue into the game when fullscreen is unavailable.
  }
}

function showGame() {
  if (!currentGame || !currentMode) {
    return;
  }

  const game = currentGame;
  isGameActive = true;
  app.replaceChildren(view.element);
  view.render(game);
  const handleGameChange = () => {
    refreshLockDelay(game);
    view.render(game);
  };
  const holdFromButton = () => {
    if (holdPiece(game)) {
      handleGameChange();
    }
  };
  const preventSpaceFromDropping = (event) => {
    if (event.code === 'Space' || event.key === ' ') {
      event.stopPropagation();
    }
  };
  view.holdTarget.addEventListener('click', holdFromButton);
  view.holdTarget.addEventListener('keydown', preventSpaceFromDropping);
  detachHoldInput = () => {
    view.holdTarget.removeEventListener('click', holdFromButton);
    view.holdTarget.removeEventListener('keydown', preventSpaceFromDropping);
  };
  detachKeyboardInput = attachKeyboardInput(game, handleGameChange, document, returnToMenu);
  detachBoardTouchInput = attachBoardTouchInput(
    game,
    handleGameChange,
    view.boardTouchTarget,
  );

  if (currentMode === 'real') {
    gravityInterval = window.setInterval(() => {
      if (tickGravity(game)) {
        view.render(game);
      }
    }, 1000);

    lockDelayInterval = window.setInterval(() => {
      if (processLockDelay(game)) {
        view.render(game);
      }
    }, 50);
  }
}

function returnToMenu() {
  isGameActive = false;

  if (gravityInterval !== null) {
    window.clearInterval(gravityInterval);
    gravityInterval = null;
  }
  if (lockDelayInterval !== null) {
    window.clearInterval(lockDelayInterval);
    lockDelayInterval = null;
  }
  detachKeyboardInput?.();
  detachKeyboardInput = null;
  detachBoardTouchInput?.();
  detachBoardTouchInput = null;
  detachHoldInput?.();
  detachHoldInput = null;

  if (document.fullscreenElement) {
    try {
      document.exitFullscreen?.().catch(() => {});
    } catch {
      // Returning to the menu should still work when fullscreen cannot exit.
    }
  }

  startMenu.setContinueVisible(Boolean(currentGame && !currentGame.gameOver));
  app.replaceChildren(startMenu.element);
}

document.addEventListener('fullscreenchange', () => {
  if (isGameActive && !document.fullscreenElement) {
    returnToMenu();
  }
});

const view = createGameLayout(returnToMenu);
startMenu = createStartMenu(
  (mode) => {
    requestGameFullscreen();
    currentGame = createGame();
    currentMode = mode;
    startMenu.setContinueVisible(false);
    showGame();
  },
  () => {
    requestGameFullscreen();
    showGame();
  },
);

app.replaceChildren(startMenu.element);
