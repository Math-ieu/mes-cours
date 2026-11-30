import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default function NotFound() {
  return (
    <AppShell>
      <main className="page-shell">
        <div className="sheet-panel">
          <h1 className="page-title">Page introuvable</h1>
          <p className="page-lead">
            La leçon ou le manuel demandé n&apos;existe pas à cette adresse.
          </p>
          <div className="hero-actions">
            <Link href="/" className="btn btn-primary">
              <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Revenir au catalogue</span>
            </Link>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
