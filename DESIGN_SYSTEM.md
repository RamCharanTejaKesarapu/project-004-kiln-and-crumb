# Design System — Kiln & Crumb (`P365-004-2026-12-29`)

## 1. Product Identity & Direction
- **Product Name**: Kiln & Crumb
- **Industry**: Hospitality (Independent Artisan Bakeries & Local Regulars)
- **Visual Grammar**: `calm_luxury_hospitality` (Warm Tone — distinct from Day 1 dark SaaS, Day 2 crisp Swiss white, and Day 3 dark high-voltage data studio)
- **Quality Benchmarks**: Editorial restraint inspired by luxury hospitality monographs, minimalist bakery storefronts, and Linear-grade operational precision for the baker console. No clutter, no purple/neon gradients, no glassmorphism, no repetitive card soup.

## 2. Semantic Color Palette (Verified Contrast >= 4.5:1)
| Token | Hex | Usage | Contrast vs Primary Text |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F5EFE4` | Warm linen page background | `#1E1712` = **15.1:1** (AAA) |
| `--bg-surface` | `#FCF9F3` | Primary paper cards, drawers, sheets | `#1E1712` = **16.5:1** (AAA) |
| `--bg-elevated` | `#EBE2D2` | Secondary inset wells, calendar inactive cells | `#1E1712` = **13.4:1** (AAA) |
| `--bg-espresso` | `#211914` | Dark hero banner scrim, primary CTA buttons, baker header bar | `#FAF6EE` = **15.6:1** (AAA) |
| `--ink-primary` | `#1E1712` | Primary headings & body copy | — |
| `--ink-secondary` | `#524438` | Descriptions, metadata, labels | vs `#F5EFE4` = **7.7:1** (AAA) |
| `--ink-muted` | `#69594A` | Captions, placeholders, subtle timestamps | vs `#FCF9F3` = **5.8:1** (AA+) |
| `--border-hairline` | `#D8CCB8` | 1px architectural dividers | Structural |
| `--border-strong` | `#B8A68E` | Active rules, focused outlines | Structural |
| `--accent-crust` | `#9A451E` | Roasted sienna primary accent (hover `#7E3615`) | vs `#FCF9F3` = **5.9:1** (AA+) |
| `--accent-sage` | `#3A5440` | Ready / confirmed / available status | vs `#FCF9F3` = **7.9:1** (AAA) |
| `--accent-amber` | `#87540B` | Proofing / low-stock warning / waitlist | vs `#FCF9F3` = **5.7:1** (AA+) |
| `--accent-plum` | `#6E2C2E` | Sold out / cancel / validation error | vs `#FCF9F3` = **8.4:1** (AAA) |
| `--status-sage-bg` | `#E6EDE5` | Soft sage pill background | with `#283D2D` = **9.3:1** |
| `--status-amber-bg` | `#F5E9D3` | Soft amber pill background | with `#6A4007` = **6.8:1** |
| `--status-plum-bg` | `#F2E2E0` | Soft plum pill background | with `#5E2224` = **7.8:1** |

## 3. Typography Pairing (Zero External CDN Failures / Zero Trackers)
- **Display Serif**: `'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, 'Times New Roman', serif` — used for product title, section numerals, loaf titles, and editorial headings (`letter-spacing: -0.02em`, optical weight balance).
- **UI Sans**: `-apple-system, BlinkMacSystemFont, 'Avenir Next', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif` — clean utilitarian UI copy, buttons, forms, navigation.
- **Telemetry Mono**: `ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, monospace` — used strictly for bake times, pickup codes (`KC-408`), hydration %, weights (`g`/`kg`), and baker's percentages with `font-variant-numeric: tabular-nums`.

## 4. Spacing, Shape & Elevation
- **Scale**: 4px base (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80px`).
- **Layout**: Max container `1280px` centered with `24px` desktop / `16px` mobile gutter; editorial split-grid for calendar & batch ledger.
- **Radii**: Architectural restraint — `2px` sharp tags/badges, `4px` inputs/buttons, `6px` panels/drawers (never over-rounded bubble cards).
- **Shadows**: Hairline `1px solid var(--border-hairline)` primary separation; drawer overlay shadow `0 24px 64px rgba(30, 23, 18, 0.22)` reserved for floating overlays only.

## 5. Motion & Interaction Craft
- Lightweight CSS transitions only (`180ms–260ms cubic-bezier(0.22, 1, 0.36, 1)`):
  - Slide-over reservation & bake-detail drawers
  - Smooth horizontal underline indicator across mode & category tabs
  - Live progress bar fill for batch capacity & baker's percentage SVG stacks
  - Subtle toast enter/exit with Undo action
- Full `@media (prefers-reduced-motion: reduce)` override disables all non-essential transforms/transitions.

## 6. Component & State Matrix
Every interactive control supports: `default`, `hover`, `focus-visible` (2px offset sienna ring), `active`, `disabled`, `loading` (sync feedback), `empty` (crafted empty states with action buttons), `error` (inline accessible validation messages), and `success` (confirmation ticket & toast).
- **Key Views**:
  1. **Batch Drop Calendar** (Customer): Horizontal Wed–Sun bake-day ribbon, live deck status filter, category chips, editorial drop grid with crisp loaf cards + inline availability meter + fast reserve/waitlist buttons.
  2. **Bake Notes & Provenance Drawer**: Full craft specs (hydration %, levain age, flour blend, fermentation hours, allergens, serving/reheating guide, interactive SVG crumb/hydration composition bar).
  3. **Reservation Checkout Drawer & Pickup Pass**: Slot selector with real-time slot capacity, quantity stepper capped at remaining loaves, slicing preference, inline validation, instant unique pickup code (`KC-xxx`), downloadable `.ics` calendar reminder.
  4. **My Pickup Passes** (Customer): Live countdown / pickup status, cancel (with inventory restore + Undo), printable pass view.
  5. **Baker Studio Console** (Bakery Ops): Daily KPI bar, batch CRUD modal (create/edit/delete drop), live oven status progression (`Scheduled → Mixing → Bulk Ferment → Proofing → In Deck Oven → Cooling → Ready → Sold Out`), pickup manifest check-in / no-show release, real-time **Baker's Scaling Calculator** (auto-computing total Flour/Water/Levain/Salt across selected day's schedule), CSV/JSON export & print bake sheet, waitlist promotion panel.
