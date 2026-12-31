import assert from 'node:assert/strict';
import test from 'node:test';
import { attachKeyboardInput } from '../src/input/keyboard.js';
import { attachBoardTouchInput } from '../src/input/board-touch.js';
import {
  BOARD_COUNT,
  GRID_HEIGHT,
  GRID_WIDTH,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  SPAWN_DELAY_MS,
  clearCompletedLines,
  createGame,
  createGrid,
  findLandingPath,
  foldPiece,
  getEndlessGravityIntervalMs,
  getComboBonus,
  getLineClearScore,
  getWorldCells,
  hardDrop,
  holdPiece,
  movePiece,
  processLockDelay,
  processSpawnDelay,
  refreshLockDelay,
  restartGame,
  rotatePieceXY,
  setDirection,
  softDrop,
  tickGravity,
} from '../src/game/game.js';
import {
  getBasePieceOrientation,
  getPieceOrientations,
  getTransformedPieceOrientation,
} from '../src/game/piece-orientations.js';
import { TETRA_CUBES } from '../src/game/tetra-cubes.js';
import { getCellProjections } from '../src/render/unfolded-board.js';

function createActive(game, id, { x = 1, y = 5, w = 1, s = 1 } = {}) {
  const definition = TETRA_CUBES.find((piece) => piece.id === id);
  game.active = {
    ...definition,
    cells: definition.cells.map(([cellX, cellY, depth]) => [cellX, cellY, depth]),
    color: '#f5d547',
    x,
    y,
    w,
    s,
  };
}

function createTwoRowClearGame(scoreEnabled = true) {
  const game = createGame({ scoreEnabled });
  game.grid = createGrid();

  for (const y of [0, 1]) {
    for (let x = 0; x < GRID_WIDTH; x += 1) {
      for (let w = 0; w < BOARD_COUNT; w += 1) {
        if (!(x < 2 && w === 0)) {
          game.grid[x][y][w] = { id: 'test', color: '#555' };
        }
      }
    }
  }

  game.active = {
    id: 'test-square',
    cells: [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
    color: '#f5d547',
    x: 0,
    y: 0,
    w: 0,
    s: 1,
  };
  return game;
}

test('branch protruding cell maps to the neighboring w board in either direction', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'branch');

  const frontCells = getWorldCells(game.active, game.active);
  assert.equal(frontCells.filter((cell) => cell.d === 0).length, 3);
  assert.equal(frontCells.find((cell) => cell.d === 1).w, 2);

  assert.equal(setDirection(game, -1), true);
  assert.equal(game.active.s, -1);
  const backCells = getWorldCells(game.active, game.active);
  assert.ok(backCells.filter((cell) => cell.d === 1).every((cell) => cell.w === 1));
  assert.ok(backCells.filter((cell) => cell.d === 0).every((cell) => cell.w === 0));

  assert.equal(setDirection(game, 1), true);
  assert.equal(game.active.s, 1);
  assert.equal(
    getWorldCells(game.active, game.active).find((cell) => cell.d === 1).w,
    2,
  );
});

test('positive z keeps the single branch cell on the reference board', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'branch', { w: 1, s: 1 });

  assert.equal(setDirection(game, -1), true);
  const referenceCells = getWorldCells(game.active, game.active).filter((cell) => cell.w === 1);
  assert.equal(referenceCells.length, 1);
  assert.equal(referenceCells[0].d, 1);
});

test('flat pieces stay on the current w axis and ignore W/S movement', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T', { s: 0 });

  assert.equal(setDirection(game, 1), false);
  assert.equal(setDirection(game, -1), false);
  assert.ok(getWorldCells(game.active, game.active).every((cell) => cell.w === 1));
});

