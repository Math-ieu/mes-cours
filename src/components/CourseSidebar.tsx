"use client";

import React from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import type { CourseMeta } from "@/lib/types";

interface CourseSidebarProps {
  course: CourseMeta;
  currentLessonId: string;
  onCloseMobile?: () => void;
}

export function CourseSidebar({ course, currentLessonId, onCloseMobile }: CourseSidebarProps) {
  const { isLessonDone } = useProgress();

  const doneCount = course.lessonOrder.filter((id) => isLessonDone(course.slug, id)).length;
  const pct = course.totalLessons > 0 ? Math.round((doneCount / course.totalLessons) * 100) : 0;

  return (
    <aside className="reader-sidebar" aria-label="Sommaire du cours">
      <div className="sidebar-head">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
          <h2 className="sidebar-course-title">
            <Link href={`/cours/${course.slug}`} onClick={onCloseMobile}>
              {course.shortTitle}
            </Link>
          </h2>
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

      <nav className="outline-list" aria-label="Chapitres et modules">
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
