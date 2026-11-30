import { notFound } from "next/navigation";
import { CourseOverview } from "@/components/CourseOverview";
import { getCatalog, getCourseBySlug } from "@/lib/courses";

export function generateStaticParams() {
  return getCatalog().map((c) => ({ courseSlug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const course = getCourseBySlug(courseSlug);
  return {
    title: course ? `${course.shortTitle}: Mes Cours` : "Cours introuvable",
  };
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const course = getCourseBySlug(courseSlug);
  if (!course) notFound();
  return <CourseOverview course={course} />;
}
