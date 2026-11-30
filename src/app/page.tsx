import { LandingPage } from "@/components/LandingPage";
import { getCatalog } from "@/lib/courses";

export default function HomePage() {
  const catalog = getCatalog();
  const stats = {
    courseCount: catalog.length,
    lessonCount: catalog.reduce((sum, c) => sum + c.totalLessons, 0),
    quizCount: catalog.reduce((sum, c) => sum + c.totalQuizQuestions, 0),
    toolCount: catalog.reduce((sum, c) => sum + c.tools.length, 0),
  };

  return <LandingPage stats={stats} />;
}
