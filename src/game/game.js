import { TETRA_CUBES } from './tetra-cubes.js';
import {
  getBasePieceOrientation,
  getPieceOrientation,
  getPieceOrientationForCells,
  getTransformedPieceOrientation,
} from './piece-orientations.js';

export const GRID_WIDTH = 5;
export const GRID_HEIGHT = 12;
export const BOARD_COUNT = 3;
export const PIECE_COLORS = ['#f5d547', '#368cff', '#42d17a', '#f04f55'];
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const SPAWN_DELAY_MS = 100;

export function getEndlessGravityIntervalMs(lineClearEvents) {
  const clearCount = Math.max(0, Math.floor(lineClearEvents));
  if (clearCount <= 10) {
    return 2000 - clearCount * 100;
  }
  return Math.round(Math.max(823, 1000 - (clearCount - 10) * (177 / 5)));
}

export function getLineClearScore(lineCount) {
  const scores = [0, 250, 1125, 2813, 6750];
  const count = Math.max(0, Math.floor(lineCount));
  if (count <= 4) {
    return scores[count];
  }
  return roundHalfAwayFromZero(800 * 2.5 * 1.5 ** (count - 1));
}

export function getComboBonus(combo) {
  const bonuses = [0, 188, 563, 1266, 2531];
  const count = Math.max(0, Math.floor(combo));
  if (count <= 4) {
    return bonuses[count];
  }
  return roundHalfAwayFromZero(250 * (1.5 ** count - 1) * 0.75);
}

const modulo = (value, divisor) => ((value % divisor) + divisor) % divisor;
const roundHalfAwayFromZero = (value) =>
  Math.sign(value) * Math.round(Math.abs(value));

function getMaxDepth(orientation) {
  return Math.max(...orientation.cells.map(([, , depth]) => depth));
}

function getWorldBoard(position, depth, maxDepth) {
  const offset =
    maxDepth === 2
      ? depth + position.s - 1
      : maxDepth === 1
        ? depth + (position.s === -1 ? -1 : 0)
        : position.s * depth;
  return modulo(position.w + offset, BOARD_COUNT);
}

function getDirectionForDepth(direction, orientation) {
  const maxDepth = getMaxDepth(orientation);
  if (maxDepth === 0) {
    return 0;
  }
  if (maxDepth === 1) {
    return direction === -1 ? -1 : 1;
  }
  return Math.max(-1, Math.min(1, direction));
}

export function createGrid() {
  return Array.from({ length: GRID_WIDTH }, () =>
    Array.from({ length: GRID_HEIGHT }, () => Array(BOARD_COUNT).fill(null)),
  );
}

function createPiece(definition) {
  const orientation = getBasePieceOrientation(definition.id);
  if (!orientation) {
    throw new Error(`Missing base orientation for piece ${definition.id}.`);
  }
  return {
    id: definition.id,
    orientationKey: orientation.key,
    cells: orientation.cells.map(([x, y, depth]) => [x, y, depth]),
    color: PIECE_COLORS[Math.floor(Math.random() * PIECE_COLORS.length)],
  };
}

function createBag() {
  const bag = [...TETRA_CUBES];
  for (let index = bag.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [bag[index], bag[randomIndex]] = [bag[randomIndex], bag[index]];
  }
  return bag;
}

function createInitialQueue(bagEnabled) {
  if (!bagEnabled) {
    return [...TETRA_CUBES]
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map(createPiece);
  }
  return createBag().slice(0, 3).map(createPiece);
}

export function getWorldCells(piece, position) {
  const maxDepth = Math.max(...piece.cells.map(([, , depth]) => depth));
  return piece.cells.map(([x, y, d]) => ({
    x: position.x + x,
    y: position.y + y,
    d,
    w: getWorldBoard(position, d, maxDepth),
  }));
}

export function canPlace(grid, piece, position) {
  if (
    !piece ||
    !position ||
    ![-1, 0, 1].includes(position.s) ||
    piece.cells.length === 0
  ) {
    return false;
  }

  const maxDepth = Math.max(...piece.cells.map(([, , depth]) => depth));
  const occupied = new Set();
  for (const [x, y, d] of piece.cells) {
    if (!Number.isInteger(d) || d < 0 || d >= BOARD_COUNT) {
      return false;
    }

    const cellX = position.x + x;
    const cellY = position.y + y;
    const cellW = getWorldBoard(position, d, maxDepth);
    if (
      cellX < 0 ||
      cellX >= GRID_WIDTH ||
      cellY < 0 ||
      cellY >= GRID_HEIGHT ||
      grid[cellX][cellY][cellW] !== null
    ) {
      return false;
    }

    const key = `${cellX},${cellY},${cellW}`;
    if (occupied.has(key)) {
      return false;
    }
    occupied.add(key);
  }

  return true;
}

