# LIJAN Documentation & Executive Pack — Release Candidate 1.2 — Checkpoint 1

Date: 2026-12-21. Active release LIJAN-DOC-EXEC-PACK-1.1 is untouched. No publish function was invoked, no DocumentationRelease/Asset record was changed.

## Phase 1 — Baseline (done, partial)
- Recount of the current build: 86 page files, 109 entity schemas, 221 backend function folders, 39 with test-prefixed names, 232 component files. These are file counts, not verified capabilities.
- Not available in this environment: the V1.1 archive binary, the original workbooks/decks, the row-level market register (aggregate figures only), local 2036.1.7 package. These must be supplied or marked unavailable before regeneration.

## Phase 2 — Evidence (started)
- `ACCEPTANCE_SCENARIOS.csv`: all 24 scenarios registered. 22 NOT TESTED, 2 BLOCKED (T-ROLL-002, T-DIST-002: candidate package does not exist yet). No PASS recorded.
- Finding: `CommitteeHandover.jsx` and `InitiateHandover`/`AcceptHandover` exist in source, but no route to the page is registered in `src/App.jsx`. The succession story (DOC-04/05) cannot be demonstrated live until this is resolved. State: IMPLEMENTED (source) / not DEMONSTRATED.

## Phase 6 — Application alignment (done for two review gaps)
1. Quality indicators are now evidence-driven: read from the new `DocumentationRelease.quality_verification` field; absent evidence renders "Unverified". Fixed "PDF/A-2B / Embedded / Searchable / Included" values and green ticks removed. The active 1.1 release has no recorded evidence, so it will show Unverified until evidence is entered.
2. Pilot draft preview: bilingual, neutral wording (no QDB reference), all 16 inputs captured and previewed, states plainly that the draft is temporary, unsaved, unsent, not exportable.
- Still open: release-sequencing in `PublishDocumentationRelease` (supersedes before asset upsert) — not modified, to be redesigned as candidate/verify/activate in a separately approved change.

## Not started (needs source material or file-generation tooling)
- Regeneration of DOCX/PDF/PPTX/XLSX for DOC-01..DOC-14 (AR+EN), 28-sheet workbooks, 18-slide decks, audience packages A–G, SHA256SUMS, manifests.
- Claim and Evidence Register, KPI dictionary, operator matrix, competitive matrix, market register.

## Exact next step
Supply (or confirm unavailable) the V1.1 archive and source documents; then generate content for DOC-01..DOC-05 as structured source, followed by the workbook.
