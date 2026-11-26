import { winPercent } from "@/lib/classify";
import { formatEval } from "@/lib/explain";

export function EvalBar({ cp, orientation }: { cp: number; orientation: "white" | "black" }) {
  const white = winPercent(cp);
  const flipped = orientation === "black";
  return (
    <div
      className={`relative w-3.5 shrink-0 overflow-hidden rounded bg-[#403d39] flex ${
        flipped ? "flex-col" : "flex-col-reverse"
      }`}
    >
      <div className="bg-[#f0eee9] transition-all duration-300" style={{ height: `${white}%` }} />
      <span
        className={`absolute left-0 right-0 text-center text-[8px] font-bold ${
          cp >= 0 !== flipped ? "bottom-0.5 text-[#403d39]" : "top-0.5 text-[#f0eee9]"
        }`}
      >
        {formatEval(cp).replace("+", "")}
      </span>
    </div>
  );
}
