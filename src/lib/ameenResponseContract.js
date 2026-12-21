// LIJAN™ — the ONE response contract (client half).
//
// ameen-response-contract-1.0
//
// The disclosure of a source is METADATA, not a sentence the engine is told to type. This module
// is the single place that decides:
//   • how the source mode is shown to the reader (a permanent badge, never a tooltip);
//   • which technical phrases may never appear inside an executive narrative;
//   • how a legacy auto-disclosure line is removed from an older reply.
//
// The server half keeps the same names so both sides can be tested against one vocabulary.

export const RESPONSE_CONTRACT_VERSION = "1.0";

export const SOURCE_MODES = ["explore", "operational", "unverified"];

/** Permanent badges — rendered by the interface, never dictated to the model. */
export const SOURCE_BADGE = {
  explore: { ar: "وضع الاستكشاف · بيانات توضيحية", en: "Explore · Illustrative data" },
  unverified: { ar: "المصدر غير متحقق", en: "Source not verified" },
  operational: null,
};

/** Words that belong to an engineering log, never to a reply addressed to a chair. */
export const FORBIDDEN_IN_NARRATIVE = [
  "sandbox",
  "fictional sandbox data",
  "synthetic showcase dataset",
  "bottom line first",
  "as an ai",
  "getameensandboxdata",
  "الخلاصة أولًا",
  "ساند بوكس",
  "بيئة الاختبار",
];

/** At most one suggestion is required, three is the ceiling. */
export const MAX_FOLLOW_UPS = 3;

export function sourceBadge(mode, lang = "ar") {
  const badge = SOURCE_BADGE[mode] || null;
  if (!badge) return null;
  return lang === "ar" ? badge.ar : badge.en;
}

/** True when a reply carries engineering vocabulary it must not carry. */
export function hasForbiddenNarrative(text) {
  const value = String(text ?? "").toLowerCase();
  return FORBIDDEN_IN_NARRATIVE.some((phrase) => value.includes(phrase.toLowerCase()));
}

/**
 * Older turns were made to open with a verbatim technical disclosure line. It is removed here,
 * once, at the presentation layer — the record itself keeps the original text.
 */
const AUTO_DISCLOSURE_LINE = /^(?:المصدر|Source)\s*[:：][^\n]*\n+/;

export function stripAutoDisclosure(text) {
  return String(text ?? "").replace(AUTO_DISCLOSURE_LINE, "").replace(/^\s+/, "");
}