test('two-depth pieces move through the center between front and back', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T', { s: 0 });

  assert.equal(foldPiece(game, 1), true);
  assert.equal(Math.max(...game.active.cells.map(([, , depth]) => depth)), 2);
  const centerCells = getWorldCells(game.active, game.active);
  assert.equal(centerCells.find((cell) => cell.d === 0).w, 0);
  assert.equal(centerCells.find((cell) => cell.d === 1).w, 1);
  assert.equal(centerCells.find((cell) => cell.d === 2).w, 2);

  assert.equal(setDirection(game, 1), true);
  assert.equal(game.active.s, 1);
  assert.equal(getWorldCells(game.active, game.active).find((cell) => cell.d === 0).w, 1);
  assert.equal(setDirection(game, -1), true);
  assert.equal(game.active.s, 0);
  assert.equal(getWorldCells(game.active, game.active).find((cell) => cell.d === 1).w, 1);
  assert.equal(setDirection(game, -1), true);
  assert.equal(game.active.s, -1);
  assert.equal(setDirection(game, 1), true);
  assert.equal(game.active.s, 0);
});

test('spawn centers flat and two-depth pieces and keeps one-depth pieces straddling w', () => {
  const baseT = getBasePieceOrientation('T');
  const baseBranch = getBasePieceOrientation('branch');
  const foldedT = getTransformedPieceOrientation('T', baseT.key, 'fold-positive');
  const pieces = [
    { id: 'T', orientation: baseT, direction: 0 },
    { id: 'branch', orientation: baseBranch, direction: 1 },
    { id: 'T', orientation: foldedT, direction: 0 },
  ];

  for (const { id, orientation, direction } of pieces) {
    const game = createGame();
    game.grid = createGrid();
    createActive(game, 'I', { s: 0 });
    game.heldPiece = {
      id,
      orientationKey: orientation.key,
      cells: orientation.cells.map(([x, y, depth]) => [x, y, depth]),
      color: '#368cff',
    };

    assert.equal(holdPiece(game), true);
    assert.equal(game.active.s, direction);
  }
});

test('spawn searches alternate positions on the reference w board first', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T');
  const orientation = getBasePieceOrientation('I');
  game.heldPiece = {
    id: 'I',
    orientationKey: orientation.key,
    cells: orientation.cells.map(([x, y, depth]) => [x, y, depth]),
    color: '#368cff',
  };

  for (let y = 0; y < GRID_HEIGHT; y += 1) {
    game.grid[0][y][1] = { id: 'block', color: '#555' };
  }

  assert.equal(holdPiece(game), true);
  assert.equal(game.gameOver, false);
  assert.equal(game.active.w, 1);
  assert.equal(game.active.x, 1);
  assert.equal(game.active.y, 11);
});

test('spawn searches other w boards after the reference board is full', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'I', { s: 0 });
  const orientation = getBasePieceOrientation('T');
  game.heldPiece = {
    id: 'T',
    orientationKey: orientation.key,
    cells: orientation.cells.map(([x, y, depth]) => [x, y, depth]),
    color: '#368cff',
  };

  for (let x = 0; x < GRID_WIDTH; x += 1) {
    for (let y = 0; y < GRID_HEIGHT; y += 1) {
      game.grid[x][y][1] = { id: 'block', color: '#555' };
    }
  }

  assert.equal(holdPiece(game), true);
  assert.equal(game.gameOver, false);
  assert.equal(game.active.w, 0);
});

test('gravity tick moves an active piece down by one cell', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T', { y: 5, s: 0 });

  assert.equal(tickGravity(game), true);
  assert.equal(game.active.y, 4);
});

