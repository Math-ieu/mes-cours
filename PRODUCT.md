# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router, TypeScript) in `/home/mathieu/Projets/MES-COURS/platform/`, preserving the 9 standalone `Cours_*.html` files in the parent folder as canonical content sources.

## Users

Technical learners, engineers, security architects, and musicians studying across nine deep-dive French-language field manuals (`AI Engineer`, `AppSec & DevSecOps`, `C# & .NET`, `Ethical Hacking`, `GRC · ISO 2700x · EBIOS`, `Kubernetes`, `Solfège & Harmonie`, `Structures de Données`, `Terraform & OpenTofu`).

## Product Purpose

Unify nine independent interactive HTML courses (217 lessons, 2,890 quiz questions, 212 checklist items, and 11 interactive simulators/calculators) into a single calm, fast, keyboard-accessible Next.js learning platform with unified progress tracking, cross-course instant search, and persistent quiz/checklist state.

## Positioning

An editorial technical manual and reference workbench—built from the real extracted course corpus rather than generic LMS cards—where long-form reading, syntax-highlighted code, KaTeX math, technical SVG diagrams, interactive engineering calculators, and 20-question module exams live inside one coherent, distraction-free surface.

## Operating Context

- Used in focused desktop reading sessions and mobile review sessions (`light` paper default with full `dark` mode parity).
- Offline-friendly local persistence (`localStorage` under `mes_cours:v1`) with JSON export/import backup for lesson completion, quiz answers, and operational checklists.
- Global search (`Ctrl/Cmd + K`) across all 9 courses and 217 lessons via a pre-built lightweight index (`public/data/search-index.json`).

## Capabilities and Constraints

- Nine courses (`Cours_*.html`) extracted cleanly via `scripts/extract_courses.py`; Ostorlab interview prep files explicitly excluded.
- Zero loss of pedagogical fidelity: all prose, tables, KaTeX equations, SVG figures, code blocks, checklists, 20-question quiz hubs (plus Solfège final evaluation), and all 11 interactive tools preserved as native React components.
- No invented metrics, testimonials, or unverified claims; every statistic on the home catalogue and progress dashboard is derived deterministically from the extracted corpus and the user's saved state.

## Product Principles

1. **The reading column stays calm**: generous line length (65–74ch), high-contrast typography, and clear structural rules so multi-hour technical reading stays effortless.
2. **Every control works**: quizzes, checklists, code copy, search, theme parity, keyboard shortcuts (`←`/`→`, `Ctrl+K`), and all 11 calculators behave deterministically with real state.
3. **One unified store**: progress, quiz scores, and checklist states across all 9 courses share one inspectable schema with JSON export/import.

## Accessibility & Inclusion

- Semantic landmarks (`<header>`, `<nav>`, `<aside>`, `<main>`), keyboard navigation across course outline, quiz palette, search results, and lessons.
- Instant `:focus-visible` outlines, WCAG AA+ contrast (>= 6:1) in both Light and Dark modes, and full `prefers-reduced-motion: reduce` support.
