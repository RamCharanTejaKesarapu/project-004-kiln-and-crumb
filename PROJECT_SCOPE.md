# Kiln & Crumb — Project Scope

## In Scope
- Dual-mode editorial interface: Customer Batch-Drop Calendar + Baker Studio Console
- Weekly Wed–Sun bake-drop schedule with live inventory & pickup-window capacity
- Full loaf reservation flow, unique pickup codes, `.ics` calendar export, cancel/restore with Undo
- Sold-out waitlist registration and baker-side waitlist promotion
- Baker CRUD for batch drops, oven status progression pipeline, customer pickup check-in manifest
- Real-time baker's percentage scaling calculator (Flour, Water, Levain, Salt) with CSV/JSON exports and print-friendly bake sheet
- Responsive layouts across desktop (`1280px+`), tablet (`768px`), and mobile (`375px`)
- Automated unit tests (`node --test`) and headless Chrome QA verification

## Out of Scope
- Live payment card processing (local reservations pay at pickup counter — intentional for independent bakeries)
- External third-party SMS/email relays (downloadable `.ics` and shareable confirmation passes run 100% client-side)