test('gravity tick locks a blocked piece and spawns the next one after a delay', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T', { y: 0, s: 0 });
  const previous = game.active;
  const lockedCells = getWorldCells(previous, previous);

  assert.equal(tickGravity(game, 1000), true);
  assert.equal(game.active, previous);
  assert.equal(game.lockDeadline, 1000 + LOCK_DELAY_MS);
  assert.equal(processLockDelay(game, 1000 + LOCK_DELAY_MS - 1), false);
  assert.equal(game.active, previous);
  assert.equal(processLockDelay(game, 1000 + LOCK_DELAY_MS), true);
  assert.equal(game.active, null);
  assert.equal(processSpawnDelay(game, 1000 + LOCK_DELAY_MS + SPAWN_DELAY_MS - 1), false);
  assert.equal(processSpawnDelay(game, 1000 + LOCK_DELAY_MS + SPAWN_DELAY_MS), true);
  assert.notEqual(game.active, null);
  assert.equal(game.gameOver, false);
  for (const cell of lockedCells) {
    assert.equal(game.grid[cell.x][cell.y][cell.w]?.id, 'T');
  }
});

test('grounded movement resets lock delay up to its reset limit', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T', { y: 0, s: 0 });
  let now = 1000;

  assert.equal(refreshLockDelay(game, now), true);
  for (let reset = 0; reset < MAX_LOCK_RESETS; reset += 1) {
    assert.equal(movePiece(game, { dx: reset % 2 === 0 ? 1 : -1 }), true);
    now += 100;
    assert.equal(refreshLockDelay(game, now), true);
  }

  assert.equal(game.lockResets, MAX_LOCK_RESETS);
  const cappedDeadline = game.lockDeadline;
  assert.equal(movePiece(game, { dx: -1 }), true);
  assert.equal(refreshLockDelay(game, now + 100), false);
  assert.equal(game.lockDeadline, cappedDeadline);
  assert.equal(processLockDelay(game, cappedDeadline), true);
});

test('folding a three-wide piece distributes cells across all three boards', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T');

  assert.equal(foldPiece(game, 1), true);
  const occupiedBoards = new Set(
    getWorldCells(game.active, game.active).map((cell) => cell.w),
  );
  assert.deepEqual([...occupiedBoards].sort(), [0, 1, 2]);
});

test('repeated folds keep the piece reference position fixed', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T', { x: 1, y: 5 });
  const { x, y } = game.active;
  const w = game.active.w;

  for (const direction of [1, 1, -1, -1]) {
    assert.equal(foldPiece(game, direction), true);
    assert.equal(game.active.x, x);
    assert.equal(game.active.y, y);
    assert.equal(game.active.w, w);
  }
});

test('WASD movement does not start keyboard repeat timers', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T');
  let handleKeyDown;
  const target = {
    addEventListener: (_type, listener) => {
      handleKeyDown = listener;
    },
    removeEventListener: () => {},
  };
  const originalSetTimeout = globalThis.setTimeout;
  let timeoutCalls = 0;
  globalThis.setTimeout = () => {
    timeoutCalls += 1;
    return 0;
  };
  try {
    attachKeyboardInput(game, () => {}, target);
    handleKeyDown({
      key: 'a',
      code: 'KeyA',
      repeat: false,
      preventDefault: () => {},
    });
  } finally {
    globalThis.setTimeout = originalSetTimeout;
  }

  assert.equal(timeoutCalls, 0);
});

test('Q folds using the physical key even when the keyboard layout reports another character', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T');
  let handleKeyDown;
  let prevented = false;
  let rendered = 0;
  const target = {
    addEventListener: (_type, listener) => {
      handleKeyDown = listener;
    },
    removeEventListener: () => {},
  };
  attachKeyboardInput(game, () => {
    rendered += 1;
  }, target);

  handleKeyDown({
    key: 'ㅂ',
    code: 'KeyQ',
    repeat: false,
    preventDefault: () => {
      prevented = true;
    },
  });

  assert.ok(game.active.cells.some(([, , depth]) => depth > 0));
  assert.equal(prevented, true);
  assert.equal(rendered, 1);
});

