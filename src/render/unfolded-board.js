import { findLandingPath, getWorldCells } from '../game/game.js';

const BOARD_COUNT = 3;
const BOARD_WIDTH = 5;
const BOARD_HEIGHT = 12;
const ROWS = [
  { index: 0, id: 'back', label: '-z', ariaLabel: 'Back protrusion' },
  { index: 1, id: 'reference', label: '', ariaLabel: 'Reference row' },
  { index: 2, id: 'front', label: '+z', ariaLabel: 'Front protrusion' },
];

function getDirectionRow(direction) {
  return direction === -1 ? 2 : direction === 1 ? 0 : 1;
}

function getDepthRow(cellW, referenceW) {
  const offset = ((cellW - referenceW) % BOARD_COUNT + BOARD_COUNT) % BOARD_COUNT;
  return offset === 1 ? 0 : offset === 2 ? 2 : 1;
}

export function getCellProjections(cell, position, maxDepth, referenceDepth) {
  if (maxDepth === 1) {
    if (cell.d === referenceDepth) {
      return [{ row: 1, w: position.w }];
    }
    return [
      { row: getDirectionRow(position.s), w: position.w },
      { row: 1, w: cell.w },
    ];
  }

  if (maxDepth === 2 && cell.w !== position.w) {
    return [
      { row: getDepthRow(cell.w, position.w), w: position.w },
      { row: 1, w: cell.w },
    ];
  }

  return [{ row: 1, w: cell.w }];
}

function cellKey(x, y, row, w) {
  return `${x},${y},${row},${w}`;
}

function createPanel(row, w, cellsByPosition) {
  const panel = document.createElement('section');
  panel.className = 'board-panel';
  panel.dataset.row = String(row.index);
  panel.dataset.w = String(w);
  panel.setAttribute('aria-label', `${row.ariaLabel}, board w=${w}`);

  const cells = document.createElement('div');
  cells.className = 'board-cells';
  cells.setAttribute('aria-hidden', 'true');

  for (let y = BOARD_HEIGHT - 1; y >= 0; y -= 1) {
    for (let x = 0; x < BOARD_WIDTH; x += 1) {
      const cell = document.createElement('span');
      cell.className = 'board-cell';
      cell.dataset.x = String(x);
      cell.dataset.y = String(y);
      cell.dataset.row = String(row.index);
      cell.dataset.w = String(w);
      cellsByPosition.set(cellKey(x, y, row.index, w), cell);
      cells.append(cell);
    }
  }

  panel.append(cells);
  return panel;
}

function drawPiece(cellsByPosition, piece, position, kind) {
  const maxDepth = Math.max(...piece.cells.map(([, , depth]) => depth));
  const referenceDepth =
    maxDepth === 2
      ? 1 - position.s
      : maxDepth === 1 && position.s === -1
        ? 1
        : 0;

  function drawCell(cell, row, w, isOccluded = false) {
    const element = cellsByPosition.get(cellKey(cell.x, cell.y, row, w));
    const cellClass =
      kind === 'is-ghost'
        ? 'is-ghost'
        : cell.d === referenceDepth
          ? 'is-current-piece'
          : 'is-protruding';
    if (kind !== 'is-ghost') {
      element.classList.remove('is-ghost');
    }
    element.classList.add(cellClass);
    if (isOccluded && kind !== 'is-ghost') {
      element.classList.add('is-occluded');
    }
    element.style.setProperty('--piece-color', piece.color);
  }

  for (const cell of getWorldCells(piece, position)) {
    for (const projection of getCellProjections(
      cell,
      position,
      maxDepth,
      referenceDepth,
    )) {
      drawCell(cell, projection.row, projection.w);
    }
  }
}

