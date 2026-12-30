import {
  getPieceOrientation,
  getPieceOrientationForCells,
} from '../game/piece-orientations.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL_SIZE = 20;
const DEPTH_X = 12;
const DEPTH_Y = 8;
const VIEWBOX_WIDTH = 220;
const VIEWBOX_HEIGHT = 84;
const DIRECTION_OFFSET = 1;

function createFacePath(polygons, face, color, offsetX, offsetY) {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('class', `piece-face is-${face}`);
  path.setAttribute(
    'd',
    polygons
      .map((points) => {
        const [first, ...rest] = points.map(
          ([x, y]) => [x + offsetX, y + offsetY],
        );
        return `M${first[0]} ${first[1]} ${rest.map(([x, y]) => `L${x} ${y}`).join(' ')} Z`;
      })
      .join(' '),
  );
  path.setAttribute('fill', color);
  return path;
}

function shadeColor(color, amount) {
  const channels = [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16));
  const target = amount > 0 ? 255 : 0;
  const shaded = channels.map((channel) =>
    Math.round(channel + (target - channel) * Math.abs(amount))
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${shaded.join('')}`;
}

export function createTetraCubePreview(piece, color) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'piece-preview');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${piece.id} tetri-cube`);
  svg.setAttribute('data-piece-id', piece.id);

  const orientation =
    getPieceOrientation(piece.id, piece.orientationKey) ??
    getPieceOrientationForCells(piece.id, piece.cells);
  if (!orientation) {
    throw new Error(`Missing preview orientation for piece ${piece.id}.`);
  }

  const maxDepth = Math.max(...orientation.cells.map(([, , depth]) => depth));
  const direction = piece.s === -1 ? -1 : piece.s === 1 ? 1 : 0;
  const depthOffset =
    maxDepth === 2
      ? direction - DIRECTION_OFFSET
      : maxDepth === 1 && direction === -1
        ? -DIRECTION_OFFSET
        : 0;
  const maxY = Math.max(...orientation.cells.map(([, y]) => y));
  const drawOrder = orientation.drawOrder.positive;
  const faces = [];

  for (const cellIndex of drawOrder) {
    const [cellX, cellY, sourceDepth] = orientation.cells[cellIndex];
    const depth = sourceDepth;
    const visible = orientation.visibleFaces[cellIndex];
    const x = cellX * CELL_SIZE + depth * DEPTH_X;
    const y = (maxY + 1 - cellY) * CELL_SIZE - depth * DEPTH_Y;
    const topLeft = [x, y - CELL_SIZE];
    const topRight = [x + CELL_SIZE, y - CELL_SIZE];
    const backTopLeft = [x + DEPTH_X, y - CELL_SIZE - DEPTH_Y];
    const backTopRight = [x + CELL_SIZE + DEPTH_X, y - CELL_SIZE - DEPTH_Y];
    const bottomLeft = [x, y];
    const bottomRight = [x + CELL_SIZE, y];
    const backBottomRight = [x + CELL_SIZE + DEPTH_X, y - DEPTH_Y];

    const cellFaces = { top: [], front: [], side: [] };
    if (visible.positiveY) {
      cellFaces.top.push([topLeft, topRight, backTopRight, backTopLeft]);
    }
    if (visible.negativeDepth) {
      cellFaces.front.push([topLeft, topRight, bottomRight, bottomLeft]);
    }
    if (visible.positiveX) {
      cellFaces.side.push([topRight, backTopRight, backBottomRight, bottomRight]);
    }
    faces.push(cellFaces);
  }

  const points = faces.flatMap((cellFaces) =>
    [...cellFaces.top, ...cellFaces.front, ...cellFaces.side].flat(),
  );
  const minX = Math.min(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x));
  const maxPointY = Math.max(...points.map(([, y]) => y));
  const pieceWidth = maxX - minX;
  const pieceHeight = maxPointY - minY;
  const offsetX = (VIEWBOX_WIDTH - pieceWidth) / 2 - minX;
  const offsetY = (VIEWBOX_HEIGHT - pieceHeight) / 2 - minY;
  const translatedOffsetX = offsetX + depthOffset * DEPTH_X;
  const translatedOffsetY = offsetY - depthOffset * DEPTH_Y;

  svg.setAttribute(
    'viewBox',
    `${minX + translatedOffsetX} ${minY + translatedOffsetY} ${pieceWidth} ${pieceHeight}`,
  );
  svg.style.setProperty('--piece-width-ratio', String(pieceWidth / VIEWBOX_WIDTH));
  for (const cellFaces of faces) {
    svg.append(
      createFacePath(
        cellFaces.top,
        'top',
        shadeColor(color, 0.3),
        translatedOffsetX,
        translatedOffsetY,
      ),
      createFacePath(
        cellFaces.front,
        'front',
        color,
        translatedOffsetX,
        translatedOffsetY,
      ),
      createFacePath(
        cellFaces.side,
        'side',
        shadeColor(color, -0.3),
        translatedOffsetX,
        translatedOffsetY,
      ),
    );
  }
  return svg;
}
