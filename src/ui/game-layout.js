import { createUnfoldedBoard } from '../render/unfolded-board.js';
import { createGameSidebar } from './game-sidebar.js';
import { createKeyboardGuide } from './keyboard-guide.js';

function createMobileExitButton(onExit) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mobile-exit-button';
  button.setAttribute('aria-label', 'Return to menu');
  button.title = 'Return to menu';

  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('focusable', 'false');

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M20 3H11V21H20V3ZM13 12H3M7 8L3 12L7 16');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  icon.append(path);

  button.append(icon);
  button.addEventListener('click', onExit);
  return button;
}

export function createGameLayout(onExit, settings = null) {
  const layout = document.createElement('div');
  layout.className = 'game-layout';
  const board = createUnfoldedBoard();
  const keyboardGuide = createKeyboardGuide(board.statsElement, settings);
  const sidebar = createGameSidebar();
  layout.append(
    createMobileExitButton(onExit),
    board.element,
    keyboardGuide.element,
    sidebar.element,
  );

  return {
    element: layout,
    boardTouchTarget: board.touchTarget,
    holdTarget: sidebar.holdTarget,
    render(game) {
      board.render(game);
      sidebar.render(game);
    },
  };
}
