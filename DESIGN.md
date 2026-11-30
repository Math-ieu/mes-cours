---
name: Manuel Unifié — Plateforme de Cours Techniques & Musicaux
description: Plateforme éditoriale de manuels de terrain inspirée des ouvrages de référence Almanac (clair par défaut avec parité sombre complète).
colors:
  paper: "oklch(95.5% 0.008 245)"
  paper-2: "oklch(91.5% 0.010 245)"
  paper-3: "oklch(87.5% 0.012 245)"
  sheet: "oklch(99.2% 0.003 245)"
  ink: "oklch(16% 0.022 245)"
  ink-2: "oklch(28% 0.018 245)"
  muted: "oklch(43% 0.016 245)"
  rule: "oklch(81% 0.012 240)"
  rule-2: "oklch(34% 0.020 240)"
  accent: "oklch(45% 0.175 350)"
  accent-2: "oklch(37% 0.160 350)"
  accent-ink: "oklch(98% 0.004 245)"
  ok: "oklch(43% 0.135 155)"
  warn: "oklch(50% 0.155 65)"
  danger: "oklch(48% 0.185 25)"
typography:
  display:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Newsreader, ui-serif, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.65
  mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  none: "0px"
  control: "2px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2.5rem"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.control}"
    padding: "0.625rem 1.125rem"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0.625rem 1.125rem"
---

# Design System: Manuel Unifié (Almanac Field Guide)

## Overview

**Creative North Star: "L'Almanach Technique — Manuel de Terrain Éditorial"**

The interface follows the *Almanac* editorial tradition: cool slate-tinted paper (`--color-paper`), a clean printed reading sheet (`--color-sheet`), deep blue-black ink (`--color-ink`), two-weight architectural rules (`1px` hairlines and `2px` section bars), square geometry (`0px` on surfaces, `2px` on controls), and a single sea-chart crimson accent (`--color-accent`) used purposefully for active navigation, actions, and tabular emphasis.

**Key Characteristics:**
- Light paper default (`:root`) with mathematically re-derived dark mode parity (`[data-mode="dark"]`).
- Strict three-font hierarchy: **Hanken Grotesk** for structural UI and headings, **Newsreader** for long-form reading prose, and **IBM Plex Mono** strictly for code, tabular metrics, and technical identifiers.
- Zero decorative clutter: no eyebrow kickers over headings, no middle-dot-joined meta strings, no traffic-light bars on code snippets, no emoji UI icons (uniform `lucide-react` strokes throughout), and no nested card-inside-card stacks.

## Colors

Every color passes through OKLCH custom properties in `src/styles/tokens.css`, keeping hue constant across light and dark modes while adjusting lightness and chroma for >= 6:1 contrast.

### Primary & Surfaces
- **Crimson Chart Accent** (`oklch(45% 0.175 350)` light / `oklch(68% 0.150 350)` dark): Active lesson state, primary actions, interactive links, and tabular highlights.
- **Printed Sheet** (`oklch(99.2% 0.003 245)` light / `oklch(16.5% 0.014 245)` dark): The calm reading column surface (`68ch`–`74ch`).
- **Cool Slate Ground** (`oklch(95.5% 0.008 245)` light / `oklch(14% 0.014 245)` dark): Outer canvas and sidebar rail framing the sheet.

## Typography

- **Display (`Hanken Grotesk`)**: Sentence-case headings (`600` weight, `-0.02em` tracking), navigation controls, and button labels.
- **Reading Body (`Newsreader`)**: `17px` (`1.0625rem`) prose at `1.65` line-height (`400` in light mode, `350` optical adjustment in dark mode).
- **Monospace (`IBM Plex Mono`)**: Code blocks, CLI flags, inline `<code>`, and right-aligned `tabular-nums` figures in catalogue and progress tables.

## Layout

- **Catalogue & Dashboard (`/`, `/progression`)**: Capped container (`max-width: 1200px`), centered gutters, index-first tabular overview with clean horizontal rules.
- **Course Reader (`/cours/[slug]/[lesson]`)**: Sticky masthead (`56px`), `300px` structured outline rail on desktop (drawer on mobile), and a centered `72ch` reading sheet.

## Elevation & Depth

Flat tonal stepping and rule-based hierarchy (`1px` `--color-rule`, `2px` `--color-rule-2`, `--color-paper-2` surface wells) instead of blurred drop shadows or glassmorphism.

## Shapes

Square structural surfaces (`0px` radius) and crisp `2px` radius on interactive buttons, inputs, and quiz pills.

## Do's and Don'ts

- **Do** keep all color and font definitions inside `src/styles/tokens.css`.
- **Do** use `lucide-react` icons at consistent `1.75` stroke weight paired with clear verb labels.
- **Don't** place eyebrows above headings, arrows (`→`) inside button labels, middle dots (`·`) between metadata chips, or fake OS window chrome above code blocks.
