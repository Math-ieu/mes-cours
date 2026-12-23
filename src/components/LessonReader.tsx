"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { renderLatexInHtml } from "@/lib/latex";
import { useProgress } from "@/lib/progress-store";
import type { CourseMeta, LessonData } from "@/lib/types";
import { AppShell } from "./AppShell";
import { AuthGuard } from "./AuthGuard";
import { CourseSidebar } from "./CourseSidebar";
import { LessonContentBlocks } from "./LessonContentBlocks";

interface LessonReaderProps {
  course: CourseMeta;
  lesson: LessonData;
}

export function LessonReader({ course, lesson }: LessonReaderProps) {
  return (
    <AuthGuard>
      <LessonReaderInner course={course} lesson={lesson} />
    </AuthGuard>
  );
}

const SIDEBAR_COLLAPSED_KEY = "mes_cours:sidebar_collapsed";

function LessonReaderInner({ course, lesson }: LessonReaderProps) {
  const router = useRouter();
  const { isLessonDone, toggleLessonDone, recordVisit } = useProgress();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      setSidebarCollapsed(localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const idx = course.lessonOrder.indexOf(lesson.id);
  const prevId = idx > 0 ? course.lessonOrder[idx - 1] : null;
  const nextId = idx >= 0 && idx < course.lessonOrder.length - 1 ? course.lessonOrder[idx + 1] : null;
  const done = isLessonDone(course.slug, lesson.id);

  useEffect(() => {
    recordVisit(course.slug, lesson.id);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [course.slug, lesson.id, recordVisit]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName ?? "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === "ArrowRight" && nextId) {
        router.push(`/cours/${course.slug}/${nextId}`);
      } else if (e.key === "ArrowLeft" && prevId) {
        router.push(`/cours/${course.slug}/${prevId}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [course.slug, nextId, prevId, router]);

  const handleCompleteAndContinue = () => {
    toggleLessonDone(course.slug, lesson.id, true);
    if (nextId) {
      router.push(`/cours/${course.slug}/${nextId}`);
    } else {
      router.push(`/cours/${course.slug}`);
    }
  };

  return (
    <AppShell
      showMenuToggle
      menuOpen={mobileMenuOpen}
      onToggleMenu={() => setMobileMenuOpen((prev) => !prev)}
    >
      <div
        className={`reader-layout${mobileMenuOpen ? " nav-open" : ""}${
          sidebarCollapsed ? " sidebar-collapsed" : ""
        }`}
      >
        <CourseSidebar
          course={course}
          currentLessonId={lesson.id}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleSidebarCollapse}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
        <div
          className="sidebar-scrim"
          role="presentation"
          onClick={() => setMobileMenuOpen(false)}
        />

        <main className="reader-main">
          <article className="reader-sheet">
            <nav className="breadcrumb-bar" aria-label="Fil d'Ariane">
              <div className="breadcrumb-trail">
                <Link href="/catalogue">Catalogue</Link>
                <span aria-hidden="true">/</span>
                <Link href={`/cours/${course.slug}`}>{course.shortTitle}</Link>
                <span aria-hidden="true">/</span>
                <span>{lesson.partTitle}</span>
              </div>
              <span className="mono-num">
                Leçon {idx + 1} sur {course.totalLessons}
              </span>
            </nav>

            <header className="lesson-header">
              <h1 className="lesson-title">{lesson.title}</h1>
              {lesson.subtitle && <p className="lesson-subtitle">{lesson.subtitle}</p>}
              {lesson.leadHtml && (
                <p
                  className="lesson-lead"
                  dangerouslySetInnerHTML={{ __html: renderLatexInHtml(lesson.leadHtml) }}
                />
              )}
            </header>

            <LessonContentBlocks
              lessonKey={`${course.slug}:${lesson.id}`}
              blocks={lesson.blocks}
            />

            <footer className="lesson-footer">
              {prevId ? (
                <Link href={`/cours/${course.slug}/${prevId}`} className="btn">
                  <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Précédent</span>
                </Link>
              ) : (
                <button type="button" className="btn" disabled>
                  <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Précédent</span>
                </button>
              )}

              <span className="lesson-footer-spacer" />

              <button
                type="button"
                className={`btn${done ? " btn-done" : ""}`}
                onClick={() => toggleLessonDone(course.slug, lesson.id)}
              >
                <Check size={15} strokeWidth={2} aria-hidden="true" />
                <span>{done ? "Leçon terminée" : "Marquer comme terminé"}</span>
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleCompleteAndContinue}
              >
                <span>{nextId ? "Terminer et continuer" : "Terminer le cours"}</span>
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </footer>
          </article>
        </main>
      </div>
    </AppShell>
  );
}
