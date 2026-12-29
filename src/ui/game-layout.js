import { createUnfoldedBoard } from '../render/unfolded-board.js';
import { createGameSidebar } from './game-sidebar.js';
import { createKeyboardGuide } from './keyboard-guide.js';

export function createGameLayout() {
  const layout = document.createElement('div');
  layout.className = 'game-layout';
  const board = createUnfoldedBoard();
  const keyboardGuide = createKeyboardGuide(board.statsElement);
  const sidebar = createGameSidebar();
  layout.append(board.element, keyboardGuide.element, sidebar.element);

  return {
    element: layout,
    render(game) {
      board.render(game);
      sidebar.render(game);
    },
  };
}
