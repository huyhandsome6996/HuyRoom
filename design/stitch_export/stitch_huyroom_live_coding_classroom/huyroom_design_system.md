---
name: "HuyRoom"
description: "A bright, welcoming, Golden-Ratio EdTech design system for HuyRoom, a real-time live coding classroom platform with an integrated compiler and AI Socratic hint assistant."
---

## Overview

HuyRoom is a modern, student-friendly live coding classroom platform where a teacher monitors and co-edits code with students in real time, supported by an integrated Pyodide compiler and a Socratic AI Hint Buddy. The visual personality is **playful, bright, and reassuring**—combining crisp white cards on an airy cloud-blue canvas with soft pastel accents (mint, warm peach, soft lilac), Fibonacci corner radii, and charming robot-cat mascot illustrations so coding feels approachable and collaborative rather than intimidating.

## Colors

The palette pairs a vibrant friendly indigo primary with fresh emerald-mint execution actions, warm amber-orange Socratic hint triggers, and gentle coral-pink error states that keep syntax feedback encouraging.

- **Canvas & Surfaces:** Airy cloud-blue canvas (`#F8FAFF`) with crisp white cards (`#FFFFFF`) framed by subtle 1px `#E3E8F7` borders.
- **Pastel Accents:** Mint (`#E8F8F2`) for synced/passing states, Warm Peach (`#FFF1E6`) for AI Hint Buddy bubbles, and Soft Lilac (`#F1EDFF`) for active student selection.
- **Interactive Accents:** Primary Indigo (`#5B6CFF`, hover `#4657EE`), Emerald Run Code (`#1FB88A`), Amber AI Hint (`#FF9F43`), and Soft Coral Error (`#FF6B7A`).

```yaml
colors:
  surface: "#F8FAFF"
  on-surface: "#232946"
  on-surface-variant: "#64708A"
  surface-container: "#FFFFFF"
  surface-container-low: "#F4F6FC"
  outline: "#64708A"
  outline-variant: "#E3E8F7"
  primary: "#5B6CFF"
  on-primary: "#111111"
  primary-hover: "#4657EE"
  run-cta: "#1FB88A"
  on-run-cta: "#232946"
  hint-cta: "#FF9F43"
  on-hint-cta: "#232946"
  error: "#FF6B7A"
  on-error: "#232946"
  error-container: "#FFF0F2"
  on-error-container: "#8C1D2B"
  mint-pastel: "#E8F8F2"
  on-mint-pastel: "#14533E"
  peach-pastel: "#FFF1E6"
  on-peach-pastel: "#232946"
  lilac-pastel: "#F1EDFF"
  on-lilac-pastel: "#232946"
  terminal-surface: "#1E243D"
  on-terminal-surface: "#F8FAFF"
```

## Typography

HuyRoom uses **Plus Jakarta Sans** for crisp, rounded geometric headings and UI controls, **Nunito** at a `1.618` golden line-height for friendly, readable problem descriptions, and **JetBrains Mono** at `14px` for code editing and terminal output. Sizes follow the **Golden Modular Scale** (`12.6px`, `14px`, `16px`, `20.4px`, `25.9px`, `41.9px`).

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 41.9px
    fontWeight: 800
    lineHeight: 50px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 30px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 25.9px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20.4px
    fontWeight: 700
    lineHeight: 28px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body-md:
    fontFamily: "Nunito"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 26px
  code:
    fontFamily: "JetBrains Mono"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12.6px
    fontWeight: 700
    lineHeight: 18px
```

## Layout & Spacing

Desktop layouts follow a strict **Golden Ratio (`1 : 1.618`, i.e., `38.2% / 61.8%`)** grid split, collapsing cleanly to single-column stacked panels on tablet and mobile viewports. All padding, gaps, and bar heights use the **Fibonacci Spacing System** (`5px`, `8px`, `13px`, `21px`, `34px`, and `55px` top navigation height).

```yaml
spacing:
  fib-5: 5px
  fib-8: 8px
  fib-13: 13px
  fib-21: 21px
  fib-34: 34px
  nav-height: 55px
```

## Elevation & Depth

Cards sit on `#FFFFFF` surfaces with a crisp `1px solid #E3E8F7` border and subtle, diffused indigo-tinted ambient shadows (`0 8px 24px -6px rgba(35, 41, 70, 0.06)`). Active selections (such as the selected student card in the Teacher Dashboard) use a `#F1EDFF` soft lilac surface with a `2px` `#5B6CFF` border.

## Shapes

Corner radii follow the **Fibonacci radii scale** (`8px`, `13px`, `21px`, and `999px` pill) so nested elements step down cleanly inside their parent containers.

```yaml
rounded:
  sm: 8px
  DEFAULT: 13px
  md: 13px
  lg: 21px
  full: 999px
```

## Motion & Micro-interaction

Interactions feel snappy and encouraging. Hover states, tab switches, and button presses animate `transform`, `opacity`, and `color` within `150ms` using `ease-out`. Live sync indicators use a gentle opacity pulse on the green status dot to communicate active teacher-student synchronization without distracting from code.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is warm, encouraging, and plain-spoken—written like a supportive teacher and friendly robot-cat study buddy. Use sentence case for labels and headings, verb-first CTAs ("Join Classroom", "Run Code", "Get a Hint (No Spoilers!)"), and gentle, actionable error messages that invite curiosity rather than frustration.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