test('Escape returns to the menu without changing the game state', () => {
  const game = createGame();
  let handleKeyDown;
  let prevented = false;
  let rendered = 0;
  let exited = 0;
  const target = {
    addEventListener: (_type, listener) => {
      handleKeyDown = listener;
    },
    removeEventListener: () => {},
  };
  attachKeyboardInput(game, () => {
    rendered += 1;
  }, target, () => {
    exited += 1;
  });

  handleKeyDown({
    key: 'Escape',
    code: 'Escape',
    repeat: false,
    preventDefault: () => {
      prevented = true;
    },
  });

  assert.equal('paused' in game, false);
  assert.equal(prevented, true);
  assert.equal(rendered, 0);
  assert.equal(exited, 1);
});

test('board swipes move X, rotate clockwise, hard-drop, and taps select W', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T');
  const handlers = new Map();
  let rendered = 0;
  let targetW = 2;
  let targetRow = 1;
  const matrix = {
    ownerDocument: {
      elementFromPoint: () => ({
        closest: () => ({ dataset: { w: String(targetW), row: String(targetRow) } }),
      }),
    },
    querySelector: () => null,
    addEventListener: (type, listener) => handlers.set(type, listener),
    removeEventListener: () => {},
    setPointerCapture: () => {},
  };
  attachBoardTouchInput(game, () => {
    rendered += 1;
  }, matrix);

  function touch(type, pointerId, x, y) {
    handlers.get(type)({
      pointerType: 'touch',
      isPrimary: true,
      pointerId,
      clientX: x,
      clientY: y,
      target: { closest: () => null },
      preventDefault() {},
    });
  }

  touch('pointerdown', 1, 100, 100);
  touch('pointerup', 1, 140, 100);
  assert.equal(game.active.x, 2);

  const cellsBeforeRotation = structuredClone(game.active.cells);
  touch('pointerdown', 2, 100, 100);
  touch('pointermove', 2, 100, 60);
  assert.notDeepEqual(game.active.cells, cellsBeforeRotation);
  touch('pointerup', 2, 100, 60);

  touch('pointerdown', 3, 100, 100);
  touch('pointerup', 3, 100, 140);
  assert.ok(game.grid.some((column) => column.some((row) => row.some(Boolean))));

  createActive(game, 'branch', { w: 1, s: 1 });
  targetRow = 0;
  touch('pointerdown', 4, 100, 100);
  touch('pointerup', 4, 100, 100);
  assert.equal(game.active.w, 2);
  assert.equal(game.active.s, 1);

  targetRow = 2;
  touch('pointerdown', 5, 100, 100);
  touch('pointerup', 5, 100, 100);
  assert.equal(game.active.s, -1);
  assert.equal(rendered, 5);
});

test('held horizontal swipes repeat and recognize direction changes', async () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T', { x: 0 });
  const handlers = new Map();
  let rendered = 0;
  const matrix = {
    ownerDocument: { elementFromPoint: () => null },
    querySelector: () => null,
    addEventListener: (type, listener) => handlers.set(type, listener),
    removeEventListener: () => {},
    setPointerCapture: () => {},
  };
  attachBoardTouchInput(game, () => {
    rendered += 1;
  }, matrix);

  function touch(type, x) {
    handlers.get(type)({
      pointerType: 'touch',
      isPrimary: true,
      pointerId: 1,
      clientX: x,
      clientY: 100,
      target: { closest: () => null },
      preventDefault() {},
    });
  }

  touch('pointerdown', 100);
  touch('pointermove', 130);
  assert.equal(game.active.x, 1);
  await new Promise((resolve) => setTimeout(resolve, 330));
  assert.equal(game.active.x, 2);

  touch('pointermove', 100);
  assert.equal(game.active.x, 1);
  touch('pointerup', 100);
  const xAfterRelease = game.active.x;
  await new Promise((resolve) => setTimeout(resolve, 170));
  assert.equal(game.active.x, xAfterRelease);
  assert.ok(rendered >= 2);
});

