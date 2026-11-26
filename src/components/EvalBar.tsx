import { winPercent } from "@/lib/classify";
import { formatEval } from "@/lib/explain";

export function EvalBar({ cp, orientation }: { cp: number; orientation: "white" | "black" }) {
  const white = winPercent(cp);
  const flipped = orientation === "black";
  return (
    <div
      className={`relative flex w-4 shrink-0 overflow-hidden rounded-md bg-[#173f68] ${
        flipped ? "flex-col" : "flex-col-reverse"
      }`}
    >
      <div className="bg-[#e9eef3] transition-all duration-300" style={{ height: `${white}%` }} />
      <span
        className={`tabular absolute left-0 right-0 text-center font-mono text-[8px] font-bold ${
          cp >= 0 !== flipped ? "bottom-1 text-[#173f68]" : "top-1 text-[#e9eef3]"
        }`}
      >
        {formatEval(cp).replace("+", "")}
      </span>
    </div>
  );
}
