# Kiln & Crumb

Calm-luxury **batch-drop reservation calendar** and **Baker Studio console** for independent artisan bakeries and local regulars (`P365-004-2026-12-29`).

## What's Inside
- **Customer Batch-Drop Calendar**: Wed–Sat/Tue–Sat weekly bake-day ribbon, live deck-oven status pills, category/search filtering, availability meters, and provenance bake notes.
- **Fast Reservation & Pickup Passes**: Real-time pickup window capacity, quantity stepper, slicing preferences, instant pickup codes (`KC-xxx`), downloadable `.ics` calendar invites, cancellation with inventory restore + Undo.
- **Sold-Out Waitlist & Promotion**: Regulars join waitlists on sold-out batches; bakers promote waitlisted guests in one click once deck capacity expands.
- **Baker Studio Console**: Daily KPI ledger, full batch CRUD (create/edit/delete), `-5 / +5` capacity controls, deck-oven stage progression (`Scheduled` → `Ready for Pickup`), pickup manifest check-in, and **automated baker's percentage scaling** (Flour / Water / Levain / Salt) with formula-safe CSV/JSON exports and print-ready bake sheets.
- **Zero External Trackers**: Pure ES2022 + HTML5 + CSS3 + SVG with strict CSP, `localStorage` persistence, cross-tab sync, and full keyboard accessibility (`/`, `?`, `Esc`, `1/2/3`).

## Running Locally & Tests
```bash
node --check app.js && node --check engine.js
node --test tests/engine.test.mjs
python3 -m http.server 8080
```

## Documentation
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
- [REQUIREMENTS.md](./REQUIREMENTS.md)
- [PROJECT_SCOPE.md](./PROJECT_SCOPE.md)
- [FEATURE_LIST.md](./FEATURE_LIST.md)
- [USER_ROLES.md](./USER_ROLES.md)
- [PROJECT_ROADMAP.md](./PROJECT_ROADMAP.md)
- [IMPLEMENTATION_REPORT.md](./IMPLEMENTATION_REPORT.md)

## License
MIT © Project 365 Studio
