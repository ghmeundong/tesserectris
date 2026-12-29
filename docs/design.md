# TEsserecTRIS — 4D Tetris Initial Design Document

- Version: 0.1 (initial design)
- Date: 2026-12-28
- Status: Core rules finalized; detailed balance and content structure under review

## 1. Overview

4D Tetris is a puzzle game that extends the Tetris well into four-dimensional space. The player moves, rotates, and folds pieces across four axes, completing lines that span multiple boards at once to clear them.

The difficulty does not come from time pressure. With automatic falling removed, the game is turn-based: the player has unlimited time to read the structure of 4D space itself and plan each placement. All information needed for a decision is shown on screen; the difficulty lies in the choice itself.

### Core design principles

1. **Readable 4D** — The 4D space is unfolded into nine boards so that every cell's position can be verified visually.
2. **Spatial, not temporal, difficulty** — No automatic falling and no time limit. Difficulty comes from placement decisions that cross dimensions.
3. **Irreversible commitment** — There is no undo in the base rules. One hard drop is one decision.
4. **A simple visual language** — Flat color, right angles, and wireframes distinguish all states. No decorative effects.

## 2. Core loop

1. A tetracube piece appears.
2. The player adjusts its position and orientation by moving, rotating, and folding. There is no time limit.
3. Pressing Space hard-drops the piece, locking it in place.
4. Lines that satisfy the clear condition are removed, and blocks above fall.
5. The next piece appears. The game ends when the stack reaches the ceiling and a new piece cannot be placed.

The player can swap the current piece with a held piece.

## 3. Spatial structure

### 3.1 Coordinate system

Every cell is identified by four coordinates (x, y, z, w).

| Axis | Meaning | Range | Boundary |
|---|---|---|---|
| x | Horizontal position within a board | 0–4 (5 cells) | Walls |
| y | Height | 0–11 (12 cells) | Floor / ceiling |
| z | Front-to-back depth | 0–2 (3 cells) | Walls |
| w | The fourth dimension | 0–2 (3 cells) | Cyclic |

- Cells that differ in only one coordinate are neighbors in 4D space, even if they appear separated on screen.
- When a piece spans multiple boards, its landing height is determined jointly by the stacks of all boards it spans.

### 3.2 Boards and slabs

- There are nine boards in a 3×3 arrangement. Rows correspond to the z axis, columns to the w axis.
- Each board is a cross-section with fixed z and w, measuring 5 cells wide × 12 cells tall.
- The three boards sharing a w value (z = 0, 1, 2) form a 3D slab of 5 wide × 12 tall × 3 deep. There are three slabs along the w direction.
- The width of 5 balances clear-unit size against piece width. At 4, placement is overly constrained; at 6 or more, the clear unit grows and clears become too rare.

### 3.3 Roles of the axes

Mathematically, z and w are symmetric. The game separates their roles through boundary conditions.

- **z — depth**: The familiar front-to-back direction. Walls at both ends block movement. It corresponds to moving front and back inside a slab.
- **w — cyclic dimension**: An unordered cyclic structure. Moving left from w = 0 wraps to w = 2; moving right from w = 2 wraps to w = 0. There are no ends, and with only three boards, every board neighbors every other. It corresponds to the slab itself changing.

This separation means the player only has to learn one unfamiliar direction: w.

## 4. Pieces

### 4.1 The eight tetracubes

Pieces are not flat tetrominoes but the eight tetracubes, which also extend front to back. A single cell is a hypercube (tesseract) in 4D, and a piece is four hypercubes joined together.

Five planar pieces (I, O, L, T, S) are joined by three solid pieces (Branch, Screw A, Screw B). S/Z and J/L become the same piece when flipped in solid form, so each pair is merged into one. Screw A and B are a mirror pair that cannot be converted in 3D, but a 4D fold rotation converts one into the other. This transformation is the game's signature technique.

Below are the front-board and back-board cross-sections. `X` is a cell, `.` is empty.

