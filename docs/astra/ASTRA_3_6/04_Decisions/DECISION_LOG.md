# Decision Log — ASTRA 3.6

Decisions taken without explicit founder guidance, recorded as §14 requires.

## D1 — Do not rewrite the product on this checkpoint
The mandate grants permission to replace every line. It also requires a frozen
baseline, a no-loss parity matrix and behavioural tests *before* structural change
(§2.2, Step 1). No parity test exists yet; a rewrite now would destroy the only
reference. **Decision:** preserve the current implementation as the baseline and
prove it before replacing any part of it. Revisit at Step 3, not before.

## D2 — The Windows target is out of scope for this environment, and is recorded as such
§14 requires `LIJAN.exe` with bundled local runtime, speech, OCR and retrieval.
This environment builds a hosted Vite application on a managed backend and has no
desktop packaging, model-bundling or installer capability. **Decision:** deliver
the web/institutional target here; classify Windows, offline voice and the local
corpus as `BLOCKED` with the reason named, rather than simulating them. A Windows
build needs a separate pipeline (Electron/Tauri or equivalent) outside Base44.

## D3 — Mobile builds come from the platform's own flow, not from new code
The same codebase produces store builds through the platform. **Decision:** treat
Android/iOS as `BLOCKED` pending an actual build and physical-device test, and
never describe an unbuilt shell as an installed app.

## D4 — Defects stay `FIXED-UNVERIFIED` until rendered evidence exists
All eight fixes are present in source (see `05_Defects`). Presence is not
acceptance. **Decision:** record static presence only, and keep every gate
`NOT RUN`. The mandate forbids treating `FIXED-UNVERIFIED` as a pass (§2.1).

## D5 — No new dependencies at Step 1
No package was installed. Any dependency added later must first clear §12's
licence/SBOM requirement, which is currently `NOT RUN`.

## D6 — No production write, no publish, no configuration change
The checkpoint is read-only against the live system. The site continues to serve
the 2026-10-21 publication.

## Rollback
- The delivered tree is unchanged except for the additive `docs/astra/` folder.
- Revert = delete `docs/astra/`. Nothing else was modified.
- The pre-checkpoint digests are in `01_Baseline/BASELINE_FACTS.json`; recompute
  them to prove a clean return.
- The original archive and the previous handover package remain in place and
  untouched.

## Open decisions awaiting the owner
1. Whether a Windows pipeline is to be commissioned outside this platform (D2).
2. Whether the published 2026-10-21 snapshot should be frozen as the parity
   reference, given editor changes are unpublished.
3. Who signs off legal corpus licensing before any LAW-01 work begins.
