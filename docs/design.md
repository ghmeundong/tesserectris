# TEsserecTRIS — 4D Tetris Initial Design Document

- Version: 0.2 (initial design)
- Date: 2026-12-28
- Revised: 2026-12-29
- Status: Core rules finalized; detailed balance and content structure under review

## 1. Overview

TEsserecTRIS is a 4D Tetris made of three 2D boards and 3D pieces. Each board is an x·y plane exactly one cell thick (z = 1). Pieces are tetracubes that also extend front to back, so they never fit entirely inside a flat board: some cells always protrude. The only place a protruding cell can go is the neighboring dimension board along the fourth axis, w.

This is why the w axis exists in this game. If the board were given z depth, the piece would fit inside a 3D well and w would feel like just another 3D well next door. Keeping the board flat makes the protruding cell crossing into another dimension a visible event.

The difficulty does not come from time pressure. With automatic falling removed, the game is turn-based: the player has unlimited time to plan placements that cross dimensions. All information needed for a decision is shown on screen; the difficulty lies in the choice itself.

### Core design principles

1. **Readable 4D** — There are only three actual boards, and every cell's position can be verified visually.
2. **Spatial, not temporal, difficulty** — No automatic falling and no time limit. Difficulty comes from placement decisions that cross dimensions.
3. **Irreversible commitment** — There is no undo in the base rules. One hard drop is one decision.
4. **A simple visual language** — Solid color and face shading distinguish states; joined cube boundaries and occluded faces are omitted.

## 2. Core loop

1. A tetracube piece appears.
2. The player adjusts its position and orientation by moving, rotating, and folding. There is no time limit.
3. Pressing Space hard-drops the piece, locking it in place.
4. Lines that satisfy the clear condition are removed, and blocks above fall.
5. The next piece appears. The game ends when the stack reaches the ceiling and a new piece cannot be placed.

The player can swap the current piece with a held piece.

## 3. Spatial structure

### 3.1 Boards and coordinates

Blocks actually stack in only three boards. Each board is an x·y plane, 5 cells wide × 12 cells tall, exactly one cell thick in z.

| Axis | Meaning | Range | Boundary |
|---|---|---|---|
| x | Horizontal position within a board | 0–4 (5 cells) | Walls |
| y | Height | 0–11 (12 cells) | Floor / ceiling |
| w | Dimension board index | 0–2 (3 boards) | Cyclic |
| z | Piece depth position | center / front / back, depending on depth | Not storage space |

- A locked cell is identified by three coordinates (x, y, w). The board state is 5 × 12 × 3 = 180 cells.
- z is not stored on the board. It is the piece's front/back position, moved with W/S.
- w is an unordered cyclic structure. Moving left from w = 0 wraps to w = 2; moving right from w = 2 wraps to w = 0. With only three boards, every board neighbors every other.
- The width of 5 balances clear-unit size against piece width. At 4, placement is overly constrained; at 6 or more, the clear unit grows and clears become too rare.

### 3.2 How piece cells land on boards

Each cell of a piece has a depth d from the piece's base plane. Base-plane cells have d = 0, cells protruding one step have d = 1, two steps d = 2.

A piece's allowed depth states depend on its depth range:

```
depth 0: s = 0
depth 1: s = -1 or +1
depth 2: s = -1, 0, or +1
```

- A depth-0 piece stays centered on the current w axis.
- A depth-1 piece has front/back positions and translates without changing shape. One depth layer stays on the current w board while the other lands on the selected neighboring board. In the +z position, the d=1 singleton may stay on the current board while the d=0 L-shaped layer protrudes.
- A depth-2 piece starts centered: d=1 lands on the current w board and d=0 / d=2 land on the two neighboring boards. W/S moves it one step toward the front or back.
- When a piece spans multiple boards, its landing height is determined jointly by the stacks of all boards it spans.

### 3.3 The 3×3 display and 3D minimap

The main screen unfolds the three w boards as a 3×3 display. The minimap keeps all three w boards, each shown as a 5×12×1 one-cell-thick 3D slab.