| Piece | Front board | Back board | Type |
|---|---|---|---|
| I | `XXXX` | `....` | Planar |
| O | `XX / XX` | `.. / ..` | Planar |
| L | `X.. / XXX` | `... / ...` | Planar |
| T | `XXX / .X.` | `... / ...` | Planar |
| S | `.XX / XX.` | `... / ...` | Planar |
| Branch | `X. / XX` | `.. / X.` | Solid |
| Screw A | `.X / XX` | `.X / ..` | Solid, mirror pair |
| Screw B | `X. / XX` | `X. / ..` | Solid, mirror pair |

Solid pieces span two boards from the moment they appear, demanding 4D thinking before the player has even learned to fold.

### 4.2 Color

- Four representative colors are used: yellow, blue, green, and red.
- Color is assigned randomly from the four colors each time a piece is generated. Colors are not assigned per board.
- Color is decoration, not rule information. Locked blocks keep the color they were generated with, so the stack becomes a four-color mosaic.
- The next-piece preview shows the color, and holding a piece preserves it.
- The tutorial states explicitly that color has no effect on the rules.

## 5. Controls

### 5.1 Key layout

| Key | Action |
|---|---|
| ← → | Move along x within the board |
| W / S | Move along z (front/back board rows) |
| A / D | Move along w (cyclic) |
| ↑ | Rotate (xy plane) |
| ↓ | Rotate in reverse |
| Q | Fold front-to-back (xz rotation) |
| E | Fold across dimensions (xw rotation) |
| Shift + Q / E | Fold in reverse |
| C | Hold |
| Space | Hard drop / confirm |
| R | Restart |
| Esc | Pause |

Board movement uses WASD, matching the directions of the unfolded boards, while in-board movement and rotation use the arrow keys.

### 5.2 Movement vs. folding

- **Movement** translates the whole piece. Its shape and protrusion direction do not change.
- **Folding** bends the horizontally extending part into the z or w direction, changing the direction of protrusion itself.
- Folding is not deformation. The piece changes orientation in 4D space, which changes how it spans the boards. For example, standing an S piece upright and folding it twice in the z direction turns it into a Z piece.
- Because z and w are each 3 cells deep, even a piece 3 cells wide can be folded.
- The I piece is the exception. At 4 cells long, it cannot be folded into either z or w while horizontal, and a fold whose result exceeds the bounds is cancelled under the standard collision rule. Folding it while vertical changes nothing. The I is a line-filling specialist confined to a single board, and its inability to help other boards is its defining trait.
- Folding across the w boundary with E makes cells appear on the opposite end board. On the unfolded screen the piece looks split across both ends, but it is a single connected piece.

## 6. Collision rules

Every move, rotation, and fold passes through the same collision check.

- An action succeeds only if every resulting cell is empty. If even one cell overlaps a locked block, the entire action is cancelled.
- This applies equally to z and w movement: if a locked block occupies the destination, the piece cannot cross into that dimension.
- A piece never splits so that only part of it crosses.
- z is not cyclic, so the front and back walls also block movement.
- w is cyclic and has no walls, but a dimension with a high stack has its passage blocked. Deciding which dimension to keep clear becomes part of the strategy.

## 7. Dropping and clearing

### 7.1 Hard drop and pathfinding ghost

- The piece is manipulated while floating and is locked only by hard-dropping it with Space. There is no automatic falling and no manual step descent.
- The landing position is determined by pathfinding, not a straight vertical drop. Keeping the orientation and target position (x, z, w) chosen by the player, the game explores every path that descends while sliding in x, z, and w, and shows the lowest reachable landing point at the target position as a ghost.
- During descent there is no upward movement, rotation, or folding. Detouring sideways to slip under an overhang is allowed; an overhang with no path under it still blocks.
- Pressing Space animates the piece down along the found path to its landing point.
- Whether to limit detour length is verified in the prototype. If filling cavities proves too easy, a limit on the number of slides is added.

### 7.2 Clear condition

At a given height y, lines clear when either of the following is complete:

- Horizontal: the lines of all three boards with the same z (w = 0, 1, 2) are complete.
- Vertical: the lines of all three boards with the same w (z = 0, 1, 2) are complete.

