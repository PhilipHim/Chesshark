import { notFound } from "next/navigation";
import { courseBySlug, courses } from "@/content";
import { CourseView } from "./CourseView";

export function generateStaticParams() {
  return courses.map((c) => ({ slug: c.slug }));
}

export default async function CoursePage({ params }: PageProps<"/lernen/eroeffnung/[slug]">) {
  const { slug } = await params;
  const course = courseBySlug(slug);
  if (!course) notFound();
  return <CourseView slug={course.slug} />;
}