export function createUnfoldedBoard() {
  const section = document.createElement('section');
  section.className = 'board-area';
  section.setAttribute('aria-labelledby', 'board-heading');

  const heading = document.createElement('h1');
  heading.id = 'board-heading';
  heading.className = 'section-heading';
  heading.textContent = '4D TETRIS';

  const status = document.createElement('p');
  status.className = 'board-status';
  status.setAttribute('aria-live', 'polite');

  const matrix = document.createElement('div');
  matrix.className = 'board-matrix';
  matrix.setAttribute(
    'aria-label',
    'Three w boards across and back, reference, and front projection rows',
  );

  const cornerLabel = document.createElement('span');
  cornerLabel.className = 'board-corner-label';
  cornerLabel.setAttribute('aria-hidden', 'true');
  matrix.append(cornerLabel);

  for (let w = 0; w < BOARD_COUNT; w += 1) {
    const label = document.createElement('span');
    label.className = 'board-column-label';
    label.textContent = `w=${w}`;
    label.dataset.w = String(w);
    matrix.append(label);
  }

  const cellsByPosition = new Map();
  const panels = [];
  for (const row of ROWS) {
    const rowLabel = document.createElement('span');
    rowLabel.className = 'board-row-label';
    rowLabel.textContent = row.label;
    rowLabel.dataset.row = String(row.index);
    matrix.append(rowLabel);

    for (let w = 0; w < BOARD_COUNT; w += 1) {
      const panel = createPanel(row, w, cellsByPosition);
      panels.push(panel);
      matrix.append(panel);
    }
  }

  const stats = document.createElement('p');
  stats.className = 'game-stats';

  const message = document.createElement('p');
  message.className = 'game-message';
  message.setAttribute('aria-live', 'polite');
  message.hidden = true;

  const gameOverLabel = document.createElement('span');
  gameOverLabel.textContent = 'GAME OVER';

  const retryButton = document.createElement('button');
  retryButton.type = 'button';
  retryButton.className = 'game-over-retry';
  retryButton.textContent = 'Retry';
  retryButton.setAttribute('aria-label', 'Retry game');
  retryButton.addEventListener('click', () => {
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'r',
        code: 'KeyR',
        bubbles: true,
        cancelable: true,
      }),
    );
  });

  const header = document.createElement('header');
  header.className = 'board-header';
  header.append(heading, status);

  const boardMain = document.createElement('main');
  boardMain.className = 'board-main';
  boardMain.append(matrix, stats, message);

  section.append(header, boardMain);

  let renderedReferenceW;
  let renderedDirectionRow;

  function render(game) {
    const active = game.active;
    const currentW = active?.w ?? null;
    const directionRow = active ? getDirectionRow(active.s) : null;
    const directionText =
      active?.s === -1 ? '+z' : active?.s === 1 ? '-z' : 'center W';
    status.textContent = active
      ? `Reference board w=${active.w} · ${directionText}`
      : 'No active piece';

    if (
      currentW !== renderedReferenceW ||
      directionRow !== renderedDirectionRow
    ) {
      for (const panel of panels) {
        const row = Number(panel.dataset.row);
        const w = Number(panel.dataset.w);
        panel.classList.toggle('is-reference', row === 1 && w === currentW);
        panel.classList.toggle(
          'is-direction',
          row === directionRow && row !== 1 && w === currentW,
        );
      }
      for (const label of matrix.querySelectorAll('.board-row-label')) {
        label.classList.toggle(
          'is-current-direction',
          Number(label.dataset.row) === directionRow,
        );
      }
      for (const label of matrix.querySelectorAll('.board-column-label')) {
        label.classList.toggle(
          'is-current-reference',
          Number(label.dataset.w) === currentW,
        );
      }
      renderedReferenceW = currentW;
      renderedDirectionRow = directionRow;
    }

    for (const cell of cellsByPosition.values()) {
      cell.className = 'board-cell';
      cell.style.removeProperty('--piece-color');
    }

    for (let w = 0; w < BOARD_COUNT; w += 1) {
      for (let y = 0; y < BOARD_HEIGHT; y += 1) {
        for (let x = 0; x < BOARD_WIDTH; x += 1) {
          const locked = game.grid[x][y][w];
          if (locked) {
            const element = cellsByPosition.get(cellKey(x, y, 1, w));
            element.classList.add('is-locked');
            element.style.setProperty('--piece-color', locked.color);
          }
        }
      }
    }

    if (active) {
      const landingPath = findLandingPath(game.grid, active);
      const landing = landingPath[landingPath.length - 1];
      if (landing) {
        drawPiece(cellsByPosition, active, { ...active, ...landing }, 'is-ghost');
      }
      drawPiece(cellsByPosition, active, active, 'is-current-piece');
    }

    stats.textContent = `Score ${game.score}  ·  Lines ${game.clearedLines}`;
    if (game.gameOver) {
      message.classList.add('is-game-over');
      message.replaceChildren(gameOverLabel, retryButton);
      message.hidden = false;
    } else if (game.lastCleared > 0) {
      message.classList.remove('is-game-over');
      message.textContent = `${game.lastCleared} line(s) cleared`;
      message.hidden = false;
    } else {
      message.classList.remove('is-game-over');
      message.textContent = '';
      message.hidden = true;
    }
  }

  return { element: section, touchTarget: matrix, statsElement: stats, render };
}
