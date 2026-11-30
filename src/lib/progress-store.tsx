"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { AuthUser, QuizAnswerRecord, UserProgressState } from "./types";

const STORAGE_KEY_PREFIX = "mes_cours:v1";
const THEME_KEY = "mes_cours:mode";

const DEFAULT_PROGRESS: UserProgressState = {
  version: 1,
  completedLessons: {},
  lastVisited: null,
  quizAnswers: {},
  checklistItems: {},
};

export type ThemeMode = "light" | "dark";

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface ProgressContextValue {
  hydrated: boolean;
  authChecked: boolean;
  user: AuthUser | null;
  login: (username: string, password: string) => Promise<AuthResult>;
  register: (username: string, displayName: string, password: string) => Promise<AuthResult>;
  logout: (redirectTo?: string) => Promise<void>;
  theme: ThemeMode;
  toggleTheme: () => void;
  progress: UserProgressState;
  isLessonDone: (courseSlug: string, lessonId: string) => boolean;
  toggleLessonDone: (courseSlug: string, lessonId: string, force?: boolean) => void;
  recordVisit: (courseSlug: string, lessonId: string) => void;
  setQuizAnswer: (hubId: string, qid: string, record: QuizAnswerRecord) => void;
  resetQuizHub: (hubId: string) => void;
  toggleChecklistItem: (itemId: string) => void;
  exportProgress: () => string;
  importProgress: (rawJson: string) => boolean;
  resetAllProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

function normalizeProgressState(raw?: Partial<UserProgressState> | null): UserProgressState {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PROGRESS };
  }
  return {
    version: 1,
    completedLessons: raw.completedLessons ?? {},
    lastVisited: raw.lastVisited ?? null,
    quizAnswers: raw.quizAnswers ?? {},
    checklistItems: raw.checklistItems ?? {},
  };
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [progress, setProgress] = useState<UserProgressState>(DEFAULT_PROGRESS);

  const progressRef = useRef<UserProgressState>(DEFAULT_PROGRESS);
  const userRef = useRef<AuthUser | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const storageKeyForUser = useCallback((u: AuthUser | null) => {
    return u ? `${STORAGE_KEY_PREFIX}:${u.id}` : STORAGE_KEY_PREFIX;
  }, []);

  const syncToServer = useCallback((next: UserProgressState) => {
    if (!userRef.current) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      fetch("/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
        keepalive: true,
      }).catch(() => {
        // Silent fallback: local cache keeps state until next sync
      });
    }, 180);
  }, []);

  const applyProgress = useCallback(
    (next: UserProgressState, shouldSync = true) => {
      progressRef.current = next;
      setProgress(next);
      try {
        localStorage.setItem(storageKeyForUser(userRef.current), JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      if (shouldSync) {
        syncToServer(next);
      }
    },
    [storageKeyForUser, syncToServer]
  );

  useEffect(() => {
    try {
      const savedMode = localStorage.getItem(THEME_KEY);
      const resolved: ThemeMode = savedMode === "dark" ? "dark" : "light";
      setTheme(resolved);
      document.documentElement.dataset.mode = resolved;
    } catch {
      // Ignore storage failures
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!cancelled && res.ok) {
          const data = (await res.json()) as {
            user: AuthUser | null;
            progress: Partial<UserProgressState> | null;
          };
          if (data.user) {
            userRef.current = data.user;
            setUser(data.user);
            const serverProg = normalizeProgressState(data.progress);
            progressRef.current = serverProg;
            setProgress(serverProg);
            try {
              localStorage.setItem(
                `${STORAGE_KEY_PREFIX}:${data.user.id}`,
                JSON.stringify(serverProg)
              );
            } catch {
              // Ignore
            }
          }
        }
      } catch {
        // Fallback offline cache if available
      } finally {
        if (!cancelled) {
          setAuthChecked(true);
          setHydrated(true);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<AuthResult> => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as {
        user?: AuthUser;
        progress?: Partial<UserProgressState>;
        error?: string;
      };
      if (!res.ok || !data.user) {
        return { ok: false, error: data.error ?? "Échec de la connexion." };
      }
      userRef.current = data.user;
      setUser(data.user);
      const nextProg = normalizeProgressState(data.progress);
      applyProgress(nextProg, false);
      return { ok: true };
    } catch {
      return { ok: false, error: "Impossible de joindre le serveur d'authentification." };
    }
  }, [applyProgress]);

  const register = useCallback(
    async (username: string, displayName: string, password: string): Promise<AuthResult> => {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, displayName, password }),
        });
        const data = (await res.json()) as {
          user?: AuthUser;
          progress?: Partial<UserProgressState>;
          error?: string;
        };
        if (!res.ok || !data.user) {
          return { ok: false, error: data.error ?? "Impossible de créer le compte." };
        }
        userRef.current = data.user;
        setUser(data.user);
        const nextProg = normalizeProgressState(data.progress);
        applyProgress(nextProg, false);
        return { ok: true };
      } catch {
        return { ok: false, error: "Impossible de joindre le serveur d'inscription." };
      }
    },
    [applyProgress]
  );

  const logout = useCallback(async (redirectTo?: string) => {
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors
    }
    if (redirectTo) {
      window.location.assign(redirectTo);
      return;
    }
    userRef.current = null;
    setUser(null);
    progressRef.current = DEFAULT_PROGRESS;
    setProgress(DEFAULT_PROGRESS);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "light" ? "dark" : "light";
      document.documentElement.dataset.mode = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const isLessonDone = useCallback(
    (courseSlug: string, lessonId: string) => {
      const list = progress.completedLessons[courseSlug];
      return Array.isArray(list) && list.includes(lessonId);
    },
    [progress.completedLessons]
  );

  const toggleLessonDone = useCallback(
    (courseSlug: string, lessonId: string, force?: boolean) => {
      const prev = progressRef.current;
      const cur = prev.completedLessons[courseSlug] ?? [];
      const exists = cur.includes(lessonId);
      const shouldBeDone = force !== undefined ? force : !exists;
      if (shouldBeDone === exists) return;
      const nextList = shouldBeDone
        ? [...cur, lessonId]
        : cur.filter((id) => id !== lessonId);
      applyProgress({
        ...prev,
        completedLessons: {
          ...prev.completedLessons,
          [courseSlug]: nextList,
        },
      });
    },
    [applyProgress]
  );

  const recordVisit = useCallback(
    (courseSlug: string, lessonId: string) => {
      const prev = progressRef.current;
      if (
        prev.lastVisited &&
        prev.lastVisited.courseSlug === courseSlug &&
        prev.lastVisited.lessonId === lessonId
      ) {
        return;
      }
      applyProgress({
        ...prev,
        lastVisited: { courseSlug, lessonId },
      });
    },
    [applyProgress]
  );

  const setQuizAnswer = useCallback(
    (hubId: string, qid: string, record: QuizAnswerRecord) => {
      const prev = progressRef.current;
      const hubState = prev.quizAnswers[hubId] ?? {};
      applyProgress({
        ...prev,
        quizAnswers: {
          ...prev.quizAnswers,
          [hubId]: {
            ...hubState,
            [qid]: record,
          },
        },
      });
    },
    [applyProgress]
  );

  const resetQuizHub = useCallback(
    (hubId: string) => {
      const prev = progressRef.current;
      const nextQuizzes = { ...prev.quizAnswers };
      delete nextQuizzes[hubId];
      applyProgress({
        ...prev,
        quizAnswers: nextQuizzes,
      });
    },
    [applyProgress]
  );

  const toggleChecklistItem = useCallback(
    (itemId: string) => {
      const prev = progressRef.current;
      applyProgress({
        ...prev,
        checklistItems: {
          ...prev.checklistItems,
          [itemId]: !prev.checklistItems[itemId],
        },
      });
    },
    [applyProgress]
  );

  const exportProgress = useCallback(() => {
    return JSON.stringify(progressRef.current, null, 2);
  }, []);

  const importProgress = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<UserProgressState>;
        if (!parsed || typeof parsed !== "object") return false;
        applyProgress(normalizeProgressState(parsed));
        return true;
      } catch {
        return false;
      }
    },
    [applyProgress]
  );

  const resetAllProgress = useCallback(() => {
    applyProgress({ ...DEFAULT_PROGRESS });
  }, [applyProgress]);

  return (
    <ProgressContext.Provider
      value={{
        hydrated,
        authChecked,
        user,
        login,
        register,
        logout,
        theme,
        toggleTheme,
        progress,
        isLessonDone,
        toggleLessonDone,
        recordVisit,
        setQuizAnswer,
        resetQuizHub,
        toggleChecklistItem,
        exportProgress,
        importProgress,
        resetAllProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error("useProgress must be used inside ProgressProvider");
  }
  return ctx;
}
