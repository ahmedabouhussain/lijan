# LIJAN™ • ASTRA 3.6 — Checkpoint 1 (Baseline)

**Build date:** 2026-12-21 · **Stage:** 1 of 8 — Recover and compare
**Release classification:** `BASELINE CANDIDATE — NOT PRODUCTION READY` (no target has passed its mandatory gates)

This checkpoint contains the Step 1 exit evidence the mandate requires:
inventory, gaps, selected architecture, rollback and baseline behaviour tests.

---

## 1. What is proven in this checkpoint

| Item | Evidence | Status |
|---|---|---|
| Full file inventory and SHA-256 manifest of the delivered tree | `07_Manifest/FILE_MANIFEST.sha256` (873 files) | **PASS (static)** |
| Route → component → source-file crosswalk, every route | `01_Baseline/PARITY_MATRIX.json` | recorded, all `NOT RUN` |
| Baseline counts reconciled against the mandate's reported inventory | `01_Baseline/BASELINE_FACTS.json` | **match, exact** |
| The eight `FIXED-UNVERIFIED` defects: fix present in source | `05_Defects/DEFECT_REPRODUCTION.md` | static presence only |
| Acceptance register, all 81 gates, none inferred | `02_Acceptance/ACCEPTANCE_REGISTER.json` | 1 PASS-STATIC · 60 NOT RUN · 20 BLOCKED |
| Skill application register | `03_Skills/SKILL_APPLICATION_REGISTER.md` | 0 skills available as files |
| Architecture decision and rollback | `04_Decisions/DECISION_LOG.md` | recorded |

**Not proven:** anything requiring a rendered interface, a physical device, a
signed installer, a licensed legal corpus, or an independent security review.
None of those has been executed. Nothing in this package claims otherwise.

---

## 2. Environment capability matrix — what this environment can and cannot produce

This is stated first because the mandate's delivery contract (§14) asks for
`LIJAN_Windows_Local_<version>.zip` containing `LIJAN.exe` with bundled local
backend, storage, ASR/TTS models, OCR, retrieval and reporting engines.

| Target required by the mandate | Producible here | Why |
|---|---|---|
| Web app (React + Vite) on the managed Base44 backend | **Yes** | This is the platform's native output |
| Managed entities, backend functions, workflows, agent, auth | **Yes** | Platform-provided |
| `LIJAN.exe` / portable Windows ZIP with local backend | **No** | No Windows build or packaging toolchain exists in this environment; the runtime is a hosted Vite app, not a desktop shell |
| Bundled offline ASR/TTS/OCR/translation models | **No** | Model weights are not distributable from here and cannot be embedded in a managed web build |
| APK/AAB and signed IPA / TestFlight | **Partially** | Store builds are produced by the platform's mobile build flow from this same code; signing, provisioning and store submission remain owner actions |
| Physical-device and DPI evidence | **No** | No device farm, no screenshot capture tool |
| Licensed Qatar legal corpus with offline source files | **No** | Requires licensed downloads and legal review; not obtainable here |
| Independent security review, SBOM licence clearance | **No** | Requires a commissioned reviewer and rights verification |

**Consequence, stated plainly:** the mandate's Windows, local-voice and
offline-corpus targets cannot be delivered from this environment at all — not in
this turn, and not in later turns. Delivering a Windows executable requires a
separate build pipeline outside Base44. The web/institutional target is the one
that can be built and evidenced here, and it is the one this checkpoint governs.

No fake archive, no placeholder executable, no simulated device result is
included. Per §14: *"do not confuse a source export with a verified installable
release."*

---

## 3. Baseline measured (not quoted)

| Artifact | Count |
|---|---|
| Entities | 107 |
| Backend functions | 216 |
| Self-test functions (`Test*`) | 36 |
| Shared domain modules | 82 |
| Agents | 2 (`ameen`, `ameen_demo`) |
| Workflows | 3 |
| Pages | 86 |
| Components | 224 |
| Routes declared | 103 — 85 pages, 16 redirects, 2 layout wrappers |
| Lazy-loaded routes | 56 |
| Source lines (src + base44) | 112,709 |
| Files in delivered tree | 873 |

Every figure above matches the mandate's reported inventory exactly (§2.1:
"86 page files, 107 entity files, 216 function files, 82 shared files, 2 agent
files and 3 workflows"). The report is therefore corroborated, not assumed.

---

## 4. Order of work from here

1. **Close the eight defects with real browser evidence** (`05_Defects`). They are
   the only gates that can move from static to verified without new infrastructure.
2. **Prove the first minute** (Step 2): Ameen-led entrance, role-aware single next
   step, one saved record surviving restart.
3. **Committee operations** (Step 3) on the existing six centres.
4. Reports, statistics, parity ledger, then packaging.

Nothing is published by this checkpoint. The live site still serves the
2026-10-21 publication.
