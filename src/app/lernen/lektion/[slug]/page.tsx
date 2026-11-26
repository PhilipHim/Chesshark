import { notFound } from "next/navigation";
import { lessonBySlug, lessons } from "@/content";
import { LessonView } from "./LessonView";

export function generateStaticParams() {
  return lessons.map((l) => ({ slug: l.slug }));
}

export default async function LessonPage({ params }: PageProps<"/lernen/lektion/[slug]">) {
  const { slug } = await params;
  if (!lessonBySlug(slug)) notFound();
  return <LessonView slug={slug} />;
}
