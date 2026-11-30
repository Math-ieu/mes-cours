import { ProgressDashboard } from "@/components/ProgressDashboard";
import { getCatalog } from "@/lib/courses";

export default function ProgressionPage() {
  const catalog = getCatalog();
  return <ProgressDashboard catalog={catalog} />;
}
