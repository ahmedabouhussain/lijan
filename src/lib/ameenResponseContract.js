// LIJAN™ — the ONE response contract (client half).
//
// ameen-response-contract-1.0.0 — mirrors base44/shared/ameenResponseContract.ts.
//
// The disclosure of a source is METADATA, not a sentence the engine is told to type. This module
// decides, once, for every client channel:
//   • how the source mode is shown (a permanent badge, never a tooltip);
//   • what travels with content that leaves the screen (copy · export · speech);
//   • which engineering phrases may never appear inside an executive narrative;
//   • how a legacy auto-disclosure line is removed from an older reply.

export const RESPONSE_CONTRACT_VERSION = "ameen-response-contract-1.0.0";

export const RESPONSE_CHANNELS = ["text", "voice", "draft", "export", "clipboard"];

export const SOURCE_MODES = ["explore", "operational", "unverified"];

/** Permanent badges — rendered by the interface, never dictated to the model. */
export const SOURCE_BADGE = {
  explore: { ar: "وضع الاستكشاف · بيانات توضيحية", en: "Explore · Illustrative data" },
  unverified: { ar: "المصدر غير متحقق", en: "Source not verified" },
  operational: null,
};

/** The disclosure that travels with illustrative content when it leaves the screen. */
export const SOURCE_DISCLOSURE = {
  explore: {
    ar: "وضع الاستكشاف · بيانات توضيحية — محتوى توضيحي لا يمثل سجلات فعلية.",
    en: "Explore · Illustrative data — illustrative content, not operational records.",
  },
  unverified: {
    ar: "تعذّر التحقق من مصدر هذا المحتوى.",
    en: "The source of this content could not be verified.",
  },
  operational: null,
};

/** Words that belong to an engineering log, never to a reply addressed to a chair. */
export const FORBIDDEN_IN_NARRATIVE = [
  "sandbox",
  "fictional sandbox data",
  "synthetic showcase dataset",
  "bottom line first",
  "as an ai",
  "here is a breakdown",
  "getameensandboxdata",
  "الخلاصة أولًا",
  "بناءً على تحليل البيانات",
  "ساند بوكس",
  "بيئة الاختبار",
];

/** How a claim stands against the record. */
export const EVIDENCE_STATES = [
  "verified",
  "no_matching_record",
  "incomplete",
  "conflict",
  "unavailable",
  "restricted",
];

export const SUGGESTION_MIN = 1;
export const SUGGESTION_MAX = 3;

export function sourceBadge(mode, lang = "ar") {
  const entry = SOURCE_BADGE[mode];
  return entry ? (lang === "ar" ? entry.ar : entry.en) : null;
}

export function sourceDisclosure(mode, lang = "ar") {
  const entry = SOURCE_DISCLOSURE[mode];
  return entry ? (lang === "ar" ? entry.ar : entry.en) : null;
}

// ── The source mode of the surface the reader is standing in ───────────────────────────────
// Set once by the panel from the SERVER-VERIFIED context (never from a URL or a stored flag), so
// copy, export and speech attach the same disclosure the badge shows.
let activeMode = "operational";

export function setActiveSourceMode(mode) {
  activeMode = SOURCE_MODES.includes(mode) ? mode : "operational";
  return activeMode;
}

export function activeSourceMode() {
  return activeMode;
}

/** Attach the disclosure to content leaving the screen — once, never twice. */
export function withDisclosure(text, lang = "ar", mode = activeMode) {
  const body = String(text ?? "").trim();
  const line = sourceDisclosure(mode, lang);
  if (!body || !line) return body;
  const badge = sourceBadge(mode, lang);
  if (badge && body.includes(badge)) return body;
  return `${line}\n\n${body}`;
}

/** True when a reply carries engineering vocabulary it must not carry. */
export function hasForbiddenNarrative(text) {
  const value = String(text ?? "").toLowerCase();
  return FORBIDDEN_IN_NARRATIVE.some((phrase) => value.includes(phrase.toLowerCase()));
}

// ── Performance ──────────────────────────────────────────────────────────────────────────
// One declared limit (interruption within 300 ms). Every other mark is a constraint only once a
// measured run reports it; an unmeasured mark is shown as unmeasured, never as passing.
export const PERFORMANCE_CONTRACT_VERSION = "ameen-performance-1.0.0";

export const PERFORMANCE_MARKS = [
  "first_visible",
  "first_reliable_content",
  "speech_start",
  "speech_stop_after_interrupt",
];

export const DECLARED_BUDGET_MS = { speech_stop_after_interrupt: 300 };

export const PERFORMANCE_MARK_LABELS = {
  first_visible: { ar: "أول حالة مرئية", en: "First visible state" },
  first_reliable_content: { ar: "أول محتوى موثوق", en: "First reliable content" },
  speech_start: { ar: "بدء الصوت", en: "Speech start" },
  speech_stop_after_interrupt: { ar: "قطع الصوت بعد المقاطعة", en: "Speech stop after interruption" },
};

/**
 * Older turns were made to open with a verbatim technical disclosure line. It is removed here,
 * once, at the presentation layer — the record itself keeps the original text.
 */
const AUTO_DISCLOSURE_LINE = /^(?:المصدر|Source)\s*[:：][^\n]*\n+/;

export function stripAutoDisclosure(text) {
  return String(text ?? "").replace(AUTO_DISCLOSURE_LINE, "").replace(/^\s+/, "");
}