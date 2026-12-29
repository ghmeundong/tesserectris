import './style.css';
import { createGame } from './game/game.js';
import { attachKeyboardInput } from './input/keyboard.js';
import { createGameLayout } from './ui/game-layout.js';

const app = document.querySelector('#app');

if (!app) {
  throw new Error('App root element was not found.');
}

const game = createGame();
const view = createGameLayout();
app.replaceChildren(view.element);
view.render(game);
attachKeyboardInput(game, () => view.render(game));
