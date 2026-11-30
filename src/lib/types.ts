export interface LessonNavMeta {
  id: string;
  title: string;
  meta: string;
  quizCount: number;
}

export interface CoursePart {
  title: string;
  lessons: LessonNavMeta[];
}

export interface CourseMeta {
  slug: string;
  sourceFile: string;
  title: string;
  shortTitle: string;
  category: string;
  summary: string;
  accentHue: number;
  totalLessons: number;
  totalQuizQuestions: number;
  totalChecklistItems: number;
  tools: string[];
  lessonOrder: string[];
  parts: CoursePart[];
}

export interface QuizOption {
  letter: string;
  html: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  qNum: number;
  topic: string;
  questionHtml: string;
  options: QuizOption[];
  explanationHtml: string;
}

export interface ChecklistItem {
  id: string;
  html: string;
}

export type LessonBlock =
  | { type: "html"; html: string }
  | { type: "code"; language: string; filename: string; code: string }
  | { type: "tool"; toolId: string }
  | { type: "checklist"; checklistId: string; title: string; items: ChecklistItem[] }
  | { type: "quiz"; hubId: string; title: string; questions: QuizQuestion[] };

export interface LessonData {
  id: string;
  courseSlug: string;
  orderIndex: number;
  num: string;
  title: string;
  subtitle: string;
  partTitle: string;
  leadHtml: string;
  quizCount: number;
  tools: string[];
  blocks: LessonBlock[];
}

export interface SearchEntry {
  courseSlug: string;
  courseTitle: string;
  lessonId: string;
  lessonTitle: string;
  partTitle: string;
  headings: string[];
  body: string;
}

export interface QuizAnswerRecord {
  selectedOpt: string;
  isCorrect: boolean;
}

export interface UserProgressState {
  version: 1;
  completedLessons: Record<string, string[]>;
  lastVisited: { courseSlug: string; lessonId: string } | null;
  quizAnswers: Record<string, Record<string, QuizAnswerRecord>>;
  checklistItems: Record<string, boolean>;
}

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  createdAt: string;
}