test('a downward general drag only hard-drops on release and can be canceled', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T');
  const handlers = new Map();
  const matrix = {
    ownerDocument: { elementFromPoint: () => null },
    querySelector: () => null,
    addEventListener: (type, listener) => handlers.set(type, listener),
    removeEventListener: () => {},
    setPointerCapture: () => {},
  };
  attachBoardTouchInput(game, () => {}, matrix);

  function touch(type, pointerId, y) {
    handlers.get(type)({
      pointerType: 'touch',
      isPrimary: true,
      pointerId,
      clientX: 100,
      clientY: y,
      target: { closest: () => null },
      preventDefault() {},
    });
  }

  const cellsBeforeDownwardSwipe = structuredClone(game.active.cells);
  touch('pointerdown', 1, 100);
  touch('pointermove', 1, 130);
  assert.equal(game.grid.some((column) => column.some((row) => row.some(Boolean))), false);
  touch('pointermove', 1, 100);
  assert.deepEqual(game.active.cells, cellsBeforeDownwardSwipe);
  assert.equal(game.grid.some((column) => column.some((row) => row.some(Boolean))), false);
  touch('pointermove', 1, 130);
  touch('pointerup', 1, 130);
  assert.equal(game.grid.some((column) => column.some((row) => row.some(Boolean))), false);

  touch('pointerdown', 2, 100);
  touch('pointermove', 2, 130);
  assert.equal(game.grid.some((column) => column.some((row) => row.some(Boolean))), false);
  touch('pointerup', 2, 130);
  assert.ok(game.grid.some((column) => column.some((row) => row.some(Boolean))));
});

test('touching the active piece yaws it and vertical drags move it along Z', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'branch', { s: -1 });
  const handlers = new Map();
  let rendered = 0;
  const activeCell = {
    closest: (selector) =>
      selector ===
      '.board-panel.is-reference .board-cell.is-current-piece, .board-panel.is-reference .board-cell.is-protruding'
        ? activeCell
        : null,
  };
  const tapBoard = { dataset: { w: '1', row: '2' } };
  const matrix = {
    ownerDocument: {
      elementFromPoint: () => ({
        closest: (selector) =>
          selector === '.board-panel[data-w], .board-column-label[data-w]'
            ? tapBoard
            : null,
      }),
    },
    querySelector: () => null,
    addEventListener: (type, listener) => handlers.set(type, listener),
    removeEventListener: () => {},
    setPointerCapture: () => {},
  };
  attachBoardTouchInput(game, () => {
    rendered += 1;
  }, matrix);

  function touch(type, pointerId, x, y) {
    handlers.get(type)({
      pointerType: 'touch',
      isPrimary: true,
      pointerId,
      clientX: x,
      clientY: y,
      target: activeCell,
      preventDefault() {},
    });
  }

  const originalCells = structuredClone(game.active.cells);
  touch('pointerdown', 1, 100, 100);
  touch('pointerup', 1, 100, 100);
  assert.notDeepEqual(game.active.cells, originalCells);

  touch('pointerdown', 2, 100, 100);
  touch('pointerup', 2, 60, 100);
  assert.deepEqual(game.active.cells, originalCells);

  touch('pointerdown', 3, 100, 100);
  touch('pointerup', 3, 100, 60);
  assert.equal(game.active.s, 1);

  touch('pointerdown', 4, 100, 100);
  touch('pointerup', 4, 100, 140);
  assert.equal(game.active.s, -1);

  const cellsBeforeProjectedTap = structuredClone(game.active.cells);
  const projectedCell = { closest: () => null };
  handlers.get('pointerdown')({
    pointerType: 'touch',
    isPrimary: true,
    pointerId: 5,
    clientX: 100,
    clientY: 100,
    target: projectedCell,
    preventDefault() {},
  });
  handlers.get('pointerup')({
    pointerType: 'touch',
    isPrimary: true,
    pointerId: 5,
    clientX: 100,
    clientY: 100,
    target: projectedCell,
    preventDefault() {},
  });
  assert.equal(game.active.s, -1);
  assert.deepEqual(game.active.cells, cellsBeforeProjectedTap);
  assert.equal(rendered, 4);
});

