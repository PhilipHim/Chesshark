# Chesshark Design

Brief: A private chess trainer for one player. It analyses chess.com games, trains puzzles by theme and teaches openings.

## Tokens

| Role | Value | Use |
| --- | --- | --- |
| Canvas | `#03203D` Egyptian blue | Page background |
| Surface | `#0A2D50` | Cards and grouped content |
| Surface 2 | `#113A63` | Controls, pressed rows |
| Seal | `#539CC5` stone blue | Dark board squares, passed levels, toggles, progress |
| Ink | `#F4F8FB` | Primary text |
| Muted | `#9DB8CF` | Secondary text |
| Coral | `#FF6B35` sunset orange | Primary action, active tab, engine arrows. Rare. |
| Good | `#FF6B35` (same as accent) | Correct answers |

Board: light `#E6EFF6`, dark `#539CC5`. Last move: solid yellow `#F4E88E` / `#D6C766`. Move classifications use the chess.com colors and round icons (`ClassIcon`). Text is kept to the minimum: names, numbers, one action.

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
