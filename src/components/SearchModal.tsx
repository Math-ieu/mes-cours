"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import type { SearchEntry } from "@/lib/types";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchMatch {
  entry: SearchEntry;
  matchedHeading: string;
  snippet: string;
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [indexData, setIndexData] = useState<SearchEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    setSelectedIdx(0);
    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 10);

    if (indexData === null && !loading) {
      setLoading(true);
      fetch("/data/search-index.json")
        .then((res) => res.json())
        .then((data: SearchEntry[]) => {
          setIndexData(data);
        })
        .catch(() => {
          setIndexData([]);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [open, indexData, loading]);

  const matches = useMemo<SearchMatch[]>(() => {
    if (!indexData) return [];
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length < 2) return [];
    const terms = trimmed.split(/\s+/).filter(Boolean);
    const out: SearchMatch[] = [];

    for (const entry of indexData) {
      const hay = `${entry.courseTitle} ${entry.lessonTitle} ${entry.partTitle} ${entry.headings.join(" ")} ${entry.body}`.toLowerCase();
      const allPresent = terms.every((t) => hay.includes(t));
      if (!allPresent) continue;

      const matchedHeading =
        entry.headings.find((h) => h.toLowerCase().includes(terms[0])) ?? "";

      const bodyLower = entry.body.toLowerCase();
      const pos = bodyLower.indexOf(terms[0]);
      const start = pos > 40 ? pos - 40 : 0;
      const rawSnippet = pos >= 0 ? entry.body.slice(start, start + 145) : entry.body.slice(0, 145);
      const snippet = (start > 0 ? "... " : "") + rawSnippet.trim() + (rawSnippet.length >= 140 ? " ..." : "");

      out.push({ entry, matchedHeading, snippet });
      if (out.length >= 24) break;
    }
    return out;
  }, [indexData, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const navigateTo = (match: SearchMatch) => {
    onClose();
    router.push(`/cours/${match.entry.courseSlug}/${match.entry.lessonId}`);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown" && matches.length > 0) {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, matches.length - 1));
      } else if (e.key === "ArrowUp" && matches.length > 0) {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && matches[selectedIdx]) {
        e.preventDefault();
        navigateTo(matches[selectedIdx]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!open) return null;

  return (
    <div
      className="search-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="search-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Recherche globale dans le catalogue des cours"
      >
        <div className="search-input-row">
          <Search size={18} strokeWidth={1.75} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="search-input-field"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un concept, CVE, CWE, CVSS, EPSS, clause ISO, commande kubectl, algorithme..."
          />
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Fermer la recherche"
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="search-results-list">
          {loading && (
            <div className="search-empty-state">Chargement de l&apos;index du catalogue...</div>
          )}
          {!loading && query.trim().length < 2 && (
            <div className="search-empty-state">
              Saisissez au moins 2 caractères pour rechercher parmi l&apos;ensemble des leçons du catalogue.
            </div>
          )}
          {!loading && query.trim().length >= 2 && matches.length === 0 && (
            <div className="search-empty-state">
              Aucun résultat pour « {query.trim()} ».
            </div>
          )}
          {matches.map((m, idx) => (
            <button
              key={`${m.entry.courseSlug}-${m.entry.lessonId}`}
              type="button"
              className={`search-result-btn${idx === selectedIdx ? " selected" : ""}`}
              onClick={() => navigateTo(m)}
            >
              <div className="search-result-course">
                {m.entry.courseTitle} / {m.entry.partTitle}
              </div>
              <div className="search-result-title">
                {m.entry.lessonTitle}
                {m.matchedHeading ? `: ${m.matchedHeading}` : ""}
              </div>
              {m.snippet && <div className="search-result-snippet">{m.snippet}</div>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
