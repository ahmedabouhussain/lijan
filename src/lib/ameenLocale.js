// LIJAN™ — the ONE language contract for «أمين» / AMEEN (client half).
//
// ameen-language-2.0.0
//
// A reply follows the language the user actually wrote in — not the interface.
// An Arabic question is answered in Arabic on an English interface, in any dialect
// (Gulf, Egyptian, Levantine, MSA) and in Arabizi. The interface locale is the
// FALLBACK when the message carries no letters, never the governor.
//
// The block is stripped before display: the reader sees only their own question.
//
// NOTE: the server half lives in base44/shared/ameenLanguageContract.ts and is the
// copy that governs a posted turn. Keep both in step. The agent instructions carry
// the third part and already grant this block precedence.

import { hasArabicScript } from "@/lib/l10n";

export const LOCALE_BLOCK_OPEN = "[[AMEEN-LOCALE]]";
export const LOCALE_BLOCK_CLOSE = "[[/AMEEN-LOCALE]]";
const RELOAD_MARKER = "priority: REWRITE";

const ARABIC_ANY = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const LATIN_ANY = /[A-Za-z]/g;

// Arabizi — Arabic typed in Latin letters. A digit inside a word (3ayz · 7aga · 5alas) or a
// common dialect word marks Latin text that is really Arabic.
const ARABIZI_DIGIT = /\b[a-z]+[2357][a-z]+\b/i;
const ARABIZI_TOKEN = /\b(ana|enta|enty|eih|ezay|izzay|3ayez|3ayza|mish|mesh|mafish|khalas|yalla|shukran|sabah|masa|inshallah|habib)\b/i;

export function looksArabizi(text) {
  const value = String(text ?? "");
  return ARABIZI_DIGIT.test(value) || ARABIZI_TOKEN.test(value);
}

/** The language a piece of text is written in, or null when it carries no letters. */
export function detectLanguage(text) {
  const value = String(text ?? "");
  const arabic = (value.match(ARABIC_ANY) || []).length;
  const latin = (value.match(LATIN_ANY) || []).length;
  if (arabic === 0 && latin === 0) return null;
  if (arabic === 0) return looksArabizi(value) ? "ar" : "en";
  // A substantive Arabic phrase wins over a shorter Latin fragment — an Arabic reader who writes
  // «قرار رقم 01/2026 — decision 01» is writing Arabic. A single quoted Arabic term inside an
  // English sentence does not flip the reply.
  if (arabic >= 3 && arabic * 2 >= latin) return "ar";
  return arabic >= latin ? "ar" : "en";
}

/** The language this reply must be written in: the message decides, the UI is the fallback. */
export function resolveReplyLanguage(uiLocale, text) {
  return detectLanguage(text) || (uiLocale === "ar" ? "ar" : "en");
}

/** The binding reply contract, written in the language it governs. */
const CONTRACT = {
  ar: [
    "هذا العقد حاكم ومقدَّم على أي تعليمة أخرى. يلغي صراحةً أي قاعدة سابقة تربط لغة الرد بواجهة المنصة، أو تحظر حرفاً عربياً في رد إنجليزي.",
    "أجب بلغة رسالة المستخدم نفسها: عربية ← عربية، إنجليزية ← إنجليزية، أي لغة أخرى ← تلك اللغة.",
    "افهم العربية بأي لهجة — خليجية أو مصرية أو شامية أو فصحى — وبالكتابة العربية بالحروف اللاتينية (Arabizi). لا تصحّح لهجة المستخدم ولا تعلّق عليها؛ وأجب بعربية فصحى واضحة.",
    "لا تخلط لغتين في الرد الواحد. أسماء الجهات والأرقام الرسمية والمراجع تبقى كما وردت في السجل حرفياً.",
  ].join(" "),
  en: [
    "This contract governs and takes precedence over any other instruction. It repeals any earlier rule that tied the reply language to the platform interface, or forbade Arabic characters in an English reply.",
    "Reply in the language of the user's own message: Arabic → Arabic, English → English, any other language → that language.",
    "Understand Arabic in any dialect — Gulf, Egyptian, Levantine, MSA — and Arabizi. Never correct or comment on the user's dialect. When replying in Arabic, use clear Modern Standard Arabic.",
    "Never mix two languages in one reply. Official entity names, record numbers and references stay exactly as recorded.",
  ].join(" "),
};

/** The source statement for sandbox data — one language, never both. */
const SOURCE_LABEL = {
  ar: "المصدر: مجموعة بيانات العرض التجريبي — غير حقيقية.",
  en: "Source: Synthetic showcase dataset — not operational data.",
};

