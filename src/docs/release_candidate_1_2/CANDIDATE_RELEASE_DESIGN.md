# Candidate release design — LIJAN-DOC-EXEC-PACK-1.2-RC

Status: DESIGN ONLY. Not generated, not verified, not activated. Active release LIJAN-DOC-EXEC-PACK-1.1 is unchanged. `PublishDocumentationRelease` has not been invoked.

## Observed sequencing issue (V1.1 function)
The function reads V1.1 constants and marks the prior release as superseded before the asset upsert completes. Not claimed as a fault that occurred; a sequencing risk.

## Required sequence for any future publication (needs a separate approved change)
1. Create the candidate release record with status `candidate` (needs a new enum value; schema change, not made here).
2. Generate assets from the real output manifest (no constants).
3. Verify every file: opens, language, format, version, checksum, manifest entry.
4. Verify language parity (24 vs 24 style counts per language) and write evidence into `quality_verification`.
5. Activate in ONE operation: set candidate active only if all verifications pass, then mark the previous release superseded.
6. Keep the previous release recoverable (reactivate by id).
7. UI must never show assets of two releases together.

## Folder structure (target)
00_Brand_Assets, 01_Executive_Pack, 02_Platform_Capabilities, 03_Operating_Model, 04_User_Guides, 05_IT_and_Integration, 06_Security_and_Data, 07_Implementation_and_Training, 08_Support_and_Continuity, 09_Templates_and_Checklists, 10_Qatar_Market_and_Institutional_Context, 11_Pilot_and_Value_Measurement, 12_Deployment_and_Operator_Models, 13_Evidence_and_Release_Assurance.

## Audience packages A–G
A Executive; B National/Government; C Corporate boards; D Technology and data; E Implementation and training; F Templates and acceptance; G Internal evidence and release review. Operator names, pricing, investment, equity, salary and commission material stay out of A–F. The founders' memo is not attached to any package.

## Capability states used
DOCUMENTED, IMPLEMENTED, DEMONSTRATED, TESTED, ACCEPTED, PROPOSED, PARTIALLY VERIFIED. Test statuses: PASS, FAIL, NOT TESTED, BLOCKED, NOT APPLICABLE (reason and approval required).
