import { CLASS_INFO } from "@/lib/classify";
import { winPercent } from "@/lib/classify";
import type { MoveAnalysis } from "@/lib/db";

type Props = { start: number; moves: MoveAnalysis[]; ply: number; onSelect: (ply: number) => void };

export function EvalGraph({ start, moves, ply, onSelect }: Props) {
  const W = 300;
  const H = 64;
  const values = [start, ...moves.map((m) => m.evalAfter)].map(winPercent);
  const step = values.length > 1 ? W / (values.length - 1) : W;
  const pts = values.map((v, i) => `${i * step},${H - (v / 100) * H}`);
  const area = `0,${H} ${pts.join(" ")} ${W},${H}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Evaluation graph of the game"
      className="h-20 w-full cursor-pointer overflow-hidden rounded-xl bg-[#173f68]"
      onClick={(e) => {
        const r = (e.currentTarget as SVGElement).getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * W;
        onSelect(Math.max(0, Math.min(moves.length, Math.round(x / step))));
      }}
    >
      <polygon points={area} fill="#e9eef3" />
      <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="#7aa6cf" strokeWidth="0.5" />
      {moves.map((m, i) =>
        ["brilliant", "great", "mistake", "miss", "blunder"].includes(m.cls) ? (
          <circle
            key={m.ply}
            cx={(i + 1) * step}
            cy={H - (values[i + 1] / 100) * H}
            r="2.4"
            fill={CLASS_INFO[m.cls].color}
            vectorEffect="non-scaling-stroke"
          />
        ) : null,
      )}
      <line x1={ply * step} x2={ply * step} y1="0" y2={H} stroke="#ff6b35" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
