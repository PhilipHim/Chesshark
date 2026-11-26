import { notFound } from "next/navigation";
import { THEMES } from "@/lib/puzzleThemes";
import { WorldView } from "./WorldView";

export function generateStaticParams() {
  return THEMES.map((t) => ({ theme: t.id }));
}

export default async function ThemePage({ params }: PageProps<"/puzzles/[theme]">) {
  const { theme } = await params;
  if (!THEMES.some((t) => t.id === theme)) notFound();
  return <WorldView themeId={theme} />;
}
