# Kiln & Crumb — Requirements

- **Project ID**: `P365-004-2026-12-29`
- **Problem**: Artisan bakeries need fast batch-drop reservation calendars instead of bloated restaurant software.
- **Target Audience**: Independent bakeries and local regulars.
- **Scope**: Zero-tracker, offline-capable static web application with full client-side persistence (`localStorage` with schema validation and cross-tab sync), dual Customer Calendar & Baker Studio Console workflows, interactive baker's percentage scaling, downloadable `.ics` calendar holds, CSV/JSON production exports, and WCAG AA accessibility.
- **Security**: No external analytics, no inline unsafe HTML injection (all dynamic text escaped), no hardcoded credentials or backend tokens, strict CSP-friendly code.
