"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, LayoutGrid, List } from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import type { CourseMeta } from "@/lib/types";
import { AppShell } from "./AppShell";
import { AuthGuard } from "./AuthGuard";

type CatalogViewMode = "list" | "cards";
const VIEW_STORAGE_KEY = "mes_cours:catalog_view";

interface CatalogDashboardProps {
  catalog: CourseMeta[];
}

export function CatalogDashboard({ catalog }: CatalogDashboardProps) {
  const { progress, isLessonDone } = useProgress();
  const [selectedCategory, setSelectedCategory] = useState<string>("Tous");
  const [viewMode, setViewMode] = useState<CatalogViewMode>("list");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === "cards" || saved === "list") {
        setViewMode(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleViewChange = (next: CatalogViewMode) => {
    setViewMode(next);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const c of catalog) set.add(c.category);
    return ["Tous", ...Array.from(set)];
  }, [catalog]);

  const filteredCourses = useMemo(() => {
    if (selectedCategory === "Tous") return catalog;
    return catalog.filter((c) => c.category === selectedCategory);
  }, [catalog, selectedCategory]);

  const totals = useMemo(() => {
    let totalLessons = 0;
    let totalQuizzes = 0;
    let doneLessons = 0;
    let answeredQuizzes = 0;
    let correctQuizzes = 0;

    for (const c of catalog) {
      totalLessons += c.totalLessons;
      totalQuizzes += c.totalQuizQuestions;
      doneLessons += c.lessonOrder.filter((lid) => isLessonDone(c.slug, lid)).length;
    }

    for (const hubId of Object.keys(progress.quizAnswers)) {
      const hub = progress.quizAnswers[hubId];
      for (const qid of Object.keys(hub)) {
        answeredQuizzes++;
        if (hub[qid].isCorrect) correctQuizzes++;
      }
    }

    return {
      totalLessons,
      totalQuizzes,
      doneLessons,
      answeredQuizzes,
      correctQuizzes,
    };
  }, [catalog, isLessonDone, progress.quizAnswers]);

  const resumeTarget = useMemo(() => {
    if (progress.lastVisited) {
      const course = catalog.find((c) => c.slug === progress.lastVisited?.courseSlug);
      if (course) {
        return {
          href: `/cours/${course.slug}/${progress.lastVisited.lessonId}`,
          label: `Reprendre ${course.shortTitle}`,
        };
      }
    }
    const first = catalog[0];
    return {
      href: first ? `/cours/${first.slug}/${first.lessonOrder[0]}` : "/cours/grc-iso-ebios/intro",
      label: "Commencer la lecture",
    };
  }, [catalog, progress.lastVisited]);

  return (
    <AuthGuard>
      <AppShell>
        <main className="page-shell">
          <div className="sheet-panel">
            <section className="hero-band" aria-label="Présentation du catalogue">
              <div>
                <h1 className="page-title">Catalogue des cours</h1>
              <p className="page-lead">
                {catalog.length} cours complets réunis dans un seul environnement de lecture, d&apos;évaluation par quiz et de simulation technique.
              </p>
              <div className="hero-actions">
                <Link href={resumeTarget.href} className="btn btn-primary">
                  <span>{resumeTarget.label}</span>
                  <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
                </Link>
                <Link href="/progression" className="btn">
                  <BarChart3 size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>Tableau de progression</span>
                </Link>
              </div>
            </div>

            <aside className="ledger-summary" aria-label="Inventaire du corpus">
              <div className="ledger-row">
                <span className="ledger-label">Cours disponibles</span>
                <span className="ledger-value">{catalog.length}</span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Leçons terminées</span>
                <span className="ledger-value">
                  {totals.doneLessons} / {totals.totalLessons}
                </span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Questions de quiz</span>
                <span className="ledger-value">
                  {totals.correctQuizzes} / {totals.totalQuizzes}
                </span>
              </div>
            </aside>
          </section>

          <div className="toolbar-row">
            <div className="tab-strip" role="tablist" aria-label="Filtrer par discipline">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  className={`tab-btn${selectedCategory === cat ? " active" : ""}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="toolbar-actions">
              <span className="mono-num toolbar-count">
                {filteredCourses.length} ouvrages affichés
              </span>
              <div className="view-toggle" role="group" aria-label="Mode d'affichage des cours">
                <button
                  type="button"
                  aria-pressed={viewMode === "list"}
                  className={`view-toggle-btn${viewMode === "list" ? " active" : ""}`}
                  onClick={() => handleViewChange("list")}
                >
                  <List size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Liste</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "cards"}
                  className={`view-toggle-btn${viewMode === "cards" ? " active" : ""}`}
                  onClick={() => handleViewChange("cards")}
                >
                  <LayoutGrid size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Cartes</span>
                </button>
              </div>
            </div>
          </div>

          {viewMode === "list" ? (
            <div className="catalogue-table-wrap">
              <table className="catalogue-table">
                <thead>
                  <tr>
                    <th>Cours</th>
                    <th>Discipline</th>
                    <th className="num">Leçons</th>
                    <th className="num">Quiz</th>
                    <th>Avancement</th>
                    <th>Accès</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.map((course) => {
                    const doneCount = course.lessonOrder.filter((id) =>
                      isLessonDone(course.slug, id)
                    ).length;
                    const pct =
                      course.totalLessons > 0
                        ? Math.round((doneCount / course.totalLessons) * 100)
                        : 0;
                    const startLesson =
                      progress.lastVisited?.courseSlug === course.slug
                        ? progress.lastVisited.lessonId
                        : course.lessonOrder[0];

                    return (
                      <tr key={course.slug}>
                        <td>
                          <Link
                            href={`/cours/${course.slug}/${startLesson}`}
                            className="course-name-link"
                          >
                            {course.shortTitle}
                          </Link>
                          <div className="course-desc-cell">{course.summary}</div>
                        </td>
                        <td>
                          <span className="category-tag">{course.category}</span>
                        </td>
                        <td className="num" data-label="Leçons">{course.totalLessons}</td>
                        <td className="num" data-label="Quiz">{course.totalQuizQuestions}</td>
                        <td className="progress-cell">
                          <span className="mono-num" style={{ fontSize: "0.875rem" }}>
                            {doneCount} / {course.totalLessons} ({pct} %)
                          </span>
                          <div className="progress-track" aria-hidden="true">
                            <div
                              className="progress-fill"
                              style={{
                                transform: `scaleX(${course.totalLessons > 0 ? doneCount / course.totalLessons : 0})`,
                              }}
                            />
                          </div>
                        </td>
                        <td>
                          <Link
                            href={`/cours/${course.slug}`}
                            className="btn btn-ghost"
                          >
                            <span>Sommaire</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="catalogue-cards-grid">
              {filteredCourses.map((course) => {
                const doneCount = course.lessonOrder.filter((id) =>
                  isLessonDone(course.slug, id)
                ).length;
                const pct =
                  course.totalLessons > 0
                    ? Math.round((doneCount / course.totalLessons) * 100)
                    : 0;
                const startLesson =
                  progress.lastVisited?.courseSlug === course.slug
                    ? progress.lastVisited.lessonId
                    : course.lessonOrder[0];

                return (
                  <article key={course.slug} className="course-card">
                    <Link
                      href={`/cours/${course.slug}/${startLesson}`}
                      className="course-card-media"
                      aria-label={`Ouvrir ${course.shortTitle}`}
                    >
                      <img
                        src={`/images/courses/${course.slug}.jpg`}
                        alt={`Illustration du cours ${course.shortTitle}`}
                        className="course-card-img"
                        loading="lazy"
                      />
                    </Link>

                    <div className="course-card-body">
                      <div className="course-card-meta">
                        <span className="category-tag">{course.category}</span>
                        <span className="mono-num course-card-stats">
                          {course.totalLessons} leçons · {course.totalQuizQuestions}Q
                        </span>
                      </div>

                      <h2 className="course-card-title">
                        <Link href={`/cours/${course.slug}/${startLesson}`}>
                          {course.shortTitle}
                        </Link>
                      </h2>

                      <p className="course-card-summary">{course.summary}</p>

                      <div className="course-card-footer">
                        <div className="course-card-progress">
                          <div className="course-card-progress-head">
                            <span>Progression</span>
                            <span className="mono-num">
                              {doneCount} / {course.totalLessons} ({pct} %)
                            </span>
                          </div>
                          <div className="progress-track" aria-hidden="true">
                            <div
                              className="progress-fill"
                              style={{
                                transform: `scaleX(${course.totalLessons > 0 ? doneCount / course.totalLessons : 0})`,
                              }}
                            />
                          </div>
                        </div>

                        <div className="course-card-actions">
                          <Link
                            href={`/cours/${course.slug}/${startLesson}`}
                            className="btn btn-primary"
                          >
                            <span>Ouvrir</span>
                            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                          </Link>
                          <Link
                            href={`/cours/${course.slug}`}
                            className="btn btn-ghost"
                          >
                            <span>Sommaire</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <footer className="site-footer">
        <span>Mes Cours</span>
        <span className="mono-num">
          {catalog.length} cours, {totals.totalLessons} leçons, {totals.totalQuizzes} questions
        </span>
      </footer>
    </AppShell>
    </AuthGuard>
  );
}