The clear unit is 5 × 3 = 15 cells. Stacking one board well is never enough; the same height across three boards must be managed together.

### 7.3 Waiting lines

If only one side's line is completed first, it is not cleared; it remains as a waiting line. Blocks can continue to stack on top of it. Waiting lines are emphasized with a thick border, and the still-empty cells at the same height on the partner boards are marked with faint dotted outlines, so the player can read exactly what must be filled to trigger a clear.

### 7.4 Clear rules by difficulty

Splitting the clear rule itself by difficulty is under consideration.

| Difficulty | Clear condition |
|---|---|
| Easy | A single completed line on one board clears immediately |
| Normal | Three boards' lines completed together clear (base rule) |
| Hard | The same height must be completed on all nine boards |

## 8. Screen layout and visual language

### 8.1 Main screen: unfolded boards

Precise placement is read from the 3×3 unfolded boards. The current board is highlighted, and every board the piece spans is visible at a glance.

Unfolding a height of 12 into a 3×3 grid gives a screen aspect close to 36 cells tall, so whether the unfolded boards or the minimap serves as the main view will be verified in the prototype.

### 8.2 Current-board coloring

- Only the part of the piece spanning the current board is filled with color.
- Cells protruding into other boards are shown as transparent wireframes in the same color.
- Moving between boards shifts the colored part accordingly, so the current cross-section can be read from color alone.
- If repeated folding leaves no cell on the current board, the board containing the most piece cells automatically becomes the current board.
- The original piece before descent is shown as a single shape, intact. The landing ghost, by contrast, is split across the dimension boards each cell belongs to, following the shape's protrusion along the z axis. A form that reads as one piece in the original appears divided board by board in the ghost, so exactly what will remain on each board after landing can be verified at a glance.

### 8.3 Visual language

| Element | Rendering |
|---|---|
| Piece cells on the current board | Solid flat color |
| Cells protruding into other boards | Same-color wireframe, transparent interior |
| Landing ghost | Dotted outline, no fill; split across the dimension boards each cell belongs to |
| Locked blocks | All solid |
| Waiting line | Thick border |
| Empty cells on partner boards | Faint dotted outline |

### 8.4 Graphic style

- Flat-color graphics throughout. No rounded corners, gradients, shadows, or glow effects.
- All corners are right angles; blocks are solid fills.
- Black background with thin white grid lines as the default.
- The clear effect is a one-frame inversion followed by immediate removal, with no fade.
- Type and UI elements keep sharp, angular forms; separation comes from spacing and lines.

## 9. Minimap

The minimap is a projection view showing the entire 4D well as a single structure.

### 9.1 Form

- Three 3D slabs, each 3 cells deep in z, are projected overlapping along the w direction. Each slab is 5 wide × 12 tall × 3 deep.
- Slabs farther along w shrink and nest inward, with corresponding corners connected by lines.
- Only the current dimension's slab is highlighted; the others are dimmed, preserving the projected form while keeping the current position readable.
- Only the piece portion in the center slab is colored; portions spanning the side slabs are wireframes.

### 9.2 Cyclic conveyor animation

- The piece stays fixed at the center of the minimap while the boards move. The viewpoint follows the piece.
- On w movement, the slabs shift between the front, center, and back slots like a conveyor.
  - Example: with w = 1 in the center, moving to w = 2 makes the front w = 0 slide forward and disappear, w = 1 shift to the front slot, w = 2 shift to the center, and the vanished w = 0 reappear in the back slot.
  - Moving in the opposite direction runs the conveyor in reverse: the back slab disappears backward and reappears at the front.
- This animation communicates the cyclic structure of the w axis directly through screen motion.

### 9.3 Why projection is not the main screen

In a projection, a single screen position corresponds to many x·z·w combinations, making exact cell positions hard to read in reverse. As stacks grow, front slabs occlude back slabs, and the three boards' lines that must clear together appear scattered. Projection therefore serves the minimap, title, background, and clear effects — atmosphere and overall structural awareness — while precise placement judgment belongs to the unfolded boards.

