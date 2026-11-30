"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, RotateCcw, Upload } from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import type { CourseMeta } from "@/lib/types";
import { AppShell } from "./AppShell";
import { AuthGuard } from "./AuthGuard";

interface ProgressDashboardProps {
  catalog: CourseMeta[];
}

const TOOL_DIRECTORY: Array<{
  id: string;
  label: string;
  courseSlug: string;
  courseName: string;
  lessonId: string;
}> = [
  { id: "appsec-vuln-triage", label: "Triage CVSS + EPSS + VEX", courseSlug: "appsec-devsecops", courseName: "AppSec & DevSecOps", lessonId: "ressources" },
  { id: "appsec-shift-left-roi", label: "Simulateur ROI Shift-Left", courseSlug: "appsec-devsecops", courseName: "AppSec & DevSecOps", lessonId: "ressources" },
  { id: "pentest-cvss-v31", label: "Calculateur CVSS v3.1", courseSlug: "ethical-hacking", courseName: "Ethical Hacking", lessonId: "ressources" },
  { id: "pentest-hashcat-gpu", label: "Simulateur Hashcat GPU", courseSlug: "ethical-hacking", courseName: "Ethical Hacking", lessonId: "ressources" },
  { id: "grc-ebios-rm", label: "Simulateur EBIOS RM (Ateliers 3 et 5)", courseSlug: "grc-iso-ebios", courseName: "GRC, ISO 2700x et EBIOS", lessonId: "ressources" },
  { id: "grc-iso27006-audit", label: "Dimensionnement Audit ISO 27006", courseSlug: "grc-iso-ebios", courseName: "GRC, ISO 2700x et EBIOS", lessonId: "ressources" },
  { id: "k8s-cluster-sizing", label: "Dimensionnement Cluster Kubernetes", courseSlug: "kubernetes", courseName: "Kubernetes", lessonId: "ressources" },
  { id: "k8s-hpa-simulator", label: "Simulateur HPA v2", courseSlug: "kubernetes", courseName: "Kubernetes", lessonId: "ressources" },
  { id: "k8s-cheatsheet", label: "Aide-Mémoire CLI Kubectl et Etcd", courseSlug: "kubernetes", courseName: "Kubernetes", lessonId: "ressources" },
  { id: "ds-bigo-comparator", label: "Comparateur Big-O", courseSlug: "structures-donnees", courseName: "Structures de Données", lessonId: "ressources" },
  { id: "ds-structure-advisor", label: "Assistant Choix de Structure", courseSlug: "structures-donnees", courseName: "Structures de Données", lessonId: "ressources" },
];

