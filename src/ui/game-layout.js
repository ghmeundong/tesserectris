import { createUnfoldedBoard } from '../render/unfolded-board.js';
import { createGameSidebar } from './game-sidebar.js';

export function createGameLayout() {
  const layout = document.createElement('main');
  layout.className = 'game-layout';
  const board = createUnfoldedBoard();
  const sidebar = createGameSidebar();
  layout.append(board.element, sidebar.element);

  return {
    element: layout,
    render(game) {
      board.render(game);
      sidebar.render(game);
    },
  };
}
