# Sasya Innovations — Public Website Design System (`PUBLIC_DESIGN_SYSTEM.md`)

**Scope:** `apps/public-site/`  
**Design Tokens Source:** `apps/public-site/src/styles/tokens.css` & `packages/shared-ui/tokens.js`  
**Shared Component Integration:** Reuses `createHeader`, `createFooter`, `createMobileMenu`, `initMobileMenu`, `createStatusBadge`, and `ICONS` from `@sasya/shared-ui`.

---

## 1. Brand Direction & Visual Principles

The Sasya Innovations public website communicates **advanced engineering**, **solar energy innovation**, **industrial robotics**, **trust and reliability**, and **research-led product development**.

- **Surface Polarity**: Deep Navy (`#101F30`) anchors cinematic hero sections, technical proof bands, and the footer. Pure White (`#FFFFFF`) and Warm Cream (`#F5F0E8`) alternate for high-readability editorial and specification sections.
- **Restraint**: Avoids decorative gradients, neon highlights, and unnecessary glassmorphism. Elevation relies on crisp 1px borders (`--border-light`, `--border-dark`) and subtle shadows.
- **Honest Engineering Language**: Technical labels use monospace tabular figures (`JetBrains Mono`), and pre-production hardware states are surfaced explicitly via status labels.

---

## 2. Colour Palette

### 2.1 Core Brand & Surface Tokens
| Token (`tokens.css`) | Hex | Role & Usage |
|---|---|---|
| `--color-navy` | `#101F30` | Deep Navy — primary dark background, hero sections, footer, primary light-mode headings |
| `--color-steel` | `#243D58` | Steel Blue — elevated dark cards, dark-mode secondary CTAs, table/spec headers on dark |
| `--color-green` | `#4CA83D` | Sasya Green — brand accent bar, focus outlines, dark-surface highlights |
| `--color-green-accessible` | `#357D29` | Accessible Green — primary button fill with `#FFFFFF` text (`>= 4.7:1` contrast) and light-bg text links |
| `--color-green-dark` | `#2C6922` | Primary button and link hover state |
| `--color-soft-green` | `#A7D88E` | Soft Green — eyebrows, technical labels, and metrics on `#101F30` (`>= 9.9:1` contrast) |
| `--color-soft-green-tint` | `#EEF6EA` | Subtle background tint for feature icons, active mobile links, and planning callouts |
| `--color-cream` | `#F5F0E8` | Warm Cream — editorial content sections |
| `--color-cream-subtle` | `#FAF7F2` | Secondary light surface for spec headers and estimate summary panels |
| `--color-white` | `#FFFFFF` | Sticky header, primary cards, alternating light sections |

### 2.2 Ink, Borders & Semantic Status Tokens
| Token | Value | Usage |
|---|---|---|
| `--ink-primary` | `#101F30` | Primary body & heading ink on light surfaces |
| `--ink-secondary` | `#36495E` | Body copy & lead paragraphs on light surfaces |
| `--ink-muted` | `#5A6D82` | Captions, spec keys, helper text (WCAG AA on white & cream) |
| `--ink-on-dark` | `#F4F7FA` | Primary ink on Deep Navy / Steel Blue |
| `--ink-on-dark-muted` | `#B6C6D6` | Secondary ink on dark surfaces (`>= 7:1` on `#101F30`) |
| `--border-light` / `--border-dark` | `#E2DCD2` / `#2D4966` | Controlled 1px structural borders |
| `--status-active-bg` / `-fg` | `#E7F4E4` / `#26681C` | Active / Operational status pills |
| `--status-rnd-bg` / `-fg` | `#EAF0F6` / `#243D58` | R&D / Validation status pills |
| `--status-warning-bg` / `-fg` | `#FDF3DF` / `#825600` | Caution / Pre-production alerts |
| `--status-error-bg` / `-fg` | `#FCE8E8` / `#A6211A` | Validation errors |

---

## 3. Typography

### 3.1 Font Loading Optimization
`apps/public-site/index.html` uses `<link rel="preconnect">` and loads only the exact required weights:
- **Sans (`--font-sans`)**: `Inter` (`400`, `500`, `600`, `700`) with `system-ui, -apple-system, sans-serif` fallback.
- **Mono (`--font-mono`)**: `JetBrains Mono` (`500`) with `Consolas, monospace` fallback for eyebrows, technical indices, and tabular numerals.

### 3.2 Type Scale
| Role | Class / Selector | Size | Weight | Line Height | Tracking |
|---|---|---|---|---|---|
| Editorial Hero Heading | `.display-hero`, `.hero h1` | `clamp(2.35rem, 5vw, 4.15rem)` | `700` | `1.06` | `-0.035em` |
| Section Heading | `.heading-section`, `.section h2` | `clamp(1.7rem, 3.1vw, 2.55rem)` | `700` | `1.15` | `-0.025em` |
| Card / Block Title | `.heading-card`, `.card h3` | `1.1875rem` | `600` | `1.32` | `-0.015em` |
| Lead Paragraph | `.text-lead` | `clamp(1.05rem, 1.35vw, 1.1875rem)` | `400` | `1.65` | `0` |
| Body Copy | `body` | `1rem` (`16px`) | `400` | `1.65` | `0` |
| Small / Form Label | `--text-sm` | `0.875rem` (`14px`) | `600` (labels) | `1.5` | `0` |
| Eyebrow / Tech Label | `.eyebrow`, `.tech-label` | `0.75rem` (`12px`) | `500` | `1.2` | `0.12em` (uppercase) |
| Button Text | `.btn` | `0.9375rem` (`15px`) | `600` | `1.2` | `0.01em` |