In both the unfolded board and minimap, W/S moves the active piece and ghost forward or backward without changing their shape. Depth-0 pieces stay centered, depth-1 pieces have front/back positions, and depth-2 pieces also have a center position. In the unfolded board, the depth layer on the reference w board appears in its center row; protruding depth-1 cells appear in the reference column's directional row and in the center row of the neighboring w column. For depth-2 pieces, both protruding layers appear in their corresponding z row of the reference column and in the center rows of their respective neighboring w columns. In the minimap, the piece translates along the depth axis in the reference w lane. Locked cells remain on their respective w boards.

Combining the z direction states (protruding front / base / protruding back) with the three w boards, the display can also be unfolded as 3×3. That is only a way of showing the same three boards by direction state; there are not nine actual boards.

## 4. Pieces

### 4.1 The eight tetracubes

Pieces are not flat tetrominoes but the eight tetracubes, which also extend front to back.

Five planar pieces (I, O, L, T, S) are joined by three solid pieces (Branch, Screw A, Screw B). S/Z and J/L become the same piece when flipped in solid form, so each pair is merged into one. Screw A and B are distinct mirror-pair pieces. A front/back direction flip changes which board the protruding cells occupy without changing the piece's shape.

Below are the cross-sections of the base plane (d = 0) and the protruding plane (d = 1). `X` is a cell, `.` is empty.

| Piece | Base plane | Protruding plane | Type |
|---|---|---|---|
| I | `XXXX` | `....` | Planar |
| O | `XX / XX` | `.. / ..` | Planar |
| L | `X.. / XXX` | `... / ...` | Planar |
| T | `XXX / .X.` | `... / ...` | Planar |
| S | `.XX / XX.` | `... / ...` | Planar |
| Branch | `X. / XX` | `.. / X.` | Solid |
| Screw A | `.X / XX` | `.X / ..` | Solid, mirror pair |
| Screw B | `X. / XX` | `X. / ..` | Solid, mirror pair |

Solid pieces span two boards from the moment they appear, demanding dimension-crossing thinking before the player has even learned to fold.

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
| A / D | Move the base board along w (cyclic) |
| W / S | Move piece in depth (front / center / back) |
| ↑ | Rotate (xy plane) |
| ↓ | Rotate in reverse |
| Q | Fold (bend the horizontally extending part front-to-back) |
| E | Fold in reverse |
| C | Hold |
| Space | Hard drop / confirm |
| R | Restart |
| Esc | Pause |

### 5.2 Movement, direction flip, and folding

- **A/D movement** moves the piece's base board. Its shape and protrusion direction do not change.
- **W/S depth movement** does not rotate or mirror the piece. Depth-0 pieces stay centered; depth-1 pieces move between front and back; depth-2 pieces start centered and move one step toward either side, with the opposite key returning them through center.
- **XY rotation** is centered on the piece; if the result crosses an x/y board boundary, it is shifted back inside before checking collisions.
- **Q/E folding** bends the horizontally extending part front-to-back. The folded cells are distributed across the neighboring boards in depth order, and whether they fold toward the front or the back is decided by the current direction state.
- Folding is not deformation. The piece changes orientation, which changes how it spans the boards.
- Folding a piece 3 cells wide gives it a depth range of 3, distributing it one cell per board across all three boards.
- The I piece is the exception. At 4 cells long, it cannot be folded while horizontal: folding would give it a depth range of 4, exceeding the three w boards and making its cells overlap each other on the same board position. Folding it while vertical changes nothing. The I is a line-filling specialist confined to a single board, and its inability to help other boards is its defining trait.
- When folding or depth movement carries a cell across the w boundary, it appears on the opposite end board. On the unfolded screen the piece can appear split across both ends, but it is a single connected piece.

## 6. Collision rules

Every move, rotation, fold, and direction flip passes through the same collision check.

- An action succeeds only if every resulting cell is empty. If even one cell overlaps a locked block, the entire action is cancelled.
- A result where the piece's own cells overlap each other on the same board position also fails.
- This applies equally to A/D movement and W/S direction flips: if a locked block occupies the destination, the piece cannot cross into that dimension.
- A piece never splits so that only part of it crosses.
- w is cyclic and has no walls, but a dimension with a high stack has its passage blocked. Deciding which dimension to keep clear becomes part of the strategy.

