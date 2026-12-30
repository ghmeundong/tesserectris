# TEsserecTRIS UI Rules

## Purpose

Keep the board and controls readable across screen sizes and input methods. Prefer clear communication of game state over decoration.

## Responsive sizing and units

- Use `rem` as the primary unit for UI sizing. Set the root font size to `clamp(1rem, 1vw, 1.5rem)` so it scales with viewport width between 16px and 24px.
- Size text, spacing, keycaps, and previews in `rem`, using `vw` or `vh` inside `clamp()` only when fluid adjustment is needed.
- Size board cells with both viewport width and height in mind, using `vw`/`vh` and a separate range for mobile.
- Reserve `px` for details that should not scale with the viewport, such as borders and focus outlines. Respect `env(safe-area-inset-*)` for safe areas.
- Prefer adjusting shared sizing rules over accumulating one-off breakpoints for large screens.

## Layout

- Desktop uses three columns: controls on the left, the board in the center, and piece information on the right.
- Center the middle `w=1` board exactly; derive the desktop offset from the row-label width and matrix gap so the side spacing stays balanced at every viewport size.
- Align the desktop sidebar and minimap to the side facing the board, so empty container space does not enlarge the visual gap.
- Keep the desktop right sidebar the same width as the minimap and center its contents within that width. Scale cropped piece previews up modestly on desktop to use the surrounding whitespace.
- Mobile prioritizes the board and piece information, with controls near the bottom. Touch controls should remain easy to tap.
- Show Classic and Endless high scores beneath their menu choices only after a game-over record exists; do not show a Practice high score.
- On the mobile board, horizontal swipes move the active piece along X and repeat every 140 ms while held; changing direction while dragging reverses movement without lifting. Upward swipes rotate clockwise immediately. A downward hard-drop waits for release and is canceled if the drag changes direction. Taps on a board select its W column and Z direction. Taps within one cell of an active cell count as touching the piece only within the focused reference board; horizontal drags yaw it in the drag direction, while vertical drags move it along Z (up is negative, down is positive).
- Keep the minimap at the bottom of the right sidebar on both desktop and mobile.
- The mobile `?` help should explain touch gestures as well as keyboard controls and stay synchronized with the board behavior. Layer it above the current, queue, and hold previews but below the minimap.
- Prevent essential controls and current-piece information from being clipped on small screens. Account for safe areas and available vertical space.

## Color and typography

- Use a black background with light gray or white primary text for contrast.
- Use gray for supporting or inactive information and blue for current selection or focus.
- Piece colors are primarily decorative. Also use board highlighting and shape to communicate position and state.
- Keep headings short and consistent, using uppercase styling. Supporting copy should have lower visual priority than headings.
- Do not add shadows, gradients, or decorative animation to the default UI.

## Input and state feedback

- Keyboard input and mobile buttons must trigger the same game actions.
- Provide visible `:focus-visible` states for keyboard navigation. Keep mobile touch targets large enough to tap comfortably.
- On game over, show only large `GAME OVER` text centered on screen. On mobile, show a `Retry` button below it that performs the same action as the R key.
- Show `Continue` above the mode choices only when a resumable game exists. Hide it on first entry and after game over.
- Escape and the mobile exit button must use the same return-to-menu behavior.

## Implementation guidance

- The responsive layout uses a mobile breakpoint at `47.5em`; wider viewports use the desktop layout.
- For UI sizing changes, first adjust the shared relative-size scale and relevant component `clamp()` values.
- Keep board-cell sizing distinct from surrounding UI sizing. Fit the board to the play area while keeping surrounding UI readable.