test('touching within one cell of an active cell is accepted on the focused board', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'branch', { s: -1 });
  const handlers = new Map();
  const cell = {
    getBoundingClientRect: () => ({
      left: 100,
      top: 100,
      right: 110,
      bottom: 110,
      width: 10,
      height: 10,
    }),
  };
  const focusedBoard = {
    querySelectorAll: () => [cell],
  };
  const target = {
    closest: (selector) =>
      selector === '.board-panel.is-reference' ? focusedBoard : null,
  };
  const matrix = {
    ownerDocument: { elementFromPoint: () => null },
    querySelector: () => focusedBoard,
    addEventListener: (type, listener) => handlers.set(type, listener),
    removeEventListener: () => {},
    setPointerCapture: () => {},
  };
  attachBoardTouchInput(game, () => {}, matrix);

  function touch(type) {
    handlers.get(type)({
      pointerType: 'touch',
      isPrimary: true,
      pointerId: 1,
      clientX: 91,
      clientY: 105,
      target,
      preventDefault() {},
    });
  }

  const originalCells = structuredClone(game.active.cells);
  touch('pointerdown');
  touch('pointerup');
  assert.notDeepEqual(game.active.cells, originalCells);
});

test('folding the four-wide I piece is cancelled without changing it', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'I', { x: 0 });
  const before = structuredClone(game.active);

  assert.equal(foldPiece(game, 1), false);
  assert.deepEqual(game.active, before);
  assert.equal(Math.max(...game.active.cells.map(([, , depth]) => depth)), 0);
});

test('XY rotation does not drift after a full turn', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'T', { x: 1, y: 5 });
  const original = structuredClone(game.active);

  for (let turn = 0; turn < 4; turn += 1) {
    assert.equal(rotatePieceXY(game, 1), true);
  }
  assert.equal(game.active.x, original.x);
  assert.equal(game.active.y, original.y);
  assert.deepEqual(game.active.cells, original.cells);

  for (let turn = 0; turn < 4; turn += 1) {
    assert.equal(rotatePieceXY(game, -1), true);
  }
  assert.equal(game.active.x, original.x);
  assert.equal(game.active.y, original.y);
  assert.deepEqual(game.active.cells, original.cells);
});

test('two XY rotations return the I piece to its original position near the ceiling', () => {
  for (const direction of [1, -1]) {
    const game = createGame();
    game.grid = createGrid();
    createActive(game, 'I', { x: 0, y: GRID_HEIGHT - 2 });
    const original = structuredClone(game.active);

    assert.equal(rotatePieceXY(game, direction), true);
    assert.ok(
      game.active.cells.every(
        ([, cellY]) => game.active.y + cellY < GRID_HEIGHT,
      ),
    );
    assert.equal(rotatePieceXY(game, direction), true);
    assert.equal(game.active.x, original.x);
    assert.equal(game.active.y, original.y);
    assert.deepEqual(game.active.cells, original.cells);
  }
});

test('a line clears only after all five cells on all three boards are filled', () => {
  const grid = createGrid();
  for (let x = 0; x < GRID_WIDTH; x += 1) {
    for (let w = 0; w < BOARD_COUNT - 1; w += 1) {
      grid[x][0][w] = { id: 'test', color: '#f5d547' };
    }
  }

  assert.equal(clearCompletedLines(grid), 0);
  for (let x = 0; x < GRID_WIDTH; x += 1) {
    grid[x][0][BOARD_COUNT - 1] = { id: 'test', color: '#368cff' };
  }
  assert.equal(clearCompletedLines(grid), 1);
  for (let x = 0; x < GRID_WIDTH; x += 1) {
    for (let w = 0; w < BOARD_COUNT; w += 1) {
      assert.equal(grid[x][0][w], null);
    }
  }
});

