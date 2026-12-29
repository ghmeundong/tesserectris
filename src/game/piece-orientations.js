import { TETRA_CUBES } from './tetra-cubes.js';

const BOARD_COUNT = 3;
const TRANSFORMS = [
  ['rotate-positive', (cells) => rotateCells(cells, 1)],
  ['rotate-negative', (cells) => rotateCells(cells, -1)],
  ['fold-positive', (cells) => foldCells(cells, 1)],
  ['fold-negative', (cells) => foldCells(cells, -1)],
];

function normalizeCells(cells) {
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  const minDepth = Math.min(...cells.map(([, , depth]) => depth));
  return cells.map(([x, y, depth]) => [
    x - minX,
    y - minY,
    depth - minDepth,
  ]);
}

function cellsKey(cells) {
  return cells
    .map(([x, y, depth]) => [x, y, depth])
    .sort(
      ([xA, yA, depthA], [xB, yB, depthB]) =>
        xA - xB || yA - yB || depthA - depthB,
    )
    .map((cell) => cell.join(','))
    .join(';');
}

function rotateCells(cells, direction) {
  const maxX = Math.max(...cells.map(([x]) => x));
  const maxY = Math.max(...cells.map(([, y]) => y));
  return cells.map(([x, y, depth]) =>
    direction === 1 ? [y, maxX - x, depth] : [maxY - y, x, depth],
  );
}

function foldCells(cells, direction) {
  return cells.map(([x, y, depth]) =>
    direction === 1 ? [-depth, y, x] : [depth, y, -x],
  );
}

function createVisibleFaces(cells) {
  const occupied = new Set(cells.map((cell) => cell.join(',')));
  const isEmpty = (x, y, depth) => !occupied.has(`${x},${y},${depth}`);

  return cells.map(([x, y, depth]) => ({
    positiveX: isEmpty(x + 1, y, depth),
    negativeX: isEmpty(x - 1, y, depth),
    positiveY: isEmpty(x, y + 1, depth),
    negativeY: isEmpty(x, y - 1, depth),
    positiveDepth: isEmpty(x, y, depth + 1),
    negativeDepth: isEmpty(x, y, depth - 1),
  }));
}

function createDrawOrder(cells, direction) {
  const maxDepth = Math.max(...cells.map(([, , depth]) => depth));
  return cells
    .map(([x, y, depth], index) => {
      const displayedDepth = direction === 1 ? depth : maxDepth - depth;
      return {
        index,
        depth: displayedDepth,
        cameraDepth: x + y - displayedDepth,
      };
    })
    .sort(
      (a, b) =>
        a.cameraDepth - b.cameraDepth || b.depth - a.depth || a.index - b.index,
    )
    .map(({ index }) => index);
}

function createOrientation(cells) {
  const normalizedCells = normalizeCells(cells);
  return {
    key: cellsKey(normalizedCells),
    cells: normalizedCells,
    visibleFaces: createVisibleFaces(normalizedCells),
    drawOrder: {
      positive: createDrawOrder(normalizedCells, 1),
      negative: createDrawOrder(normalizedCells, -1),
    },
    transitions: {},
  };
}

function createCatalog() {
  const catalog = new Map();

  for (const definition of TETRA_CUBES) {
    const orientations = new Map();
    const pending = [];
    const base = createOrientation(definition.cells);
    orientations.set(base.key, base);
    pending.push(base);

    for (let index = 0; index < pending.length; index += 1) {
      const current = pending[index];
      for (const [action, transform] of TRANSFORMS) {
        const cells = normalizeCells(transform(current.cells));
        if (Math.max(...cells.map(([, , depth]) => depth)) >= BOARD_COUNT) {
          continue;
        }

        const key = cellsKey(cells);
        let next = orientations.get(key);
        if (!next) {
          next = createOrientation(cells);
          orientations.set(key, next);
          pending.push(next);
        }
        current.transitions[action] = next.key;
      }
    }

    catalog.set(definition.id, {
      baseKey: base.key,
      orientations,
    });
  }

  return catalog;
}

const PIECE_ORIENTATIONS = createCatalog();

export function getPieceOrientation(pieceId, orientationKey) {
  return PIECE_ORIENTATIONS.get(pieceId)?.orientations.get(orientationKey);
}

export function getBasePieceOrientation(pieceId) {
  const piece = PIECE_ORIENTATIONS.get(pieceId);
  return piece?.orientations.get(piece.baseKey);
}

export function getPieceOrientationForCells(pieceId, cells) {
  return getPieceOrientation(pieceId, cellsKey(normalizeCells(cells)));
}

export function getTransformedPieceOrientation(pieceId, orientationKey, action) {
  const current = getPieceOrientation(pieceId, orientationKey);
  if (!current) {
    return undefined;
  }
  const nextKey = current.transitions[action];
  return nextKey ? getPieceOrientation(pieceId, nextKey) : undefined;
}

export function getPieceOrientations(pieceId) {
  return [...(PIECE_ORIENTATIONS.get(pieceId)?.orientations.values() ?? [])];
}
