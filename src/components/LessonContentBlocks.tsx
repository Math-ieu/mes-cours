"use client";

import React, { useEffect, useMemo, useRef } from "react";
import hljs from "highlight.js";
import { renderLatexInHtml } from "@/lib/latex";
import type { LessonBlock } from "@/lib/types";
import { CodeBlock } from "./CodeBlock";
import { QuizHub } from "./QuizHub";
import { ChecklistWidget } from "./ChecklistWidget";
import { CourseToolRenderer } from "./tools/CourseToolRenderer";

interface LessonContentBlocksProps {
  lessonKey: string;
  blocks: LessonBlock[];
}

export function LessonContentBlocks({ lessonKey, blocks }: LessonContentBlocksProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const renderedBlocks = useMemo(() => {
    return blocks.map((b) =>
      b.type === "html" ? { ...b, html: renderLatexInHtml(b.html) } : b
    );
  }, [blocks]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    root.querySelectorAll(".lesson-prose pre code").forEach((el) => {
      const codeEl = el as HTMLElement;
      if (codeEl.classList.contains("hljs")) return;
      try {
        const plain = codeEl.textContent ?? "";
        codeEl.textContent = plain;
        hljs.highlightElement(codeEl);
      } catch {
        // Ignore highlight failures
      }
    });
  }, [lessonKey, renderedBlocks]);

  return (
    <div ref={containerRef} className="lesson-prose">
      {renderedBlocks.map((block, idx) => {
        if (block.type === "html") {
          return (
            <div
              key={`${lessonKey}-html-${idx}`}
              dangerouslySetInnerHTML={{ __html: block.html }}
            />
          );
        }
        if (block.type === "code") {
          return (
            <CodeBlock
              key={`${lessonKey}-code-${idx}`}
              language={block.language}
              filename={block.filename}
              code={block.code}
            />
          );
        }
        if (block.type === "tool") {
          return (
            <CourseToolRenderer
              key={`${lessonKey}-tool-${block.toolId}-${idx}`}
              toolId={block.toolId}
            />
          );
        }
        if (block.type === "checklist") {
          return (
            <ChecklistWidget
              key={`${lessonKey}-chk-${block.checklistId}`}
              title={block.title}
              items={block.items}
            />
          );
        }
        if (block.type === "quiz") {
          return (
            <QuizHub
              key={`${lessonKey}-quiz-${block.hubId}`}
              hubId={block.hubId}
              title={block.title}
              questions={block.questions}
            />
          );
        }
        return null;
      })}
    </div>
  );
}
