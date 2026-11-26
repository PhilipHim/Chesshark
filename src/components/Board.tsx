"use client";

import { Chessboard, type Arrow, type ChessboardOptions } from "react-chessboard";
import { Chess, type Square } from "chess.js";
import { useMemo, useState } from "react";

export type Badge = { square: string; symbol: string; color: string };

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

const LIGHT = "#e4eaf0";
const DARK = "#6f8ca4";
const LAST_MOVE = "rgba(255, 212, 92, 0.55)";
const SELECTED = "rgba(255, 111, 97, 0.5)";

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
    const c = highlight.color ?? LAST_MOVE;
    squareStyles[highlight.from] = { background: c };
    squareStyles[highlight.to] = { background: c };
  }
  if (selected) squareStyles[selected] = { background: SELECTED };
  for (const t of targets) {
    squareStyles[t] = {
      ...squareStyles[t],
      backgroundImage: "radial-gradient(circle, rgba(11,27,46,.28) 22%, transparent 24%)",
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
    boardStyle: { borderRadius: 10, overflow: "hidden", boxShadow: "0 10px 30px rgba(3, 10, 20, 0.45)" },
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
              top: "-6%",
              right: "-6%",
              width: "42%",
              height: "42%",
              borderRadius: "50%",
              background: badge.color,
              color: "#fff",
              fontSize: "clamp(9px, 2.6vw, 14px)",
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 1px 3px rgba(0,0,0,.5)",
              zIndex: 10,
              pointerEvents: "none",
            }}
          >
            {badge.symbol}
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