---

## 4. Spacing, Radii & Elevation

- **4px / 8px Spacing Scale**: `--space-1` (`4px`), `--space-2` (`8px`), `--space-3` (`12px`), `--space-4` (`16px`), `--space-5` (`24px`), `--space-6` (`32px`), `--space-7` (`40px`), `--space-8` (`48px`), `--space-9` (`64px`), `--space-10` (`88px`), `--space-11` (`112px`).
- **Section Vertical Padding**: `clamp(3rem, 7vw, 7rem)` (`48px` mobile → `112px` desktop).
- **Controlled Border Radii**:
  - `--radius-xs` (`4px`): Status labels
  - `--radius-sm` (`6px`): Buttons, form inputs, icon buttons, notices
  - `--radius-md` (`10px`): Icon badges, summary sub-panels
  - `--radius-lg` (`14px`): Cards, product cards, spec blocks, media containers
- **Elevation**: Subtle directional shadows (`--shadow-xs` to `--shadow-lg`) paired with crisp `1px` borders.

---

## 5. Component Inventory

Implemented across `packages/shared-ui/components/` (reused directly without duplicating logic) and `apps/public-site/src/components/ui.js`:

| Component | Source | Classes / API | Notes |
|---|---|---|---|
| **Header & Desktop Nav** | `@sasya/shared-ui` (`header.js`) | `.site-header`, `.header-inner`, `.header-nav-link` | Sticky `76px` solid white bar with animated green underline (`scaleX`). Supports `logoSrc`. |
| **Mobile Navigation** | `@sasya/shared-ui` (`mobile-menu.js`) | `.mobile-menu-overlay`, `.mobile-menu-panel`, `.mobile-menu-link` | Slide-in right drawer (`max 360px`), Escape key close, `AbortController` listener cleanup. |
| **Footer** | `@sasya/shared-ui` (`footer.js`) | `.site-footer`, `.footer-grid`, `.footer-link-list` | Deep Navy (`#101F30`) with `3px` Sasya Green top border, active social/email links only. |
| **Buttons** | `ui.js` (`renderButton`) | `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-outline`, `.btn-on-dark`, `.btn-sm`, `.btn-lg` | `44px` minimum touch target, subtle `-1px` hover lift, visible green focus ring. |
| **Eyebrow Labels** | `ui.js` (`renderEyebrow`) | `.eyebrow`, `.eyebrow--dark` | Monospace uppercase label preceded by an `18px × 2px` green rule. |
| **Section Headings** | `ui.js` (`renderSectionHeading`) | `.section-heading`, `.section-heading--split` | Standard stacked or two-column split with optional right-aligned CTA. |
| **Feature Cards** | `ui.js` (`renderFeatureCard`) | `.feature-card`, `.feature-icon`, `.feature-index` | Reuses `@sasya/shared-ui` `ICONS`, equal-height flex column, crisp green border highlight on hover. |
| **Product Cards** | `ui.js` (`renderProductCard`) | `.product-card`, `.product-card--dark`, `.product-card-highlights` | Displays product title, status label, summary, 2-column metric grid, and primary CTA. |
| **Tech Spec Blocks** | `ui.js` (`renderSpecBlock`) | `.spec-block`, `.spec-block--dark`, `.spec-list`, `.spec-item` | Two-column bordered key/value specification matrix with monospace `.tabular-nums` values. |
| **Status Labels** | `@sasya/shared-ui` (`createStatusBadge`) + `ui.js` (`renderStatusLabel`) | `.status-label`, `.status-label--active`, `.status-label--dark`, `.status-label--warning` | Wraps `createStatusBadge` taxonomy (`pending`, `online`, `warning`, etc.) with public-site indicator dot. |
| **Enquiry Forms** | `ui.js` (`renderEnquiryForm`, `bindEnquiryForm`) | `.enquiry-form`, `.form-grid`, `.field`, `.notice` | Accessible labels, `44px` input targets, live status region (`aria-live="polite"`), validated `mailto:` fallback. |
| **Responsive Containers** | `base.css` | `.container`, `.container--narrow`, `.grid-2`, `.grid-3`, `.grid-4`, `.split-layout` | Max `1200px` (`820px` narrow) with fluid horizontal gutter `clamp(1.25rem, 4vw, 2.5rem)`. |

---

## 6. Responsive & Accessibility Rules

1. **Breakpoints**:
   - `<= 960px`: `.grid-4` and `.grid-3` collapse to `2` columns; `.split-layout` stacks to `1` column.
   - `<= 860px`: Desktop nav hides and `.header-mobile-toggle` (`44px × 44px`) activates; `.hero-content`, `.estimate-layout`, `.proof-grid`, `.spec-list`, and `.footer-grid` adapt to stacked / 2-column layouts.
   - `<= 640px`: `.grid-2`, `.grid-3`, `.grid-4`, `.form-grid`, and `.product-card-highlights` collapse to single-column flow.
   - `<= 520px`: `.footer-grid` collapses to single-column stack.
2. **Accessibility**:
   - Keyboard skip link (`.skip-link`) jumps straight to `#main-content`.
   - `:focus-visible` displays a `2px solid #4CA83D` ring with `3px` offset across all interactive elements.
   - `@media (prefers-reduced-motion: reduce)` disables smooth scroll and reduces animations/transitions to `0.01ms`.

