# Chesser Design

Brief: A private chess trainer for one player. It analyses chess.com games, trains puzzles by theme and teaches openings.

## Tokens

| Role | Value | Use |
| --- | --- | --- |
| Canvas | `#2A6DB2` sky blue | Page background |
| Surface | `#3B80C4` | Cards and grouped content |
| Surface 2 | `#488DCF` | Controls, pressed rows |
| Seal | `#0F3A66` deep blue | Passed levels, toggles, track backgrounds |
| Ink | `#FFFFFF` | Primary text |
| Muted | `#D2E4F4` | Secondary text |
| Coral | `#FF6F61` | Primary action, active tab, engine arrows. Rare. |
| Good | `#7FE0B4` | Correct answers only |

Board: light `#EEF4FA`, dark `#82ACD3`. Last move: solid yellow `#F4E88E` / `#D6C766`. Move classifications use the chess.com colors and round icons (`ClassIcon`). Text is kept to the minimum: names, numbers, one action.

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
