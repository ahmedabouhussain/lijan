# Defect Reproduction Record — the eight `FIXED-UNVERIFIED` items

**Status rule:** a defect is `VERIFIED` only after rendered-interface acceptance
in both languages. Static presence of a fix is recorded as `STATIC PRESENT` and
does **not** close the defect. All eight remain `FIXED-UNVERIFIED`.

## Static check performed (2026-12-21)

Each fix routes a raw enum through a canonical bilingual label map. Verified by
grep that the map is both **defined** and **used** on the named surface
(two occurrences = declaration + call site):

| ID | Surface file | Map | Occurrences | Static result |
|---|---|---|---|---|
| D-130 | `src/components/workgroups/DecisionActionBoard.jsx` | `DECISION_STATUS` | 2 | STATIC PRESENT |
| D-131 | `src/pages/committee/CommitteeRisks.jsx` | `DELEGATION_STATUS` | 2 | STATIC PRESENT |
| D-132 | `src/components/raqeem/CirculationPanel.jsx` | `CIRCULATION_ROUND_STATE` | 2 | STATIC PRESENT |
| D-133 | `src/components/raqeem/CirculationPanel.jsx` | `CIRCULATION_DISPATCH_STATE` | 2 | STATIC PRESENT |
| D-134 | `src/components/raqeem/CirculationPanel.jsx` | `CIRCULATION_RESPONSE` | 2 | STATIC PRESENT |
| D-135 | `src/pages/committee/CommitteeFormation.jsx` | `AMENDMENT_STATUS` | 2 | STATIC PRESENT |
| D-136 | `src/pages/committee/CommitteeHandover.jsx` | `HANDOVER_ITEM_STATUS` | 2 | STATIC PRESENT |
| D-141 | `src/pages/committee/ReportCenter.jsx` | `CLASSIFICATION` | 2 | STATIC PRESENT |

## Acceptance evidence still required (per defect)

For each surface, in a permitted authenticated session, on a committee that has
at least one record of the affected type:

1. Open the surface in **Arabic**; confirm the badge shows an Arabic word and no
   raw enum token (`draft`, `in_review`, `issued`, `pending_approval`, `queued`,
   `dispatched`, `failed`, `approve`, `reject`, `abstain`, `recuse`, `active`,
   `expired`, `revoked`, `completed`, `accepted`, `returned`, `reassigned`,
   `not_transferred`, `internal`, `public`) appears.
2. Switch to **English**; confirm a proper English label, not the enum.
3. Record the route, the record ID, the rendered label and a screenshot.
4. Confirm no layout regression at 1945px and at 390px.

Until steps 1–4 exist for a row, that row stays `FIXED-UNVERIFIED`. No row is
marked `VERIFIED` in this checkpoint.

## Related items carried forward (not part of the eight)

| ID | Surface | State |
|---|---|---|
| D-137 | `DecisionWorkflow.jsx` escalation level | IMPLEMENTED — NOT BROWSER TESTED |
| D-138 | `InstitutionalTimeMachine.jsx` priority | IMPLEMENTED — NOT BROWSER TESTED |
| D-139 | `CommitteeNotifications.jsx` priority | IMPLEMENTED — NOT BROWSER TESTED |
| D-140 | `CommitteeDocuments.jsx` document status | IMPLEMENTED — NOT BROWSER TESTED |
| D-A1…D-A3 | Ameen send path | server-side probes passed; composer click-through pending |
| D-106 | Concurrency containment in logic, not storage | open, by design |
| D-121 | Portal access needs active membership | open, by design |

## What this means for BASE-03

`BASE-03` remains `NOT RUN`. It closes only when all eight rows above carry
rendered evidence. The mandate is explicit: *"Never treat FIXED-UNVERIFIED as a
pass."*
