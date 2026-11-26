import { london } from "./openings/london";
import { caroKann } from "./openings/carokann";
import { italian, queensGambit, scandinavian, sicilian } from "./openings/standard";
import { lessons } from "./lessons";
import type { Course } from "./types";

export const courses: Course[] = [london, caroKann, italian, queensGambit, sicilian, scandinavian];
export { lessons };

export const courseBySlug = (slug: string) => courses.find((c) => c.slug === slug);
export const lessonBySlug = (slug: string) => lessons.find((l) => l.slug === slug);
