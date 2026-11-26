# Chesser Design

Brief: A private chess trainer for one player. It analyses chess.com games, trains puzzles by theme and teaches openings.

## Tokens

| Role | Value | Use |
| --- | --- | --- |
| Canvas | `#0B1B2E` navy | Page background |
| Surface | `#12263D` | Grouped content |
| Surface 2 | `#1A3250` | Controls, pressed rows |
| Seal | `#4A6A85` seal blue | Dark board squares, locked nodes, secondary fills |
| Ink | `#F2F5F8` | Primary text |
| Muted | `#93A9BD` | Secondary text |
| Coral | `#FF6F61` | Primary action, active tab, engine arrows. Rare. |
| Good | `#3FBF8F` | Correct answers only |

Board: light `#E4EAF0`, dark `#6F8CA4`.

## Type

Figtree for everything, Geist Mono for evaluations and counts. Large titles 28 to 34 px bold, body 15 to 16 px.

## Layout

- Phone (under 768 px): bottom tab bar, single column.
- Tablet (768 to 1023 px): icon rail on the left, wider single column.
- Desktop (1024 px and up): sidebar with labels, board and panel side by side.

## Decisions

- Dark navy instead of black: the user chose seal blue and navy as base colors, and a dark surface keeps the board the brightest object on screen.
- Coral is the only saturated color besides the move classification badges. It marks what to tap next.
- No emoji in UI chrome. One custom SVG icon set with a 1.75 px stroke.
- Puzzle UI is in English as requested. The rest of the app stays German.
