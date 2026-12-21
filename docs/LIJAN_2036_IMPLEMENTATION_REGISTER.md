# LIJAN™ 2036 — Implementation Register

**Status:** active · **Baseline:** current `main` tree (editor) · **Production data:** untouched
**Published release:** not changed in this work (publication stays under the owner's control)

This register is the persistent resume point required by the mandate. It records only what was
actually executed and verified here, and names what remains — it is not a claim of completion.

---

## 1. Executed and structurally verified in this session

| # | Requirement (mandate §) | What was built | Verification |
|---|---|---|---|
| R-01 | §8 one live interface, one controller | One host (`AmeenLauncher`) renders the only expanded panel; the sidebar row, the corner orb and the committee companion are triggers into the same shared state (`src/lib/ameenPanel.js`). Trigger instances own no conversation, no microphone and no voice. | Source trace: `host` gates the thread, the pending-prompt send and the auto-speak effect. |
| R-02 | §8 no second voice / no duplicate answer | Auto-speak runs only in the host; playback is cancelled when the panel closes. | `if (!host) return;` guards on all three effects. |
| R-03 | §8 press-and-talk, no second click | `useAmeenVoiceInput` + mic control in the composer: one governed send per completed utterance, interim words shown, refusal explained, typing preserved. | Source trace; browser mic behaviour still unverified (no device here). |
| R-04 | §8 local playback commands | `src/lib/ameenPlayback.js` classifies «وقف / كمّل / أعد / الخلاصة بس / اقرأ الرد كله» (+ English) **before dispatch**; `runPlayback` acts on the audio in hand. `useAmeenSpeech` now exposes a real `pause`/`resume`. | Classifier is strict (whole utterance only, ≤48 chars) so a question never becomes a command. |
| R-05 | §2 first minute | `AmeenWelcome`: Doha-clock greeting, real name, capacity and organization, the reader's **authorized appointments** as committee choices, two actions, dismissal once per session. | Rendered on the authenticated home (`UnifiedWorkspace`). |
| R-06 | §8 continuous journey | The welcome emblem travels to the dock (one element, 0.7 s, reduced-motion aware) and hands off to the same conversation. | Source trace. |
| R-07 | §8 compact in-workspace presence | `AmeenCompanion` inside the committee shell: same mark, current reading scope, «اسأل» + «تحدّث». | Mounted in `CommitteeLayout`. |
| R-08 | §5 pronunciation of identifiers | `spokenForm` renders «01/2026» as «رقم واحد لسنة ألفين وستة وعشرين», plus dates, times, decimals, percentages and QAR. | Existing module, re-read and relied upon by playback. |

## 2. Not executed — named, with the reason

| # | Requirement | Why it is not done | Resume point |
|---|---|---|---|
| D-01 | §4 Ahmed Abouhussain exploration persona (4 memberships, 4 meetings, packs, documents, actions) | Requires a new demo dataset module + idempotent server provisioning + exploration wiring; not started in this session. | Add `ahmedDataset.ts` beside `drHamadDataset.ts`, then provision and register in `demoPersonas.ts`. |
| D-02 | §5 41-entry committee navigation matrix and 145-entry permission census | Needs the live per-role matrix measured against the running server. | Build the matrix harness, then measure per role × language. |
| D-03 | §8 three presence modes (astrolabe / pulse ring / liquid line) with real input and output meters | Not built; the current mark is static. | New `AmeenPresence` component, persisted mode, real mic level from `useAmeenVoiceInput`. |
| D-04 | §8 per-locale speech matrix, provider decision, licensed male voice | No approved speech provider is configured in this project; browser voices are the only path present. Owner decision required. | Owner action sheet. |
| D-05 | §14 acceptance programme (metrics, 20-phrase corpora, p95 latency, 100-cycle stability) | Requires a real device, a microphone and human participants; cannot be produced from the editor. | Owner/staging session. |
| D-06 | §13 Windows x64 offline package, §11 export engine re-verification | Outside the editor's capability; exports exist but were not re-inspected here. | Separate build environment. |
| D-07 | §9 single drop/paste/type intake across forms | Not started. | Extend `LocalizedFileUpload` into one intake component. |

## 3. Owner actions genuinely required

1. **Voice provider decision** — approve a speech provider (or confirm browser voices only) before any "voice-ready" claim; data residency and retention must be stated in settings.
2. **Exploration permission** — confirm the synthetic demo dataset may be provisioned into the Test database.
3. **Publishing** — no publication or production data change was made; the published release still predates this work.

---

_No item in §1 is claimed as an acceptance PASS: each is a structural, source-level verification.
Nothing here is published._
