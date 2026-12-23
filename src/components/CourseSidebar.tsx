"use client";

import React from "react";
import Link from "next/link";
import { Check, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import type { CourseMeta } from "@/lib/types";

interface CourseSidebarProps {
  course: CourseMeta;
  currentLessonId: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}

export function CourseSidebar({
  course,
  currentLessonId,
  collapsed = false,
  onToggleCollapse,
  onCloseMobile,
}: CourseSidebarProps) {
  const { isLessonDone } = useProgress();

  const doneCount = course.lessonOrder.filter((id) => isLessonDone(course.slug, id)).length;
  const pct = course.totalLessons > 0 ? Math.round((doneCount / course.totalLessons) * 100) : 0;

  return (
    <aside
      id="course-sidebar"
      className="reader-sidebar"
      aria-label="Sommaire du cours"
    >
      <div className="sidebar-head">
        <div className="sidebar-head-row">
          <h2 className="sidebar-course-title">
            <Link href={`/cours/${course.slug}`} onClick={onCloseMobile}>
              {course.shortTitle}
            </Link>
          </h2>
          <div className="sidebar-head-actions">
            {onToggleCollapse && (
              <button
                type="button"
                className="btn btn-ghost sidebar-collapse-btn"
                onClick={onToggleCollapse}
                aria-label={collapsed ? "Afficher le sommaire" : "Réduire le sommaire"}
                title={collapsed ? "Afficher le sommaire" : "Réduire le sommaire"}
                aria-expanded={!collapsed}
                aria-controls="course-sidebar-content"
              >
                {collapsed ? (
                  <PanelLeftOpen size={16} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <PanelLeftClose size={16} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            )}
            {onCloseMobile && (
              <button
                type="button"
                className="btn btn-ghost menu-toggle"
                onClick={onCloseMobile}
                aria-label="Fermer le sommaire"
              >
                <X size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <div className="sidebar-prog-row">
          <span>Progression</span>
          <span className="mono-num">
            {doneCount} / {course.totalLessons} ({pct} %)
          </span>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div
            className="progress-fill"
            style={{ transform: `scaleX(${course.totalLessons > 0 ? doneCount / course.totalLessons : 0})` }}
          />
        </div>
      </div>

      <nav id="course-sidebar-content" className="outline-list" aria-label="Chapitres et modules">
        {course.parts.map((part) => (
          <div key={part.title} className="outline-part">
            <div className="outline-part-title">{part.title}</div>
            {part.lessons.map((lesson) => {
              const active = lesson.id === currentLessonId;
              const done = isLessonDone(course.slug, lesson.id);
              const classes = [
                "outline-link",
                active ? "active" : "",
                done ? "done" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <Link
                  key={lesson.id}
                  href={`/cours/${course.slug}/${lesson.id}`}
                  className={classes}
                  onClick={onCloseMobile}
                >
                  <span className="outline-text">{lesson.title}</span>
                  {done && (
                    <Check
                      size={14}
                      strokeWidth={2.25}
                      className="outline-done-icon"
                      aria-label="Terminée"
                    />
                  )}
                  {lesson.quizCount > 0 && (
                    <span className="outline-quiz-tag">{lesson.quizCount}Q</span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