## 7. Dropping and clearing

### 7.1 Hard drop and pathfinding ghost

- The piece is manipulated while floating and is locked only by hard-dropping it with Space. There is no automatic falling and no manual step descent.
- The landing position is determined by pathfinding, not a straight vertical drop. Keeping the orientation, front/back direction state, and target position (x and base board) chosen by the player, the game explores every path that descends while sliding in x and base-board directions, and shows the lowest reachable landing point at the target position as a ghost.
- During descent there is no upward movement, rotation, folding, or direction flip. Detouring sideways to slip under an overhang is allowed; an overhang with no path under it still blocks.
- Pressing Space animates the piece down along the found path to its landing point.
- Whether to limit detour length is verified in the prototype. If filling cavities proves too easy, a limit on the number of slides is added.

### 7.2 Clear condition

At a given height y, lines clear when the lines of all three boards (w = 0, 1, 2) are complete.

The clear unit is 5 × 3 = 15 cells. Stacking one board well is never enough; the same height across three boards must be managed together. Even with perfect stacking, one clear requires four pieces' worth of cells.

### 7.3 Waiting lines

If only some boards' lines are completed first, they are not cleared; they remain as waiting lines. Blocks can continue to stack on top of them. Waiting lines are emphasized with a thick border, and the still-empty cells at the same height on the remaining boards are marked with faint dotted outlines, so the player can read exactly what must be filled to trigger a clear.

### 7.4 Clear rules by difficulty

Splitting the clear rule itself by difficulty is under consideration.

| Difficulty | Clear condition |
|---|---|
| Easy | A single completed line on one board clears immediately |
| Normal | Three boards' lines completed together clear (base rule) |
| Hard | Under consideration (combined with waiting-line expiry, etc.) |

## 8. Screen layout and visual language

### 8.1 Main screen: unfolded boards

Precise placement is read from the three boards unfolded side by side. The base board is highlighted, and every board the piece spans is visible at a glance.

### 8.2 Current-board coloring

- Only the part of the piece spanning the base board is filled with color.
- Cells protruding into other boards are filled with the same color; back (-z) cells use darker shading.
- Moving the base board or flipping the front/back direction shifts the colored part accordingly, so the current cross-section can be read from color alone.
- The original piece before descent is shown as a single shape, intact. The landing ghost, by contrast, is split across the dimension boards each cell belongs to. A form that reads as one piece in the original appears divided board by board in the ghost, so exactly what will remain on each board after landing can be verified at a glance.

### 8.3 Visual language

| Element | Rendering |
|---|---|
| Piece cells on the base board | Solid flat color |
| Cells protruding into other boards | Same-color fill; darker shading for back (-z) cells |
| Landing ghost | Translucent fill, split across the dimension boards each cell belongs to |
| Locked blocks | All solid |
| Waiting line | Thick border |
| Empty cells on remaining boards | Faint dotted outline |

### 8.4 Graphic style

- Flat-color graphics throughout. No rounded corners, gradients, shadows, or glow effects.
- All corners are right angles; blocks are solid fills.
- Black background with thin white grid lines as the default.
- The clear effect is a one-frame inversion followed by immediate removal, with no fade.
- Type and UI elements keep sharp, angular forms; separation comes from spacing and lines.

## 9. Minimap

The minimap is a projection view showing that the three boards are one 4D structure.

### 9.1 Form

- The three flat boards overlap in projection, appearing as three slabs with corresponding corners connected by lines.
- Board faces are transparent so overlapping boards never obscure the boards or pieces behind them.
- A slab's depth is only a projection line, not actual storage space. Movement that appears to go into the depth is exactly crossing into the neighboring dimension board.
- Slabs farther along w shrink and nest inward.
- Only the base dimension's slab outline is highlighted, preserving the projected form while keeping the current position readable.
- The active piece and ghost remain in the reference w lane. W/S translates the unchanged shape along the depth axis.

### 9.2 Cyclic conveyor animation

- The piece stays fixed at the center of the minimap while the boards move. The viewpoint follows the piece.
- On A/D movement, the slabs shift between the front, center, and back slots like a conveyor.
  - Example: with w = 1 in the center, moving to w = 2 makes the front w = 0 slide forward and disappear, w = 1 shift to the front slot, w = 2 shift to the center, and the vanished w = 0 reappear in the back slot.
  - Moving in the opposite direction runs the conveyor in reverse: the back slab disappears backward and reappears at the front.
