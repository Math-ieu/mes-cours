"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Layers, RotateCcw } from "lucide-react";
import { renderLatexInHtml } from "@/lib/latex";
import { useProgress } from "@/lib/progress-store";
import type { QuizQuestion } from "@/lib/types";

interface QuizHubProps {
  hubId: string;
  title: string;
  questions: QuizQuestion[];
}

export function QuizHub({ hubId, title, questions }: QuizHubProps) {
  const { progress, setQuizAnswer, resetQuizHub } = useProgress();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const hubAnswers = progress.quizAnswers[hubId] ?? {};

  const score = useMemo(() => {
    let correct = 0;
    for (const q of questions) {
      if (hubAnswers[q.id]?.isCorrect) correct++;
    }
    return correct;
  }, [hubAnswers, questions]);

  const answeredCount = useMemo(() => {
    let cnt = 0;
    for (const q of questions) {
      if (hubAnswers[q.id]) cnt++;
    }
    return cnt;
  }, [hubAnswers, questions]);

  if (questions.length === 0) return null;

  const visibleQuestions = showAll ? questions : [questions[currentIndex]];

  const handleReset = () => {
    resetQuizHub(hubId);
    setCurrentIndex(0);
  };

  return (
    <section className="quiz-hub" aria-label={title}>
      <div className="quiz-hub-top">
        <div>
          <h3 className="quiz-hub-heading">{title}</h3>
        </div>
        <div className="quiz-score-pill" role="status">
          Score {score} / {questions.length} ({answeredCount} répondues)
        </div>
      </div>

      {questions.length > 1 && (
        <div className="quiz-palette" role="navigation" aria-label="Palette des questions">
          {questions.map((q, idx) => {
            const ans = hubAnswers[q.id];
            const classes = [
              "quiz-num-btn",
              !showAll && idx === currentIndex ? "current" : "",
              ans ? (ans.isCorrect ? "is-correct" : "is-wrong") : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <button
                key={q.id}
                type="button"
                className={classes}
                onClick={() => {
                  setShowAll(false);
                  setCurrentIndex(idx);
                }}
                aria-label={`Aller à la question ${idx + 1}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      )}

      <div>
        {visibleQuestions.map((q) => {
          const ans = hubAnswers[q.id];
          const isAnswered = Boolean(ans);

          return (
            <div key={q.id} className="quiz-card">
              <div className="quiz-meta-line">
                <span>
                  Question {q.qNum} sur {questions.length}
                </span>
                {q.topic && <span>{q.topic}</span>}
              </div>

              <div
                className="quiz-question-text"
                dangerouslySetInnerHTML={{ __html: renderLatexInHtml(q.questionHtml) }}
              />

              <div className="quiz-opts-list">
                {q.options.map((opt) => {
                  const chosen = ans?.selectedOpt === opt.letter;
                  let stateClass = "";
                  if (isAnswered) {
                    if (opt.isCorrect) stateClass = " correct";
                    else if (chosen) stateClass = " wrong";
                  }

                  return (
                    <button
                      key={opt.letter}
                      type="button"
                      disabled={isAnswered}
                      className={`quiz-option-btn${stateClass}`}
                      onClick={() =>
                        setQuizAnswer(hubId, q.id, {
                          selectedOpt: opt.letter,
                          isCorrect: opt.isCorrect,
                        })
                      }
                    >
                      <span className="quiz-option-key">{opt.letter}</span>
                      <span dangerouslySetInnerHTML={{ __html: renderLatexInHtml(opt.html) }} />
                    </button>
                  );
                })}
              </div>

              {isAnswered && q.explanationHtml && (
                <div
                  className={`quiz-feedback ${ans.isCorrect ? "success" : "failure"}`}
                  dangerouslySetInnerHTML={{ __html: renderLatexInHtml(q.explanationHtml) }}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="quiz-controls-bar">
        {!showAll && questions.length > 1 && (
          <>
            <button
              type="button"
              className="btn"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Question précédente</span>
            </button>
            <button
              type="button"
              className="btn"
              disabled={currentIndex === questions.length - 1}
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
            >
              <span>Question suivante</span>
              <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </>
        )}

        {questions.length > 1 && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setShowAll((prev) => !prev)}
          >
            <Layers size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>
              {showAll ? "Une question à la fois" : `Afficher les ${questions.length} questions`}
            </span>
          </button>
        )}

        {answeredCount > 0 && (
          <button type="button" className="btn btn-ghost" onClick={handleReset}>
            <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>Réinitialiser</span>
          </button>
        )}
      </div>
    </section>
  );
}