## 10. Difficulty expansion plans

The following are not part of the base rules and will be addressed in the difficulty expansion stage.

- **Pentacubes**: Five-cell pieces mixed in later to increase holes and protrusions. Only solid forms are selected, not all 29 types.
- **Random polycubes**: Pieces of 5–8 cells randomly connected within a 3×3×3 volume, generated fresh each time so shape memorization stops working.
  - A solid 3×3×3 cube of 27 cells is never used: it exceeds the 15-cell clear unit in one piece and looks identical under rotation, collapsing the game structure.
- **Waiting-line expiry**: A waiting line that does not meet its partner within a set number of turns hardens and leaves the clear pool.
- **Action budget**: A limit on moves, rotations, and folds per piece.
- **Information limits**: Hidden next piece, no hold, pieces appearing in random orientations. Removing the ghost is not applied, as it takes away decision material and becomes unfair.
- **5D causality mode**: A separate mode where w stays spatial and time is added as a fifth axis. A branching resource lets the player return to a past turn and create a new timeline, and timelines must be synchronized to proceed. Not part of the base rules.

## 11. Rejected directions

- **Interpreting w as a timeline**: Mathematically the same coordinate design, but w as a spatial cyclic dimension is clearer. The time concept is separated into the 5D causality mode.
- **2×2 boards**: With z and w at 2 cells each, movement feels like a toggle with no midpoint, and no sense of direction develops. Expanded to 3×3.
- **Per-board color assignment**: Color could be mistaken for rule information, so it is assigned randomly at piece generation.
- **Projection as the main screen**: Limited to the minimap and effects for the reasons in section 9.3.

## 12. Differentiation from existing 4D Tetris games

- **HyperTetris** (1990s university mathematics project): A 4×4×4 board, 10 layers tall, makes one layer 64 cells. A full layer must be filled to clear, so clears almost never happen, and four projection views are shown simultaneously.
- **4DTris** (László Simon): One layer is 2×2×2 = 8 cells, 12 layers deep. A cube-within-a-cube projection with rotation-centered controls; closer to a mathematical curiosity than a game.
- This design unfolds the boards so every cell can be read, keeps Tetris's basic movement and hard drop, and focuses on spatial thinking through turn-based play with no automatic falling. The 15-cell clear unit is sized so clears happen at a realistic frequency.

## 13. Implementation notes

- Board state is a 4D array `grid[x][y][z][w]`, sized 5 × 12 × 3 × 3 = 540 cells.
- Pieces are defined as lists of relative coordinates; rotation and folding are implemented as 90-degree rotation transforms in each plane (xy, xz, xw).
- The w coordinate is always normalized modulo 3 to handle the cycle. The z and x axes use range checks for walls.
- Every action computes its result first and applies only if all cells are empty.
- Hard-drop landing height is computed from the stack height beneath each piece cell, taking the highest point as the reference.
- Clear detection runs immediately after locking, checking horizontal and vertical three-board line completion at the heights the piece spans.
- The post-clear falling method (line-based drop vs. per-cell gravity) will be verified in the prototype.

## 14. Open items

- Scoring system: clears, simultaneous clears, fold-rotation techniques, movement-efficiency bonuses
- Stage structure: dimension unlocking, piece unlock order, clear goals and star ratings
- Piece generation method (8-bag under consideration), number of next previews, hold capacity
- Piece spawn position and initial orientation
- Detailed game-over conditions
- Mobile touch controls
- Sound direction
- Platform (web first under consideration)

## 15. Prototype verification items

1. Are the 3×3 boards and height of 12 readable on screen?
2. Should the unfolded boards or the minimap be the main view?
3. Is the three-board clear frequency appropriate?
4. Are landing and locking rules readable when a tetracube spans multiple boards?
5. Do z movement and w movement feel distinct?
6. Is the depth distinction between solid and wireframe cells clear?
7. Are the dotted ghost and wireframe cells ever confused?
8. Does the minimap conveyor animation communicate the cyclic structure intuitively?
9. Does collision-blocked dimension movement feel like strategy rather than frustration?
