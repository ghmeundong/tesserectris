import './style.css';
import {
  createGame,
  getEndlessGravityIntervalMs,
  holdPiece,
  processLockDelay,
  processSpawnDelay,
  refreshLockDelay,
  tickGravity,
} from './game/game.js';
import { attachKeyboardInput } from './input/keyboard.js';
import { attachBoardTouchInput } from './input/board-touch.js';
import { createGameLayout } from './ui/game-layout.js';
import { loadHighScores, recordHighScore } from './ui/high-scores.js';
import { createStartMenu } from './ui/start-menu.js';
import { createSettingsMenu } from './ui/settings-menu.js';
import { loadSettings } from './ui/settings.js';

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
let settings = loadSettings();
document.documentElement.classList.toggle('mesh-disabled', !settings.meshEnabled);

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
  const gameMode = currentMode;
  isGameActive = true;
  app.replaceChildren(view.element);
  const renderGame = () => {
    if (game.gameOver && gameMode !== 'practice') {
      startMenu.setHighScore(
        gameMode,
        recordHighScore(gameMode, game.score),
      );
    }
    view.render(game);
  };
  renderGame();
  let scheduledLineClearEvents = game.lineClearEvents;
  let scheduleGravity = null;
  const rescheduleGravityAfterClear = () => {
    if (
      scheduleGravity &&
      currentMode === 'endless' &&
      scheduledLineClearEvents !== game.lineClearEvents
    ) {
      scheduledLineClearEvents = game.lineClearEvents;
      scheduleGravity();
    }
  };
  const handleGameChange = () => {
    refreshLockDelay(game);
    rescheduleGravityAfterClear();
    renderGame();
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
  detachKeyboardInput = attachKeyboardInput(
    game,
    handleGameChange,
    document,
    returnToMenu,
    settings,
  );
  detachBoardTouchInput = attachBoardTouchInput(
    game,
    handleGameChange,
    view.boardTouchTarget,
    settings.touchBindings,
    settings.touchArrMs,
  );

  if (currentMode === 'real' || currentMode === 'endless') {
    scheduleGravity = () => {
      if (gravityInterval !== null) {
        window.clearTimeout(gravityInterval);
      }
      const intervalMs =
        currentMode === 'endless'
          ? getEndlessGravityIntervalMs(game.lineClearEvents)
          : 1200;
      gravityInterval = window.setTimeout(() => {
        gravityInterval = null;
        if (tickGravity(game)) {
          renderGame();
        }
        scheduledLineClearEvents = game.lineClearEvents;
        scheduleGravity();
      }, intervalMs);
    };
    scheduleGravity();
  }

  lockDelayInterval = window.setInterval(() => {
    const locked =
      currentMode === 'real' || currentMode === 'endless'
        ? processLockDelay(game)
        : false;
    const spawned = processSpawnDelay(game);
    if (locked || spawned) {
      rescheduleGravityAfterClear();
      renderGame();
    }
  }, 50);
}

function returnToMenu() {
  isGameActive = false;

  if (gravityInterval !== null) {
    window.clearTimeout(gravityInterval);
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

let view = createGameLayout(returnToMenu, settings);
startMenu = createStartMenu(
  (mode) => {
    requestGameFullscreen();
    currentMode = mode;
    currentGame = createGame({
      scoreEnabled: mode !== 'practice',
      bagEnabled: settings.bagEnabled,
    });
    startMenu.setContinueVisible(false);
    showGame();
  },
  () => {
    requestGameFullscreen();
    showGame();
  },
  () => {
    const settingsMenu = createSettingsMenu(settings, (nextSettings) => {
      settings = nextSettings;
      document.documentElement.classList.toggle('mesh-disabled', !settings.meshEnabled);
      view = createGameLayout(returnToMenu, settings);
      startMenu.setContinueVisible(Boolean(currentGame && !currentGame.gameOver));
      app.replaceChildren(startMenu.element);
    });
    app.replaceChildren(settingsMenu.element);
  },
  loadHighScores(),
);

app.replaceChildren(startMenu.element);