- This animation communicates the cyclic structure of the w axis directly through screen motion.

### 9.3 Why projection is not the main screen

In a projection, a single screen position corresponds to many boards' cells, making exact positions hard to read in reverse. As stacks grow, front slabs occlude back slabs, and the three boards' lines that must clear together appear scattered. Projection therefore serves the minimap, title, background, and clear effects — atmosphere and overall structural awareness — while precise placement judgment belongs to the unfolded boards.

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

- **Giving the board z depth**: With z at 3 cells, the piece fits entirely inside a 3D well and w feels like just another 3D well next door. From the player's seat it becomes three 3D Tetris games played in alternation, and w loses its reason to exist. The board stays flat, and z is used only as a protrusion direction state.
- **Interpreting w as a timeline**: Mathematically the same coordinate design, but w as a spatial cyclic dimension is clearer. The time concept is separated into the 5D causality mode.
- **Two boards**: With w at two boards, movement feels like a toggle with no midpoint, and no sense of direction develops. Three boards it is.
- **Per-board color assignment**: Color could be mistaken for rule information, so it is assigned randomly at piece generation.
- **Projection as the main screen**: Limited to the minimap and effects for the reasons in section 9.3.

## 12. Differentiation from existing 4D Tetris games

- **HyperTetris** (1990s university mathematics project): A 4×4×4 board, 10 layers tall, makes one layer 64 cells. A full layer must be filled to clear, so clears almost never happen, and four projection views are shown simultaneously.
- **4DTris** (László Simon): One layer is 2×2×2 = 8 cells, 12 layers deep. A cube-within-a-cube projection with rotation-centered controls; closer to a mathematical curiosity than a game.
- This design keeps the board as three flat planes so every cell can be read, and makes the piece's protrusion crossing into another dimension the center of the game. It keeps Tetris's basic movement and hard drop, and focuses on spatial thinking through turn-based play with no automatic falling. The 15-cell clear unit is sized so clears happen at a realistic frequency.

## 13. Implementation notes

- Board state is a 3D array `grid[x][y][w]`, sized 5 × 12 × 3 = 180 cells.
- Pieces are defined as lists of local coordinates (x, y, d), where d is depth from the base plane.
- Piece state consists of position (x, y), center w board, depth state s (-1/0/+1), and the local coordinate list. Depth ranges 0/1 allow s=0 or ±1 respectively; depth range 2 allows all three states. For depth 2, a cell's board is `(w + d + s - 1) mod 3`. For depth 1, positions use `(w + d) mod 3` when s=+1 and `(w + d - 1) mod 3` when s=-1.
- Rotation is a 90-degree rotation in the xy plane; folding is a 90-degree rotation in the x-d plane. W/S moves the depth state one step, passing through center for depth-2 pieces.
- Reachable normalized rotation/fold states are precomputed per piece and deduplicated. Collision checks and previews use the same templates, which also store exposed faces and back-to-front 3D draw order.
- Every action computes its result first and applies only if all cells are empty and no two piece cells overlap.
- Hard-drop landing is computed by exploring the full position state space (x, y, base board) with orientation and direction state fixed. The state space is 5 × 12 × 3 = 180, movement allows only downward, x, and base-board slides, and the lowest supported state matching the target x and base board is chosen.
- Clear detection runs immediately after locking, checking three-board line completion at the heights the piece spans.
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

1. Are the three boards and height of 12 readable on screen?
2. Is the three-board clear frequency appropriate (turns per clear)?
3. Are landing and locking rules readable when a tetracube spans multiple boards?
4. Do front/back direction flips and base-board movement feel distinct?
5. Is the depth distinction between solid fill and back shading clear?
6. Is the translucent ghost clearly distinct from the active piece?
7. Does the minimap conveyor animation communicate the cyclic structure intuitively?
8. Does collision-blocked dimension movement feel like strategy rather than frustration?
9. How much easier does turn-based play get once learned? Are difficulty levers needed?