function getOrientationForPiece(piece) {
  const orientation =
    getPieceOrientation(piece.id, piece.orientationKey) ??
    getPieceOrientationForCells(piece.id, piece.cells);
  if (!orientation) {
    throw new Error(`Missing orientation for piece ${piece.id}.`);
  }
  return orientation;
}

function spawnPiece(game, piece) {
  game.lockDeadline = null;
  game.lockResets = 0;
  const orientation = getOrientationForPiece(piece);
  const maxX = Math.max(...orientation.cells.map(([x]) => x));
  const maxY = Math.max(...orientation.cells.map(([, y]) => y));
  const spawn = {
    ...piece,
    orientationKey: orientation.key,
    cells: orientation.cells.map(([x, y, depth]) => [x, y, depth]),
    x: Math.floor((GRID_WIDTH - maxX - 1) / 2),
    y: GRID_HEIGHT - maxY - 2,
    w: 1,
    s: getMaxDepth(orientation) === 1 ? 1 : 0,
  };

  const xPositions = Array.from({ length: GRID_WIDTH - maxX }, (_, x) => x).sort(
    (left, right) =>
      Math.abs(left - spawn.x) - Math.abs(right - spawn.x) || left - right,
  );
  const wPositions = Array.from({ length: BOARD_COUNT }, (_, offset) =>
    modulo(spawn.w - offset, BOARD_COUNT),
  );

  for (const w of wPositions) {
    for (let y = spawn.y; y >= 0; y -= 1) {
      for (const x of xPositions) {
        const candidate = { ...spawn, x, y, w };
        if (canPlace(game.grid, candidate, candidate)) {
          game.active = candidate;
          return true;
        }
      }
    }
  }

  game.active = null;
  game.gameOver = true;
  return false;
}

function spawnNextPiece(game) {
  if (game.queue.length === 0) {
    if (game.bagEnabled) {
      if (game.bag.length === 0) {
        game.bag = createBag();
      }
      game.queue.push(createPiece(game.bag.shift()));
    } else {
      game.queue.push(createPiece(TETRA_CUBES[Math.floor(Math.random() * TETRA_CUBES.length)]));
    }
  }

  const next = game.queue.shift();
  if (game.bagEnabled) {
    if (game.bag.length === 0) {
      game.bag = createBag();
    }
    game.queue.push(createPiece(game.bag.shift()));
  } else {
    game.queue.push(createPiece(TETRA_CUBES[Math.floor(Math.random() * TETRA_CUBES.length)]));
  }
  return spawnPiece(game, next);
}

export function createGame({ scoreEnabled = true, bagEnabled = true } = {}) {
  const bag = bagEnabled ? createBag() : [];
  const queue = bagEnabled
    ? bag.splice(0, 3).map(createPiece)
    : createInitialQueue(false);
  const game = {
    grid: createGrid(),
    queue,
    bag,
    bagEnabled,
    active: null,
    heldPiece: null,
    canHold: true,
    score: 0,
    scoreEnabled,
    clearedLines: 0,
    lineClearEvents: 0,
    gameOver: false,
    lastCleared: 0,
    lockDeadline: null,
    lockResets: 0,
    spawnDeadline: null,
    combo: 0,
    foldSpin: false,
  };
  spawnNextPiece(game);
  return game;
}

function transformActive(game, action) {
  if (!game.active || game.gameOver) {
    return false;
  }

  const currentOrientation = getOrientationForPiece(game.active);
  const orientation = getTransformedPieceOrientation(
    game.active.id,
    currentOrientation.key,
    action,
  );
  if (!orientation) {
    return false;
  }

  let x = game.active.x;
  let y = game.active.y;
  if (action.startsWith('rotate-')) {
    const currentMaxX = Math.max(
      ...currentOrientation.cells.map(([cellX]) => cellX),
    );
    const currentMaxY = Math.max(
      ...currentOrientation.cells.map(([, cellY]) => cellY),
    );
    const maxX = Math.max(...orientation.cells.map(([cellX]) => cellX));
    const maxY = Math.max(...orientation.cells.map(([, cellY]) => cellY));
    x += roundHalfAwayFromZero((currentMaxX - maxX) / 2);
    y += roundHalfAwayFromZero((currentMaxY - maxY) / 2);
    x = Math.max(0, Math.min(x, GRID_WIDTH - maxX - 1));
    y = Math.max(0, Math.min(y, GRID_HEIGHT - maxY - 1));
  }

  const next = {
    ...game.active,
    x,
    y,
    orientationKey: orientation.key,
    cells: orientation.cells.map(([x, y, depth]) => [x, y, depth]),
    s: getDirectionForDepth(game.active.s, orientation),
  };
  if (!canPlace(game.grid, next, next)) {
    return false;
  }

  if (action.startsWith('fold-')) {
    game.foldSpin = true;
  } else {
    game.foldSpin = false;
  }
  game.active = next;
  return true;
}

