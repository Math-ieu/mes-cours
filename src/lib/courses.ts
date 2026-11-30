import fs from "node:fs";
import path from "node:path";
import type { CourseMeta, LessonData } from "./types";

const DATA_ROOT = path.join(process.cwd(), "src", "data");

let cachedCatalog: CourseMeta[] | null = null;

export function getCatalog(): CourseMeta[] {
  if (cachedCatalog) return cachedCatalog;
  const raw = fs.readFileSync(path.join(DATA_ROOT, "catalog.json"), "utf-8");
  cachedCatalog = JSON.parse(raw) as CourseMeta[];
  return cachedCatalog;
}

export function getCourseBySlug(slug: string): CourseMeta | undefined {
  return getCatalog().find((c) => c.slug === slug);
}

export function getLessonData(courseSlug: string, lessonId: string): LessonData | null {
  if (!/^[a-z0-9-]+$/i.test(courseSlug) || !/^[a-z0-9_-]+$/i.test(lessonId)) {
    return null;
  }
  const filePath = path.join(DATA_ROOT, "courses", courseSlug, `${lessonId}.json`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as LessonData;
}

export function getAllLessonParams(): Array<{ courseSlug: string; lessonSlug: string }> {
  const params: Array<{ courseSlug: string; lessonSlug: string }> = [];
  for (const course of getCatalog()) {
    for (const lessonId of course.lessonOrder) {
      params.push({ courseSlug: course.slug, lessonSlug: lessonId });
    }
  }
  return params;
}
