"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import type { CourseMeta } from "@/lib/types";
import { AppShell } from "./AppShell";
import { AuthGuard } from "./AuthGuard";

interface CourseOverviewProps {
  course: CourseMeta;
}

export function CourseOverview({ course }: CourseOverviewProps) {
  const { progress, isLessonDone } = useProgress();

  const doneCount = course.lessonOrder.filter((id) => isLessonDone(course.slug, id)).length;
  const pct = course.totalLessons > 0 ? Math.round((doneCount / course.totalLessons) * 100) : 0;

  const nextUnread =
    course.lessonOrder.find((id) => !isLessonDone(course.slug, id)) ?? course.lessonOrder[0];

  const resumeId =
    progress.lastVisited?.courseSlug === course.slug ? progress.lastVisited.lessonId : nextUnread;

  return (
    <AuthGuard>
    <AppShell>
      <main className="page-shell">
        <div className="sheet-panel">
          <nav className="breadcrumb-bar" aria-label="Fil d'Ariane">
            <div className="breadcrumb-trail">
              <Link href="/catalogue">Catalogue</Link>
              <span aria-hidden="true">/</span>
              <span>{course.shortTitle}</span>
            </div>
            <span className="category-tag">{course.category}</span>
          </nav>

          <section className="hero-band">
            <div>
              <h1 className="page-title">{course.shortTitle}</h1>
              <p className="page-lead">{course.summary}</p>
              <div className="hero-actions">
                <Link href={`/cours/${course.slug}/${resumeId}`} className="btn btn-primary">
                  <span>{doneCount > 0 ? "Reprendre le cours" : "Démarrer le cours"}</span>
                  <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
                </Link>
                <Link href="/catalogue" className="btn btn-ghost">
                  <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Retour au catalogue</span>
                </Link>
              </div>
            </div>

            <aside className="ledger-summary" aria-label="Résumé du cours">
              <div className="ledger-row">
                <span className="ledger-label">Leçons terminées</span>
                <span className="ledger-value">
                  {doneCount} / {course.totalLessons} ({pct} %)
                </span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Questions d&apos;évaluation</span>
                <span className="ledger-value">{course.totalQuizQuestions}</span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Points de checklist</span>
                <span className="ledger-value">{course.totalChecklistItems}</span>
              </div>
            </aside>
          </section>

          <section aria-label="Table des matières complète" style={{ marginTop: "2rem" }}>
            {course.parts.map((part) => (
              <div key={part.title} style={{ marginBottom: "2rem" }}>
                <h2
                  style={{
                    fontSize: "1.1875rem",
                    margin: "0 0 0.75rem",
                    paddingBottom: "0.45rem",
                    borderBottom: "var(--rule-bar) solid var(--color-rule-2)",
                  }}
                >
                  {part.title}
                </h2>
                <div className="catalogue-table-wrap">
                  <table className="catalogue-table">
                    <thead>
                      <tr>
                        <th>État</th>
                        <th>Leçon</th>
                        <th>Type</th>
                        <th className="num">Quiz</th>
                      </tr>
                    </thead>
                    <tbody>
                      {part.lessons.map((lesson) => {
                        const done = isLessonDone(course.slug, lesson.id);
                        return (
                          <tr key={lesson.id}>
                            <td style={{ width: "110px", whiteSpace: "nowrap" }}>
                              {done ? (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "0.35rem",
                                    color: "var(--color-ok)",
                                    fontFamily: "var(--font-display)",
                                    fontSize: "0.85rem",
                                    fontWeight: 500,
                                  }}
                                >
                                  <Check size={14} strokeWidth={2.25} aria-hidden="true" />
                                  <span>Terminée</span>
                                </span>
                              ) : (
                                <span
                                  style={{
                                    color: "var(--color-muted)",
                                    fontFamily: "var(--font-display)",
                                    fontSize: "0.85rem",
                                  }}
                                >
                                  À lire
                                </span>
                              )}
                            </td>
                            <td>
                              <Link
                                href={`/cours/${course.slug}/${lesson.id}`}
                                className="course-name-link"
                              >
                                {lesson.title}
                              </Link>
                            </td>
                            <td style={{ color: "var(--color-muted)" }}>{lesson.meta || "Leçon"}</td>
                            <td className="num" data-label="Quiz">{lesson.quizCount > 0 ? lesson.quizCount : "0"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </section>
        </div>
      </main>
    </AppShell>
    </AuthGuard>
  );
}