export function movePiece(game, { dx = 0, dw = 0 }) {
  if (!game.active || game.gameOver) {
    return false;
  }

  const next = {
    ...game.active,
    x: game.active.x + dx,
    w: modulo(game.active.w + dw, BOARD_COUNT),
  };
  if (!canPlace(game.grid, next, next)) {
    return false;
  }

  game.foldSpin = false;
  game.active = next;
  return true;
}

export function setDirection(game, direction) {
  if (!game.active || game.gameOver || ![-1, 1].includes(direction)) {
    return false;
  }

  if (direction === game.active.s) {
    return false;
  }

  const orientation = getOrientationForPiece(game.active);
  const maxDepth = getMaxDepth(orientation);
  const nextDirection =
    maxDepth === 0
      ? 0
      : maxDepth === 1
        ? direction
        : Math.max(-1, Math.min(1, game.active.s + direction));
  if (nextDirection === game.active.s) {
    return false;
  }

  const next = {
    ...game.active,
    s: nextDirection,
  };
  if (!canPlace(game.grid, next, next)) {
    return false;
  }

  game.foldSpin = false;
  game.active = next;
  return true;
}

export function rotatePieceXY(game, direction) {
  if (![1, -1].includes(direction) || !game.active) {
    return false;
  }

  return transformActive(game, direction === 1 ? 'rotate-positive' : 'rotate-negative');
}

export function foldPiece(game, direction) {
  if (![1, -1].includes(direction)) {
    return false;
  }

  return transformActive(game, direction === 1 ? 'fold-positive' : 'fold-negative');
}

export function findLandingPath(grid, piece) {
  if (!piece || !canPlace(grid, piece, piece)) {
    return [];
  }

  const start = { x: piece.x, y: piece.y, w: piece.w };
  const startKey = `${start.x},${start.y},${start.w}`;
  const positions = new Map([[startKey, start]]);
  const parents = new Map([[startKey, null]]);
  const pending = [start];

  for (let index = 0; index < pending.length; index += 1) {
    const current = pending[index];
    const currentKey = `${current.x},${current.y},${current.w}`;
    const candidates = [
      { x: current.x, y: current.y - 1, w: current.w },
      { x: current.x - 1, y: current.y, w: current.w },
      { x: current.x + 1, y: current.y, w: current.w },
      { x: current.x, y: current.y, w: modulo(current.w - 1, BOARD_COUNT) },
      { x: current.x, y: current.y, w: modulo(current.w + 1, BOARD_COUNT) },
    ];

    for (const candidate of candidates) {
      const key = `${candidate.x},${candidate.y},${candidate.w}`;
      if (positions.has(key) || !canPlace(grid, piece, { ...candidate, s: piece.s })) {
        continue;
      }
      positions.set(key, candidate);
      parents.set(key, currentKey);
      pending.push(candidate);
    }
  }

  const target = [...positions.values()]
    .filter((position) => position.x === start.x && position.w === start.w)
    .reduce((lowest, position) => (position.y < lowest.y ? position : lowest), start);
  const path = [];
  let cursor = `${target.x},${target.y},${target.w}`;
  while (cursor !== null) {
    path.push(positions.get(cursor));
    cursor = parents.get(cursor);
  }
  return path.reverse();
}

export function getCompleteRows(grid) {
  const complete = [];
  for (let y = 0; y < GRID_HEIGHT; y += 1) {
    let full = true;
    for (let x = 0; x < GRID_WIDTH && full; x += 1) {
      for (let w = 0; w < BOARD_COUNT; w += 1) {
        if (grid[x][y][w] === null) {
          full = false;
          break;
        }
      }
    }
    if (full) {
      complete.push(y);
    }
  }
  return complete;
}

export function clearCompletedLines(grid) {
  const completedRows = new Set(getCompleteRows(grid));
  if (completedRows.size === 0) {
    return 0;
  }

  for (let x = 0; x < GRID_WIDTH; x += 1) {
    for (let w = 0; w < BOARD_COUNT; w += 1) {
      const remaining = grid[x]
        .filter((_, y) => !completedRows.has(y))
        .map((row) => row[w]);
      for (let y = 0; y < GRID_HEIGHT; y += 1) {
        grid[x][y][w] = remaining[y] ?? null;
      }
    }
  }

  return completedRows.size;
}

