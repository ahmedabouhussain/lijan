# Skill Application Register — ASTRA 3.6 §1

The mandate requires reading thirteen skill disciplines *as files* before coding,
and reporting a missing skill rather than inventing success.

**Result: none of the thirteen skills exists as a file in this environment.**
No skill bundle was supplied with the project. Therefore every clause below is
implemented from the mandate text itself, and the skill is recorded as
`NOT AVAILABLE — implemented from mandate`.

| # | Skill | Availability | Where its requirements land here |
|---|---|---|---|
| 1 | `lijan-native-institutional-delivery` | Not available | Parity matrix, acceptance register, release classification |
| 2 | `lijan-governance-delivery` | Not available | Governance engine already present (107 entities, 82 shared modules) |
| 3 | `connection-system-engineering` | Not available | Branding and subsystem contracts preserved; no seating domain objects imported |
| 4 | `institutional-interface-design` | Not available | `src/index.css` tokens, Noto Naskh, RTL contract, elevation/glass families |
| 5 | `evidence-led-interface-testing` | Not available | Gate statuses kept `NOT RUN`; no inferred PASS |
| 6 | `requirements-to-delivery` | Not available | Requirement IDs in `01_Baseline` and `02_Acceptance` |
| 7 | `elan-executive-reporting-architecture` | Not available | Existing `institutionalPdf/Docx/Xlsx/ExportModel` modules |
| 8 | `elan-bex-minutes-importer` | Not available | Existing `ocrEngine`, `ExtractInstrumentData`, `UploadDocumentVersion` |
| 9 | `contextual-lineage-linking` | Not available | Existing `decisionIntegrity`, `CrossEntityDependency`, `MandateReference` |
| 10 | `hybrid-ingestion-low-effort-ux` | Not available | `SmartFormAssist`, `LocalizedFileUpload` |
| 11 | `elan-ela-auto-fill-intake` | Not available | `AIExtractionJob`, `ExtractedInstrumentField` |
| 12 | `hybrid-low-effort-form-ux` | Not available | `CrudFormDialog`, `GenerateWizard` |
| 13 | `ela-interactive-voice-experience` | Not available | `AmeenContext`, `ameenLanguageContract`, `SendAmeenMessage` |

## Honest consequence

Requirements 7–13 describe behaviour (report engines, OCR intake, lineage,
voice) that the source already implements to some degree. This register records
that their *discipline documents* were never read here, so no claim of
"skill applied" is made for any of them. Their actual behaviour is subject to
the gates in `02_Acceptance`, all of which remain `NOT RUN`.

## What was read instead

The controlling mandate (571 lines, all sections), `src/docs/OPEN_DEFECT_REGISTER.md`,
`src/docs/DEFECT_REGISTER.md`, the handover package under `docs/handover/`, and the
live source files named in each evidence row.