export function ProgressDashboard({ catalog }: ProgressDashboardProps) {
  const { progress, isLessonDone, exportProgress, importProgress, resetAllProgress } = useProgress();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string>("");

  const statsPerCourse = useMemo(() => {
    return catalog.map((course) => {
      const doneLessons = course.lessonOrder.filter((id) => isLessonDone(course.slug, id)).length;
      const prefix = `${course.slug}:`;
      let answered = 0;
      let correct = 0;

      for (const [hubId, answers] of Object.entries(progress.quizAnswers)) {
        if (hubId.startsWith(prefix)) {
          for (const rec of Object.values(answers)) {
            answered++;
            if (rec.isCorrect) correct++;
          }
        }
      }

      let checked = 0;
      for (const [itemId, val] of Object.entries(progress.checklistItems)) {
        if (val && itemId.startsWith(prefix)) checked++;
      }

      return {
        course,
        doneLessons,
        pctLessons: course.totalLessons > 0 ? Math.round((doneLessons / course.totalLessons) * 100) : 0,
        answered,
        correct,
        checked,
      };
    });
  }, [catalog, isLessonDone, progress.checklistItems, progress.quizAnswers]);

  const handleExport = () => {
    const json = exportProgress();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mes-cours-progression.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importProgress(text);
    setImportStatus(
      ok
        ? "Sauvegarde restaurée avec succès."
        : "Fichier JSON invalide : vérifiez le format d'export."
    );
    e.target.value = "";
  };

  return (
    <AuthGuard>
    <AppShell>
      <main className="page-shell">
        <div className="sheet-panel">
          <section className="hero-band">
            <div>
              <h1 className="page-title">Tableau de Progression</h1>
              <p className="page-lead">
                Suivi consolidé de vos leçons achevées, scores aux évaluations, grilles de contrôle et accès direct aux simulateurs.
              </p>
              <div className="hero-actions">
                <button type="button" className="btn btn-primary" onClick={handleExport}>
                  <Download size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Exporter JSON</span>
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Importer JSON</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  style={{ display: "none" }}
                  onChange={handleImportFile}
                />
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    resetAllProgress();
                    setImportStatus("Progression réinitialisée.");
                  }}
                >
                  <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Tout réinitialiser</span>
                </button>
              </div>
              {importStatus && (
                <p role="status" style={{ marginTop: "0.75rem", color: "var(--color-accent)" }}>
                  {importStatus}
                </p>
              )}
            </div>

            <aside className="ledger-summary" aria-label="Totaux personnels">
              <div className="ledger-row">
                <span className="ledger-label">Leçons validées</span>
                <span className="ledger-value">
                  {statsPerCourse.reduce((acc, s) => acc + s.doneLessons, 0)} /{" "}
                  {statsPerCourse.reduce((acc, s) => acc + s.course.totalLessons, 0)}
                </span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Bonnes réponses quiz</span>
                <span className="ledger-value">
                  {statsPerCourse.reduce((acc, s) => acc + s.correct, 0)} /{" "}
                  {statsPerCourse.reduce((acc, s) => acc + s.answered, 0)}
                </span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Points de checklist</span>
                <span className="ledger-value">
                  {statsPerCourse.reduce((acc, s) => acc + s.checked, 0)} /{" "}
                  {statsPerCourse.reduce((acc, s) => acc + s.course.totalChecklistItems, 0)}
                </span>
              </div>
            </aside>
          </section>

          <section style={{ marginTop: "2rem" }} aria-label="Détail par cours">
            <h2 style={{ fontSize: "1.25rem", marginBottom: "0.85rem" }}>Avancement par cours</h2>
            <div className="catalogue-table-wrap">
              <table className="catalogue-table">
                <thead>
                  <tr>
                    <th>Cours</th>
                    <th className="num">Leçons</th>
                    <th className="num">Quiz réussis</th>
                    <th className="num">Checklists</th>
                    <th>Ouvrir</th>
                  </tr>
                </thead>
                <tbody>
                  {statsPerCourse.map(({ course, doneLessons, pctLessons, answered, correct, checked }) => (
                    <tr key={course.slug}>
                      <td>
                        <Link href={`/cours/${course.slug}`} className="course-name-link">
                          {course.shortTitle}
                        </Link>
                      </td>
                      <td className="num" data-label="Leçons">
                        {doneLessons} / {course.totalLessons} ({pctLessons} %)
                      </td>
                      <td className="num" data-label="Quiz réussis">
                        {correct} / {answered} ({course.totalQuizQuestions} max)
                      </td>
                      <td className="num" data-label="Checklists">
                        {checked} / {course.totalChecklistItems}
                      </td>
                      <td>
                        <Link
                          href={`/cours/${course.slug}/${course.lessonOrder[0]}`}
                          className="btn btn-ghost"
                        >
                          <span>Lire</span>
                          <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section style={{ marginTop: "2.5rem" }} aria-label="Répertoire des simulateurs">
            <h2 style={{ fontSize: "1.25rem", marginBottom: "0.85rem" }}>
              Répertoire des calculateurs et simulateurs
            </h2>
            <div className="catalogue-table-wrap">
              <table className="catalogue-table">
                <thead>
                  <tr>
                    <th>Outil interactif</th>
                    <th>Cours source</th>
                    <th>Accès direct</th>
                  </tr>
                </thead>
                <tbody>
                  {TOOL_DIRECTORY.map((tool) => (
                    <tr key={tool.id}>
                      <td>{tool.label}</td>
                      <td>
                        <span className="category-tag">{tool.courseName}</span>
                      </td>
                      <td>
                        <Link
                          href={`/cours/${tool.courseSlug}/${tool.lessonId}`}
                          className="btn btn-ghost"
                        >
                          <span>Ouvrir l&apos;outil</span>
                          <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </AppShell>
    </AuthGuard>
  );
}
