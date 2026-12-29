import { findLandingPath } from '../game/game.js';
import {
  getPieceOrientation,
  getPieceOrientationForCells,
} from '../game/piece-orientations.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const BOARD_COUNT = 3;
const BOARD_WIDTH = 5;
const BOARD_HEIGHT = 12;
const CELL_WIDTH = 21;
const CELL_HEIGHT = 21;
const SHIFT_DURATION = 360;
const DIRECTION_OFFSET = 1;
const DEPTH_X = 10;
const DEPTH_Y = 7;
const BOARD_POSITIONS = [
  { w: 0, x: 4, y: 62 },
  { w: 1, x: 82, y: 34 },
  { w: 2, x: 160, y: 6 },
];

function createSvgElement(tagName, className) {
  const element = document.createElementNS(SVG_NS, tagName);
  if (className) {
    element.setAttribute('class', className);
  }
  return element;
}

function modulo(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function getBoardSlot(w, activeW) {
  return modulo(w - activeW + 1, BOARD_COUNT);
}

function getSlotPosition(slot) {
  if (slot < 0) {
    const first = BOARD_POSITIONS[0];
    const second = BOARD_POSITIONS[1];
    return { x: first.x * 2 - second.x, y: first.y * 2 - second.y };
  }
  if (slot >= BOARD_COUNT) {
    const last = BOARD_POSITIONS[BOARD_COUNT - 1];
    const previous = BOARD_POSITIONS[BOARD_COUNT - 2];
    return { x: last.x * 2 - previous.x, y: last.y * 2 - previous.y };
  }
  return BOARD_POSITIONS[slot];
}

function createPath(className, points, color) {
  const path = createSvgElement('path', className);
  path.setAttribute(
    'd',
    `M${points[0][0]} ${points[0][1]} ${points
      .slice(1)
      .map(([x, y]) => `L${x} ${y}`)
      .join(' ')} Z`,
  );
  if (color) {
    path.setAttribute('fill', color);
  }
  return path;
}

function shadeColor(color, amount) {
  const channels = [1, 3, 5].map((start) =>
    Number.parseInt(color.slice(start, start + 2), 16),
  );
  const target = amount > 0 ? 255 : 0;
  const shaded = channels.map((channel) =>
    Math.round(channel + (target - channel) * Math.abs(amount))
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${shaded.join('')}`;
}

function getPlaneCorners(plane) {
  const width = BOARD_WIDTH * CELL_WIDTH;
  const height = BOARD_HEIGHT * CELL_HEIGHT;
  return [
    [plane.x, plane.y],
    [plane.x + width, plane.y],
    [plane.x, plane.y + height],
    [plane.x + width, plane.y + height],
  ];
}

function createConnectors() {
  const connectors = createSvgElement('g', 'mini-map-connectors');
  for (let corner = 0; corner < 4; corner += 1) {
    for (let index = 0; index < BOARD_POSITIONS.length - 1; index += 1) {
      const start = getPlaneCorners(BOARD_POSITIONS[index])[corner];
      const end = getPlaneCorners(BOARD_POSITIONS[index + 1])[corner];
      const line = createSvgElement('line');
      line.setAttribute('x1', String(start[0]));
      line.setAttribute('y1', String(start[1]));
      line.setAttribute('x2', String(end[0]));
      line.setAttribute('y2', String(end[1]));
      connectors.append(line);
    }
  }
  return connectors;
}

function createBoard({ w, x, y }) {
  const element = createSvgElement('g', 'mini-map-plane');
  element.dataset.w = String(w);
  const width = BOARD_WIDTH * CELL_WIDTH;
  const height = BOARD_HEIGHT * CELL_HEIGHT;

  const top = createPath('mini-map-board-face is-top', [
    [x, y],
    [x + DEPTH_X, y - DEPTH_Y],
    [x + width + DEPTH_X, y - DEPTH_Y],
    [x + width, y],
  ]);
  const side = createPath('mini-map-board-face is-side', [
    [x + width, y],
    [x + width + DEPTH_X, y - DEPTH_Y],
    [x + width + DEPTH_X, y + height - DEPTH_Y],
    [x + width, y + height],
  ]);
  const front = createSvgElement('rect', 'mini-map-board-face is-front');
  front.setAttribute('x', String(x));
  front.setAttribute('y', String(y));
  front.setAttribute('width', String(width));
  front.setAttribute('height', String(height));

  const gridLines = [];
  for (let column = 0; column <= BOARD_WIDTH; column += 1) {
    const lineX = x + column * CELL_WIDTH;
    gridLines.push(`M${lineX} ${y}V${y + height}`);
  }
  for (let row = 0; row <= BOARD_HEIGHT; row += 1) {
    const lineY = y + row * CELL_HEIGHT;
    gridLines.push(`M${x} ${lineY}H${x + width}`);
  }
  const grid = createSvgElement('path', 'mini-map-board-grid');
  grid.setAttribute('d', gridLines.join(' '));
  const gridOverlay = createSvgElement('g', 'mini-map-grid-overlay');
  gridOverlay.append(grid);

  const label = createSvgElement('text', 'mini-map-w-label');
  label.setAttribute('x', String(x + width / 2));
  label.setAttribute('y', String(y + height + 14));
  label.setAttribute('text-anchor', 'middle');
  label.textContent = `w=${w}`;

  const overlay = createSvgElement('g', 'mini-map-piece-overlay');
  element.append(top, side, front, overlay, label);
  return { element, gridOverlay, overlay, position: { w, x, y } };
}

function getCubeFaces(plane, x, y, depth) {
  const left = plane.x + x * CELL_WIDTH + depth * DEPTH_X;
  const bottom = plane.y + (BOARD_HEIGHT - y) * CELL_HEIGHT - depth * DEPTH_Y;
  const topLeft = [left, bottom - CELL_HEIGHT];
  const topRight = [left + CELL_WIDTH, bottom - CELL_HEIGHT];
  const backTopLeft = [left + DEPTH_X, bottom - CELL_HEIGHT - DEPTH_Y];
  const backTopRight = [
    left + CELL_WIDTH + DEPTH_X,
    bottom - CELL_HEIGHT - DEPTH_Y,
  ];
  const bottomLeft = [left, bottom];
  const bottomRight = [left + CELL_WIDTH, bottom];
  const backBottomRight = [left + CELL_WIDTH + DEPTH_X, bottom - DEPTH_Y];

  return {
    top: [topLeft, topRight, backTopRight, backTopLeft],
    front: [topLeft, topRight, bottomRight, bottomLeft],
    side: [topRight, backTopRight, backBottomRight, bottomRight],
  };
}

function appendVoxel(target, plane, x, y, depth, color, visible, kind, opacity = 1) {
  const faces = getCubeFaces(plane, x, y, depth);
  const voxel = createSvgElement('g', `mini-map-voxel is-${kind}`);
  voxel.setAttribute('opacity', String(opacity));

  if (visible.top) {
    voxel.append(
      createPath('mini-map-voxel-face is-top', faces.top, shadeColor(color, 0.3)),
    );
  }
  if (visible.front) {
    voxel.append(createPath('mini-map-voxel-face is-front', faces.front, color));
  }
  if (visible.side) {
    voxel.append(
      createPath('mini-map-voxel-face is-side', faces.side, shadeColor(color, -0.3)),
    );
  }
  target.append(voxel);
}

function getOrientation(piece) {
  const orientation =
    getPieceOrientation(piece.id, piece.orientationKey) ??
    getPieceOrientationForCells(piece.id, piece.cells);
  if (!orientation) {
    throw new Error(`Missing minimap orientation for piece ${piece.id}.`);
  }
  return orientation;
}

function renderLockedCells(game, planes) {
  for (const plane of planes) {
    const { w } = plane.position;
    const cells = [];
    for (let y = 0; y < BOARD_HEIGHT; y += 1) {
      for (let x = 0; x < BOARD_WIDTH; x += 1) {
        const block = game.grid[x][y][w];
        if (block) {
          cells.push({ x, y, color: block.color, cameraDepth: x + y });
        }
      }
    }
    cells.sort((a, b) => a.cameraDepth - b.cameraDepth);

    for (const cell of cells) {
      appendVoxel(
        plane.overlay,
        plane.position,
        cell.x,
        cell.y,
        0,
        cell.color,
        {
          top:
            cell.y + 1 >= BOARD_HEIGHT ||
            game.grid[cell.x][cell.y + 1][w] === null,
          front: true,
          side:
            cell.x + 1 >= BOARD_WIDTH ||
            game.grid[cell.x + 1][cell.y][w] === null,
        },
        'locked',
      );
    }
  }
}

function renderPiece(plane, piece, position, kind, opacity = 1) {
  const orientation = getOrientation(piece);
  const maxDepth = Math.max(...orientation.cells.map(([, , depth]) => depth));
  const depthOffset =
    maxDepth === 2
      ? piece.s * DIRECTION_OFFSET - DIRECTION_OFFSET
      : maxDepth === 1 && piece.s === -1
        ? -DIRECTION_OFFSET
        : 0;

  for (const cellIndex of orientation.drawOrder.positive) {
    const [cellX, cellY, sourceDepth] = orientation.cells[cellIndex];
    const visibility = orientation.visibleFaces[cellIndex];
    appendVoxel(
      plane.overlay,
      plane.position,
      position.x + cellX,
      position.y + cellY,
      sourceDepth + depthOffset,
      piece.color,
      {
        top: visibility.positiveY,
        front: visibility.negativeDepth,
        side: visibility.positiveX,
      },
      kind,
      opacity,
    );
  }
}

function setPlaneOffset(plane, x, y) {
  plane.offset = { x, y };
  const transform = `translate(${x} ${y})`;
  plane.element.setAttribute('transform', transform);
  plane.gridOverlay.setAttribute('transform', transform);
}

function animatePlane(plane, target, wrap) {
  const wasAnimating = plane.animationFrame !== null;
  if (wasAnimating) {
    cancelAnimationFrame(plane.animationFrame);
  }

  const start = wasAnimating ? plane.offset : wrap?.start ?? plane.offset;
  const duration = SHIFT_DURATION;
  const startedAt = performance.now();
  const interpolate = (from, to, progress) => from + (to - from) * progress;

  function frame(timestamp) {
    const progress = Math.min((timestamp - startedAt) / duration, 1);
    const eased = 1 - (1 - progress) ** 3;
    let from = start;
    let to = target;
    let localProgress = eased;

    if (wrap && !wasAnimating) {
      if (eased < 0.5) {
        to = wrap.exit;
        localProgress = eased * 2;
      } else {
        from = wrap.entry;
        localProgress = (eased - 0.5) * 2;
      }
    }

    setPlaneOffset(
      plane,
      interpolate(from.x, to.x, localProgress),
      interpolate(from.y, to.y, localProgress),
    );

    if (progress === 1) {
      plane.animationFrame = null;
      return;
    }
    plane.animationFrame = requestAnimationFrame(frame);
  }

  plane.animationFrame = requestAnimationFrame(frame);
}

export function createMiniMap() {
  const section = document.createElement('section');
  section.className = 'mini-map-panel';
  section.setAttribute('aria-labelledby', 'mini-map-heading');

  const heading = document.createElement('h2');
  heading.id = 'mini-map-heading';
  heading.className = 'section-heading';
  heading.textContent = 'Minimap';

  const map = createSvgElement('svg', 'mini-map');
  map.setAttribute('viewBox', '0 0 280 340');
  map.setAttribute('role', 'img');
  map.setAttribute('aria-label', 'Three 5 by 12 by 1 boards with 3D cells');
  map.append(createConnectors());

  const planes = BOARD_POSITIONS.map(createBoard);
  for (const plane of planes) {
    plane.animationFrame = null;
    plane.offset = { x: 0, y: 0 };
  }
  planes.forEach((plane) => map.append(plane.element));
  planes.forEach((plane) => map.append(plane.gridOverlay));
  section.append(heading, map);
  let previousActiveW = null;

  function render(game) {
    const active = game.active;
    const activeW = active?.w ?? previousActiveW ?? 1;
    const direction =
      previousActiveW === null
        ? 0
        : modulo(activeW - previousActiveW, BOARD_COUNT) === 1
          ? -1
          : activeW === previousActiveW
            ? 0
            : 1;

    for (const plane of planes) {
      const { w, x, y } = plane.position;
      const currentSlot = getBoardSlot(w, activeW);
      const targetPosition = getSlotPosition(currentSlot);
      const targetOffset = {
        x: targetPosition.x - x,
        y: targetPosition.y - y,
      };
      const isCurrent = active && w === activeW;
      plane.element.classList.toggle('is-current', isCurrent);
      plane.gridOverlay.classList.toggle('is-current', isCurrent);
      plane.overlay.replaceChildren();

      if (direction === 0) {
        if (plane.animationFrame === null) {
          setPlaneOffset(plane, targetOffset.x, targetOffset.y);
        }
      } else {
        const previousSlot = getBoardSlot(w, previousActiveW);
        const basePosition = plane.position;
        const previousPosition = getSlotPosition(previousSlot);
        const wrappingSlot = direction === -1 ? 0 : BOARD_COUNT - 1;
        const virtualSlot = direction === -1 ? -1 : BOARD_COUNT;
        const wrapped = previousSlot === wrappingSlot;
        const getOffset = (position) => ({
          x: position.x - basePosition.x,
          y: position.y - basePosition.y,
        });
        animatePlane(
          plane,
          targetOffset,
          wrapped
            ? {
                start: getOffset(previousPosition),
                exit: getOffset(getSlotPosition(virtualSlot)),
                entry: getOffset(
                  getSlotPosition(direction === -1 ? BOARD_COUNT : -1),
                ),
              }
            : null,
        );
      }
    }
    previousActiveW = activeW;

    renderLockedCells(game, planes);
    if (!active) {
      return;
    }

    const plane = planes[activeW];
    const landingPath = findLandingPath(game.grid, active);
    const landing = landingPath[landingPath.length - 1];
    if (landing) {
      renderPiece(
        plane,
        active,
        { x: landing.x, y: landing.y },
        'ghost',
        0.28,
      );
    }
    renderPiece(plane, active, active, 'active');
  }

  return { element: section, render };
}
