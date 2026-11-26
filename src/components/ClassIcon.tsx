import { CLASS_INFO, type MoveClass } from "@/lib/classify";

const GLYPH: Partial<Record<MoveClass, string>> = {
  brilliant: "!!",
  great: "!",
  inaccuracy: "?!",
  mistake: "?",
  blunder: "??",
};

function Shape({ cls }: { cls: MoveClass }) {
  const s = { fill: "none", stroke: "#fff", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (cls) {
    case "best":
      return <path d="M12 5.2l2.05 4.15 4.6.67-3.33 3.24.79 4.57L12 15.68l-4.11 2.15.79-4.57-3.33-3.24 4.6-.67z" fill="#fff" />;
    case "excellent":
      return (
        <path
          d="M7.5 11v6.5M7.5 11l3-5.2c.9 0 1.6.7 1.6 1.6V10h3.6c.8 0 1.4.8 1.2 1.6l-1 4.6c-.2.7-.8 1.3-1.6 1.3H7.5"
          {...s}
          strokeWidth={2.2}
        />
      );
    case "good":
      return <path d="M7.2 12.4l3.2 3.2 6.4-6.8" {...s} />;
    case "miss":
      return <path d="M8.3 8.3l7.4 7.4M15.7 8.3l-7.4 7.4" {...s} />;
    case "forced":
      return <path d="M7 12h9.5m-3.5-3.8L16.8 12 13 15.8" {...s} />;
    default:
      return (
        <text
          x="12"
          y="16.3"
          textAnchor="middle"
          fontSize={GLYPH[cls]!.length > 1 ? 11.5 : 13.5}
          fontWeight={900}
          fill="#fff"
          fontFamily="system-ui, sans-serif"
          letterSpacing={-0.6}
        >
          {GLYPH[cls]}
        </text>
      );
  }
}

/** Round move-classification badge in the style chess.com uses. */
export function ClassIcon({ cls, size = 20, shadow = false }: { cls: MoveClass; size?: number | string; shadow?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label={CLASS_INFO[cls].label}
      className="shrink-0"
      style={shadow ? { filter: "drop-shadow(0 1px 2px rgba(0,0,0,.45))" } : undefined}
    >
      <circle cx="12" cy="12" r="11" fill={CLASS_INFO[cls].color} stroke="#fff" strokeOpacity={shadow ? 0.9 : 0} strokeWidth={1.2} />
      <Shape cls={cls} />
    </svg>
  );
}
