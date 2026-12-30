import { createMiniMap } from '../render/mini-map.js';
import { createTetraCubePreview } from '../render/tetra-cube-preview.js';

function createQueueItem(piece) {
  const item = document.createElement('li');
  item.className = 'queue-item';
  item.append(createTetraCubePreview(piece, piece.color));
  return item;
}

export function createGameSidebar() {
  const sidebar = document.createElement('aside');
  sidebar.className = 'game-sidebar';
  sidebar.setAttribute('aria-label', 'Piece queue, hold, and mini map');

  const currentPiecePanel = document.createElement('section');
  currentPiecePanel.className = 'current-piece-panel';
  currentPiecePanel.setAttribute('aria-labelledby', 'current-piece-heading');

  const currentPieceHeading = document.createElement('h2');
  currentPieceHeading.id = 'current-piece-heading';
  currentPieceHeading.className = 'section-heading';
  currentPieceHeading.textContent = 'Current';

  const currentPiecePreview = document.createElement('div');
  currentPiecePreview.className = 'current-piece-preview';
  currentPiecePanel.append(currentPieceHeading, currentPiecePreview);

  const queuePanel = document.createElement('section');
  queuePanel.className = 'queue-panel';
  queuePanel.setAttribute('aria-labelledby', 'queue-heading');

  const queueHeading = document.createElement('h2');
  queueHeading.id = 'queue-heading';
  queueHeading.className = 'section-heading';
  queueHeading.textContent = 'Queue';

  const queue = document.createElement('ol');
  queue.className = 'queue-list';
  queue.setAttribute('aria-label', 'Next three pieces');
  queuePanel.append(queueHeading, queue);

  const holdPanel = document.createElement('button');
  holdPanel.type = 'button';
  holdPanel.className = 'hold-panel';
  holdPanel.setAttribute('aria-label', 'Hold piece (C)');

  const holdHeading = document.createElement('span');
  holdHeading.id = 'hold-heading';
  holdHeading.className = 'section-heading';
  holdHeading.textContent = 'Hold · C';

  const holdPreview = document.createElement('span');
  holdPreview.className = 'hold-preview';
  holdPanel.append(holdHeading, holdPreview);

  const miniMap = createMiniMap();
  sidebar.append(currentPiecePanel, queuePanel, holdPanel, miniMap.element);

  function render(game) {
    currentPiecePreview.replaceChildren();
    if (game.active) {
      currentPiecePreview.append(createTetraCubePreview(game.active, game.active.color));
    }

    queue.replaceChildren(...game.queue.map(createQueueItem));
    holdPreview.replaceChildren();
    if (game.heldPiece) {
      holdPreview.append(createTetraCubePreview(game.heldPiece, game.heldPiece.color));
    } else {
      holdPreview.textContent = 'Empty';
    }
    miniMap.render(game);
  }

  return { element: sidebar, holdTarget: holdPanel, render };
}
