import './style.css';
import {
  createGame,
  processLockDelay,
  refreshLockDelay,
  tickGravity,
} from './game/game.js';
import { attachKeyboardInput } from './input/keyboard.js';
import { createGameLayout } from './ui/game-layout.js';
import { createStartMenu } from './ui/start-menu.js';

const app = document.querySelector('#app');

if (!app) {
  throw new Error('App root element was not found.');
}

const view = createGameLayout();
const startMenu = createStartMenu((mode) => {
  try {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } catch {
    // Continue into the game when fullscreen is unavailable.
  }

  const game = createGame();
  app.replaceChildren(view.element);
  view.render(game);
  attachKeyboardInput(game, () => {
    refreshLockDelay(game);
    view.render(game);
  });

  if (mode === 'real') {
    window.setInterval(() => {
      if (tickGravity(game)) {
        view.render(game);
      }
    }, 1000);

    window.setInterval(() => {
      if (processLockDelay(game)) {
        view.render(game);
      }
    }, 50);
  }
});

app.replaceChildren(startMenu);
