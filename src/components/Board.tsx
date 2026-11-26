"use client";

import { Chessboard, type Arrow, type ChessboardOptions } from "react-chessboard";
import { Chess, type Square } from "chess.js";
import { useMemo, useState } from "react";
import type { MoveClass } from "@/lib/classify";
import { ClassIcon } from "./ClassIcon";

export type Badge = { square: string; cls: MoveClass };

type Props = {
  fen: string;
  orientation?: "white" | "black";
  arrows?: Arrow[];
  highlight?: { from: string; to: string; color?: string } | null;
  badge?: Badge | null;
  /** Enables moving pieces. Return true if the move was accepted. */
  onMove?: (from: string, to: string, promotion?: string) => boolean;
  id?: string;
};

const LIGHT = "#e6eff6";
const DARK = "#539cc5";
const LAST_LIGHT = "#f4e88e";
const LAST_DARK = "#d6c766";
const isDark = (sq: string) => (sq.charCodeAt(0) - 97 + Number(sq[1])) % 2 === 1;
const SELECTED = "rgba(255, 107, 53, 0.5)";

export function Board({ fen, orientation = "white", arrows = [], highlight, badge, onMove, id = "board" }: Props) {
  const [selected, setSelected] = useState<string | null>(null);

  const targets = useMemo(() => {
    if (!selected || !onMove) return [];
    try {
      return new Chess(fen).moves({ square: selected as Square, verbose: true }).map((m) => m.to);
    } catch {
      return [];
    }
  }, [selected, fen, onMove]);

  const squareStyles: Record<string, React.CSSProperties> = {};
  if (highlight) {
    for (const sq of [highlight.from, highlight.to]) {
      squareStyles[sq] = { background: highlight.color ?? (isDark(sq) ? LAST_DARK : LAST_LIGHT) };
    }
  }
  if (selected) squareStyles[selected] = { background: SELECTED };
  for (const t of targets) {
    squareStyles[t] = {
      ...squareStyles[t],
      backgroundImage: "radial-gradient(circle, rgba(15,58,102,.3) 22%, transparent 24%)",
    };
  }

  const tryMove = (from: string, to: string) => {
    if (!onMove) return false;
    const chess = new Chess(fen);
    const piece = chess.get(from as Square);
    const promo =
      piece?.type === "p" && (to[1] === "8" || to[1] === "1") ? "q" : undefined;
    return onMove(from, to, promo);
  };

  const options: ChessboardOptions = {
    id,
    position: fen,
    boardOrientation: orientation,
    arrows,
    allowDrawingArrows: true,
    allowDragging: !!onMove,
    animationDurationInMs: 180,
    lightSquareStyle: { backgroundColor: LIGHT },
    darkSquareStyle: { backgroundColor: DARK },
    boardStyle: { borderRadius: 10, overflow: "hidden", boxShadow: "0 10px 30px rgba(8, 30, 60, 0.35)" },
    squareStyles,
    clearArrowsOnPositionChange: true,
    canDragPiece: ({ piece }) => !!onMove && piece.pieceType[0] === fen.split(" ")[1],
    onPieceDrop: ({ sourceSquare, targetSquare }) => {
      setSelected(null);
      if (!targetSquare) return false;
      return tryMove(sourceSquare, targetSquare);
    },
    onSquareClick: ({ square, piece }) => {
      if (!onMove) return;
      const turn = fen.split(" ")[1];
      if (selected && targets.includes(square as Square)) {
        tryMove(selected, square);
        setSelected(null);
        return;
      }
      if (piece && piece.pieceType[0] === turn) setSelected(square === selected ? null : square);
      else setSelected(null);
    },
    squareRenderer: ({ square, children }) => (
      <div style={{ position: "relative", width: "100%", height: "100%", ...squareStyles[square] }}>
        {children}
        {badge && badge.square === square && (
          <span
            style={{
              position: "absolute",
              top: "-14%",
              right: "-14%",
              display: "flex",
              width: "46%",
              height: "46%",
              zIndex: 10,
              pointerEvents: "none",
            }}
          >
            <ClassIcon cls={badge.cls} size="100%" shadow />
          </span>
        )}
      </div>
    ),
  };

  return (
    <div className="w-full select-none touch-none">
      <Chessboard options={options} />
    </div>
  );
}