export function softDrop(game) {
  if (!game.active || game.gameOver) {
    return false;
  }

  const next = { ...game.active, y: game.active.y - 1 };
  if (!canPlace(game.grid, next, next)) {
    return false;
  }

  game.active = next;
  game.foldSpin = false;
  if (game.scoreEnabled) {
    game.score += 1;
  }
  return true;
}

export function hardDrop(game) {
  if (!game.active || game.gameOver) {
    return false;
  }

  const path = findLandingPath(game.grid, game.active);
  if (path.length === 0) {
    return false;
  }

  const landing = { ...game.active, ...path[path.length - 1] };
  const dropCells = Math.max(0, game.active.y - landing.y);
  lockPiece(game, landing);
  if (game.scoreEnabled) {
    game.score += dropCells * 2;
  }
  return true;
}

function lockPiece(game, piece, now = Date.now()) {
  for (const cell of getWorldCells(piece, piece)) {
    game.grid[cell.x][cell.y][cell.w] = {
      id: piece.id,
      color: piece.color,
    };
  }

  game.lastCleared = clearCompletedLines(game.grid);
  game.clearedLines += game.lastCleared;
  if (game.lastCleared > 0) {
    game.lineClearEvents += 1;
    game.combo += 1;
    if (game.scoreEnabled) {
      game.score += getLineClearScore(game.lastCleared);
      game.score += getComboBonus(game.combo);
      if (game.foldSpin) {
        game.score += 2250;
      }
      const perfectlyClear = game.grid.every((column) =>
        column.every((row) => row.every((cell) => cell === null)),
      );
      if (perfectlyClear) {
        game.score += 18984;
      }
    }
  } else {
    game.combo = 0;
    game.foldSpin = false;
  }
  game.active = null;
  game.canHold = true;
  game.lockDeadline = null;
  game.lockResets = 0;
  game.foldSpin = false;
  game.spawnDeadline = now + SPAWN_DELAY_MS;
}

function isGrounded(game, piece = game.active) {
  return !canPlace(game.grid, piece, { ...piece, y: piece.y - 1 });
}

export function refreshLockDelay(game, now = Date.now()) {
  if (!game.active || game.gameOver || !isGrounded(game)) {
    game.lockDeadline = null;
    game.lockResets = 0;
    return false;
  }

  if (game.lockDeadline === null || game.lockDeadline === undefined) {
    game.lockDeadline = now + LOCK_DELAY_MS;
    return true;
  }

  if (game.lockResets < MAX_LOCK_RESETS) {
    game.lockDeadline = now + LOCK_DELAY_MS;
    game.lockResets += 1;
    return true;
  }

  return false;
}

export function processLockDelay(game, now = Date.now()) {
  if (
    !game.active ||
    game.gameOver ||
    game.lockDeadline === null ||
    game.lockDeadline === undefined ||
    now < game.lockDeadline
  ) {
    return false;
  }

  lockPiece(game, game.active, now);
  return true;
}

export function processSpawnDelay(game, now = Date.now()) {
  if (
    game.spawnDeadline === null ||
    game.spawnDeadline === undefined ||
    now < game.spawnDeadline
  ) {
    return false;
  }

  game.spawnDeadline = null;
  spawnNextPiece(game);
  return true;
}

export function tickGravity(game, now = Date.now()) {
  if (!game.active || game.gameOver) {
    return false;
  }

  const next = { ...game.active, y: game.active.y - 1 };
  if (canPlace(game.grid, next, next)) {
    game.active = next;
    game.lockDeadline = isGrounded(game, next) ? now + LOCK_DELAY_MS : null;
    game.lockResets = 0;
    return true;
  }

  if (game.lockDeadline === null || game.lockDeadline === undefined) {
    game.lockDeadline = now + LOCK_DELAY_MS;
    return true;
  }

  processLockDelay(game, now);
  return true;
}

export function holdPiece(game) {
  if (!game.active || !game.canHold || game.gameOver) {
    return false;
  }

  const current = {
    id: game.active.id,
    orientationKey: game.active.orientationKey,
    cells: game.active.cells.map(([x, y, d]) => [x, y, d]),
    color: game.active.color,
  };
  if (game.heldPiece) {
    const held = game.heldPiece;
    game.heldPiece = current;
    spawnPiece(game, held);
  } else {
    game.heldPiece = current;
    game.active = null;
    spawnNextPiece(game);
  }
  game.lockDeadline = null;
  game.lockResets = 0;
  game.canHold = false;
  game.foldSpin = false;
  return true;
}

export function restartGame(game) {
  const fresh = createGame({
    scoreEnabled: game.scoreEnabled,
    bagEnabled: game.bagEnabled,
  });
  Object.assign(game, fresh);
}