test('8-bag mode starts with a unique three-piece preview', () => {
  const bagGame = createGame({ bagEnabled: true });
  const previewIds = bagGame.queue.map((piece) => piece.id);
  assert.equal(previewIds.length, 3);
  assert.equal(new Set(previewIds).size, 3);
  assert.equal(bagGame.bag.length, 4);
});

test('endless gravity slows with clear events and stops increasing after fifteen', () => {
  assert.equal(getEndlessGravityIntervalMs(0), 2000);
  assert.equal(getEndlessGravityIntervalMs(10), 1000);
  assert.equal(getEndlessGravityIntervalMs(15), 823);
  assert.equal(getEndlessGravityIntervalMs(20), 823);
});

test('clearing multiple rows at once counts as one gravity speed step', () => {
  const game = createTwoRowClearGame();
  assert.equal(hardDrop(game), true);
  assert.equal(game.clearedLines, 2);
  assert.equal(game.lineClearEvents, 1);
  assert.equal(game.score, 20297);
});

test('hard drop waits for the next piece spawn delay', () => {
  const game = createGame();
  const beforeLock = Date.now();
  assert.equal(hardDrop(game), true);
  assert.equal(game.active, null);
  assert.equal(game.spawnDeadline >= beforeLock + SPAWN_DELAY_MS, true);

  assert.equal(processSpawnDelay(game, game.spawnDeadline - 1), false);
  assert.equal(processSpawnDelay(game, game.spawnDeadline), true);
  assert.notEqual(game.active, null);
});

test('scoring uses documented line clear and combo values', () => {
  assert.deepEqual(
    [1, 2, 3, 4].map(getLineClearScore),
    [250, 1125, 2813, 6750],
  );
  assert.deepEqual(
    [1, 2, 3, 4].map(getComboBonus),
    [188, 563, 1266, 2531],
  );
});

test('soft drop and hard drop award points only outside practice mode', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'O');
  const startY = game.active.y;
  assert.equal(softDrop(game), true);
  assert.equal(game.active.y, startY - 1);
  assert.equal(game.score, 1);

  const practice = createGame({ scoreEnabled: false });
  practice.grid = createGrid();
  createActive(practice, 'O');
  assert.equal(softDrop(practice), true);
  assert.equal(practice.score, 0);
  assert.equal(hardDrop(practice), true);
  assert.equal(practice.score, 0);
});

test('practice mode counts cleared lines without adding score, including after restart', () => {
  const game = createTwoRowClearGame(false);
  assert.equal(hardDrop(game), true);
  assert.equal(game.clearedLines, 2);
  assert.equal(game.score, 0);

  restartGame(game);
  assert.equal(game.scoreEnabled, false);
  assert.equal(game.score, 0);
});

test('grid has x, y, and w dimensions only, with 180 cells total', () => {
  const grid = createGrid();

  assert.equal(grid.length, GRID_WIDTH);
  assert.equal(GRID_WIDTH, 5);
  assert.equal(grid[0].length, GRID_HEIGHT);
  assert.equal(GRID_HEIGHT, 12);
  assert.equal(grid[0][0].length, BOARD_COUNT);
  assert.equal(BOARD_COUNT, 3);
  assert.equal(grid.flat(2).length, 180);
  assert.equal(Array.isArray(grid[0][0][0]), false);
});

