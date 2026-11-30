import { notFound } from "next/navigation";
import { LessonReader } from "@/components/LessonReader";
import { getAllLessonParams, getCourseBySlug, getLessonData } from "@/lib/courses";

export function generateStaticParams() {
  return getAllLessonParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonSlug: string }>;
}) {
  const { courseSlug, lessonSlug } = await params;
  const course = getCourseBySlug(courseSlug);
  const lesson = getLessonData(courseSlug, lessonSlug);
  if (!course || !lesson) return { title: "Leçon introuvable" };
  return {
    title: `${lesson.title}: ${course.shortTitle}`,
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonSlug: string }>;
}) {
  const { courseSlug, lessonSlug } = await params;
  const course = getCourseBySlug(courseSlug);
  const lesson = getLessonData(courseSlug, lessonSlug);
  if (!course || !lesson) notFound();

  return <LessonReader course={course} lesson={lesson} />;
}
