# Scoring System

TEsserecTRIS uses a scoring system derived from modern Tetris scoring, adjusted for the geometry and rarity of clears in four dimensions.

## Design Rationale

A line clear in TEsserecTRIS requires filling the same row across all three W boards: 15 cells in total, compared with 10 cells in Tetris. The board is also shorter, at 12 rows instead of 20, leaving less room to recover from mistakes.

These two factors give a base difficulty multiplier:

```
(15 / 10) × (20 / 12) = 2.5
```

Rarer achievements are scaled further. Clearing one line takes an average of 2.5 pieces in Tetris and 3.75 pieces in TEsserecTRIS, a ratio of 1.5. Each additional coordinated condition — an extra simultaneous line, a consecutive clear, a multi-board slot — is treated as multiplying the rarity by this ratio:

```
Multiplier = 2.5 × 1.5^k
```

where `k` is the number of additional coordinated conditions beyond a basic line clear.

## Line Clears

Simultaneous line clears increase `k` by one for each additional line.

| Clear | Base Score | `k` | Multiplier | Points |
| --- | ---: | ---: | ---: | ---: |
| Single | 100 | 0 | 2.5 | **250** |
| Double | 300 | 1 | 3.75 | **1,125** |
| Triple | 500 | 2 | 5.625 | **2,813** |
| Quadruple | 800 | 3 | 8.4375 | **6,750** |

## Combo

Clearing lines on consecutive placements builds a combo. The first clear starts the combo; each subsequent consecutive clear awards a bonus that grows with the combo count. Placing a piece without clearing a line resets the combo.

| Combo | Bonus |
| ---: | ---: |
| 1 | **+188** |
| 2 | **+563** |
| 3 | **+1,266** |
| 4 | **+2,531** |

Higher combos continue to follow the same formula.

## Fold Spin

A fold spin occurs when the final action before locking is a fold (Rotate xz) that inserts the piece into a slot it could not enter without folding, and the placement clears at least one line.

Because the slot must be coordinated across multiple W boards, a fold spin is valued at `k = 2`:

**Fold spin clear: +2,250 points**, in addition to the line clear score.

## Perfect Clear

If a line clear leaves all three W boards completely empty, it is a perfect clear. A perfect clear requires placing 15 pieces with no wasted cells, compared with 10 pieces in Tetris, and is valued at `k = 5`:

**Perfect clear: +18,984 points**, in addition to all other bonuses.

## Drop Points

- Soft drop: **1 point per cell**
- Hard drop: **2 points per cell**

Drop points are not awarded in Practice mode.

## Stacking Bonuses

All bonuses stack. For example, a fold spin double with a combo of 1 awards:

```
1,125 + 2,250 + 188 = 3,563 points
```