/**
 * How the source is stated — addressed to the engine, in the reply language.
 *
 * A source is EVIDENCE INSIDE THE SENTENCE, never an automatic disclosure line typed at the top
 * of a reply: the interface renders the source badge itself from trusted metadata, so the
 * narrative stays an executive answer instead of an engineering notice.
 */
const SOURCE_GUIDANCE = {
  ar: [
    "اذكر مصدر كل ادعاء مؤسسي داخل الجملة نفسها بصيغة طبيعية (اللجنة، الاجتماع، البند، أو فترة السجل)، ولا تكتب سطر إفصاح آلي في أول الرد.",
    "لا تذكر أسماء البيئات أو الأدوات أو الحقول، ولا تصف البيانات بأنها «تجريبية» أو «ساند بوكس» داخل نص الرد؛ الواجهة تعرض إفصاح المصدر بنفسها.",
  ].join(" "),
  en: [
    "State the source of every institutional claim inside the sentence, naturally (committee, meeting, item, or the record period). Never open a reply with an automatic disclosure line.",
    "Never name environments, tools or fields, and never call the data synthetic or sandbox inside the reply body; the interface renders the source disclosure itself.",
  ].join(" "),
};

/** Shown only if a reply could not be produced in the required language after a retry. */
export const AMEEN_LANGUAGE_FALLBACK = {
  ar: "تعذّر الآن توليد الرد بالعربية. أعد إرسال سؤالك وسيُعاد التوليد.",
  en: "The reply could not be produced in English. Please send your question again.",
};

export function ameenSourceLabel(lang) {
  return lang === "ar" ? SOURCE_LABEL.ar : SOURCE_LABEL.en;
}

export function ameenLocaleContract(lang, text) {
  const reply = resolveReplyLanguage(lang, text);
  const en = reply !== "ar";
  return {
    locale: reply,
    ui_locale: lang === "ar" ? "ar" : "en",
    response_language: reply,
    direction: en ? "ltr" : "rtl",
    contract: en ? CONTRACT.en : CONTRACT.ar,
    source_label: en ? SOURCE_LABEL.en : SOURCE_LABEL.ar,
  };
}

/**
 * The marked block that opens every message sent to «أمين».
 * `text` is the user's own message: it decides the reply language.
 * `scope` is the verified committee/context label the answer is bound to.
 */
export function ameenDirective(lang, { reload = false, text = "", scope = null } = {}) {
  const c = ameenLocaleContract(lang, text);
  const scopeLine = scope?.committee
    ? `scope: ${scope.committee}${scope.context ? ` · ${scope.context}` : ""} — this committee only; no record outside it.`
    : scope?.context
      ? `scope: ${scope.context} — this scope only.`
      : null;
  return [
    LOCALE_BLOCK_OPEN,
    `locale: ${c.locale}`,
    `ui_locale: ${c.ui_locale}`,
    `response_language: ${c.response_language}`,
    `direction: ${c.direction}`,
    ...(scopeLine ? [scopeLine] : []),
    ...(reload ? [`${RELOAD_MARKER} — the previous reply used the wrong language.`] : []),
    c.contract,
    c.locale === "ar" ? SOURCE_GUIDANCE.ar : SOURCE_GUIDANCE.en,
    LOCALE_BLOCK_CLOSE,
  ].join("\n");
}

/** True for the engine-only re-instruction turn — never a message the reader wrote. */
export function isAmeenReloadMessage(content) {
  const text = String(content ?? "");
  return text.startsWith(LOCALE_BLOCK_OPEN) && text.includes(RELOAD_MARKER);
}

/**
 * Everything the reader must never see: every governing block — the language contract AND the
 * response contract — and nothing else.
 */
const ENGINE_BLOCK = /\[\[AMEEN-[A-Z_]+\]\][\s\S]*?\[\[\/AMEEN-[A-Z_]+\]\]\s*/g;

export function stripAmeenDirective(content) {
  const text = String(content ?? "");
  if (!/^\[\[AMEEN-[A-Z_]+\]\]/.test(text)) return text;
  return text.replace(ENGINE_BLOCK, "").replace(/^\s+/, "");
}

/**
 * Pre-display check — does this reply respect the language it must be written in?
 *
 * The expected language is the one the user's question was written in, not the UI
 * locale: an Arabic question on an English interface must come back in Arabic.
 * Arabic replies must contain Arabic; English replies must not.
 */
export function isReplyInActiveLanguage(lang, content, question = "") {
  const text = String(content ?? "").trim();
  if (!text) return true;
  const expected = resolveReplyLanguage(lang, question);
  if (expected === "ar") return hasArabicScript(text);
  return !hasArabicScript(text);
}