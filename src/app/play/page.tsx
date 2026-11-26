import { Suspense } from "react";
import { PlayView } from "./PlayView";

export default function PlayPage() {
  return (
    <Suspense fallback={null}>
      <PlayView />
    </Suspense>
  );
}
