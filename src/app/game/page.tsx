import { Suspense } from "react";
import { AnalysisView } from "./AnalysisView";

export default function GamePage() {
  return (
    <Suspense fallback={<p className="p-6 text-muted">Loading...</p>}>
      <AnalysisView />
    </Suspense>
  );
}
