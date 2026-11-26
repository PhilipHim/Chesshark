import { Suspense } from "react";
import { FreeBoard } from "./FreeBoard";

export default function BoardPage() {
  return (
    <Suspense fallback={null}>
      <FreeBoard />
    </Suspense>
  );
}
