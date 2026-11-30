import { CatalogDashboard } from "@/components/CatalogDashboard";
import { getCatalog } from "@/lib/courses";

export const metadata = {
  title: "Catalogue des cours — Mes Cours",
};

export default function CataloguePage() {
  const catalog = getCatalog();
  return <CatalogDashboard catalog={catalog} />;
}