test('piece orientation catalog precomputes unique 3D shapes and exposed faces', () => {
  for (const piece of TETRA_CUBES) {
    const orientations = getPieceOrientations(piece.id);
    const keys = new Set(orientations.map((orientation) => orientation.key));

    assert.ok(orientations.length > 0);
    assert.equal(keys.size, orientations.length);
    for (const orientation of orientations) {
      assert.equal(orientation.cells.length, piece.cells.length);
      assert.equal(orientation.visibleFaces.length, piece.cells.length);
      assert.ok(
        Math.max(...orientation.cells.map(([, , depth]) => depth)) < BOARD_COUNT,
      );

      const occupied = new Set(
        orientation.cells.map((cell) => cell.join(',')),
      );
      for (const [index, [x, y, depth]] of orientation.cells.entries()) {
        const isEmpty = (cellX, cellY, cellDepth) =>
          !occupied.has(`${cellX},${cellY},${cellDepth}`);
        assert.deepEqual(orientation.visibleFaces[index], {
          positiveX: isEmpty(x + 1, y, depth),
          negativeX: isEmpty(x - 1, y, depth),
          positiveY: isEmpty(x, y + 1, depth),
          negativeY: isEmpty(x, y - 1, depth),
          positiveDepth: isEmpty(x, y, depth + 1),
          negativeDepth: isEmpty(x, y, depth - 1),
        });
      }

      for (const drawOrder of Object.values(orientation.drawOrder)) {
        assert.deepEqual(
          [...drawOrder].sort((a, b) => a - b),
          orientation.cells.map((_, index) => index),
        );
      }
    }
  }

  const square = getBasePieceOrientation('O');
  assert.ok(
    square.visibleFaces.every(
      (faces) => Object.values(faces).filter(Boolean).length === 4,
    ),
  );
});

test('branch tetracube has three arms meeting at one cube', () => {
  const branch = TETRA_CUBES.find((piece) => piece.id === 'branch');
  const degrees = branch.cells
    .map(([x, y, depth]) =>
      branch.cells.filter(
        ([otherX, otherY, otherDepth]) =>
          Math.abs(x - otherX) +
            Math.abs(y - otherY) +
            Math.abs(depth - otherDepth) ===
          1,
      ).length,
    )
    .sort((a, b) => a - b);

  assert.deepEqual(degrees, [1, 1, 1, 3]);
});

test('depth-two protrusions appear in their z row and the neighboring W center row', () => {
  const position = { w: 1, s: 0 };

  assert.deepEqual(
    getCellProjections({ d: 0, w: 0 }, position, 2, 1),
    [
      { row: 2, w: 1 },
      { row: 1, w: 0 },
    ],
  );
  assert.deepEqual(
    getCellProjections({ d: 2, w: 2 }, position, 2, 1),
    [
      { row: 0, w: 1 },
      { row: 1, w: 2 },
    ],
  );
});

test('four-wide I orientation has no valid fold transition', () => {
  const base = getBasePieceOrientation('I');

  assert.equal(
    getTransformedPieceOrientation('I', base.key, 'fold-positive'),
    undefined,
  );
  assert.equal(
    getTransformedPieceOrientation('I', base.key, 'fold-negative'),
    undefined,
  );
});

test('screw direction reversal preserves its shape and keeps the preview depth layer on the reference board', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'screw-a', { w: 1, s: 1 });
  const shape = game.active.cells.map((cell) => [...cell]);

  assert.equal(setDirection(game, -1), true);
  assert.equal(game.active.id, 'screw-a');
  assert.deepEqual(game.active.cells, shape);
  const cells = getWorldCells(game.active, game.active);
  assert.ok(cells.filter((cell) => cell.d === 1).every((cell) => cell.w === 1));
  assert.ok(cells.filter((cell) => cell.d === 0).every((cell) => cell.w === 0));
});

test('landing path returns to the target x and reference board at the lowest reachable y', () => {
  const game = createGame();
  game.grid = createGrid();
  createActive(game, 'branch', { x: 1, y: 8, w: 1, s: 1 });

  const path = findLandingPath(game.grid, game.active);
  const landing = path[path.length - 1];
  assert.equal(landing.x, 1);
  assert.equal(landing.w, 1);
  assert.equal(landing.y, 0);
});
