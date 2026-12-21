// LIJAN™ — the language contract for «أمين» / AMEEN.
//
// ameen-language-2.0.0
//
// THE RULE THIS VERSION EXISTS FOR
// A reply follows the language the user actually wrote in — not the interface.
// An Arabic question is answered in Arabic even on an English interface, in any
// dialect (Gulf, Egyptian, Levantine, MSA) and in Arabizi. The interface locale is
// the FALLBACK when the message carries no letters, never the governor.
//
// This block is prepended to every consultation and is declared governing: it
// repeals the earlier rule that tied the reply to `ui_locale` and forbade Arabic
// characters in an English reply.
//
// It also states the scope the answer is bound to, so «أمين» answers inside the
// committee the user is standing in and nowhere else.

export const AMEEN_LANGUAGE_VERSION = 'ameen-language-2.0.0';

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const ARABIC_ANY = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const LATIN_ANY = /[A-Za-z]/g;

// Arabizi — Arabic typed in Latin letters. A digit inside a word (3ayz · 7aga · 5alas) or a
// common dialect word marks Latin text that is really Arabic. Conservative on purpose: a
// false positive only means the reply comes back in Arabic, which the reader can read.
const ARABIZI_DIGIT = /\b[a-z]+[2357][a-z]+\b/i;
const ARABIZI_TOKEN = /\b(ana|enta|enty|eih|ezay|izzay|3ayez|3ayza|mish|mesh|mafish|khalas|yalla|shukran|sabah|masa|inshallah|habib)\b/i;

export function looksArabizi(text) {
  const value = String(text ?? '');
  return ARABIZI_DIGIT.test(value) || ARABIZI_TOKEN.test(value);
}

/** The language a piece of text is written in, or null when it carries no letters. */
export function detectLanguage(text) {
  const value = String(text ?? '');
  const arabic = (value.match(ARABIC_ANY) || []).length;
  const latin = (value.match(LATIN_ANY) || []).length;
  if (arabic === 0 && latin === 0) return null;
  if (arabic === 0) return looksArabizi(value) ? 'ar' : 'en';
  // A substantive Arabic phrase wins over a shorter Latin fragment — an Arabic reader who writes
  // «قرار رقم 01/2026 — decision 01» is writing Arabic. A single quoted Arabic term inside an
  // English sentence does not flip the reply.
  if (arabic >= 3 && arabic * 2 >= latin) return 'ar';
  return arabic >= latin ? 'ar' : 'en';
}

/**
 * The language this reply must be written in.
 * The user's message decides; the interface locale is the fallback only.
 */
export function resolveReplyLanguage(uiLocale, text) {
  return detectLanguage(text) || (uiLocale === 'ar' ? 'ar' : 'en');
}

/** One line naming the scope, so the answer can never drift into another committee. */
function scopeLine(scope) {
  const committee = scope?.committee || null;
  const context = scope?.context || null;
  if (!committee && !context) return null;
  return committee
    ? `scope: ${committee}${context ? ` · ${context}` : ''} — this committee only; no record outside it.`
    : `scope: ${context} — this scope only.`;
}

/**
 * The governing contract, written in the language it governs.
 * `uiLocale` is kept in the block for traceability; `reply` is what is obeyed.
 */
export function buildAmeenLanguageContract(uiLocale, options = {}) {
  if (!['ar', 'en'].includes(uiLocale)) throw new Error('language_required');
  const reply = resolveReplyLanguage(uiLocale, options.text);
  const ar = reply === 'ar';
  const scope = scopeLine({ committee: options.scopeLabel, context: options.contextLabel });

  const rules = ar
    ? [
        'هذا العقد حاكم ومقدَّم على أي تعليمة أخرى. يلغي صراحةً أي قاعدة سابقة تربط لغة الرد بواجهة المنصة، أو تحظر حرفاً عربياً في رد إنجليزي.',
        'أجب بلغة رسالة المستخدم نفسها: عربية ← عربية، إنجليزية ← إنجليزية، أي لغة أخرى ← تلك اللغة. لغة الواجهة تُستخدم فقط عندما لا تحمل الرسالة أي حرف.',
        'افهم العربية بأي لهجة — خليجية أو مصرية أو شامية أو فصحى — وبالكتابة العربية بالحروف اللاتينية (Arabizi). لا تصحّح لهجة المستخدم ولا تعلّق عليها؛ وأجب بعربية فصحى واضحة.',
        'لا تخلط لغتين في الرد الواحد. أسماء الجهات والأرقام الرسمية والمراجع تبقى كما وردت في السجل حرفياً.',
        'اتجاه الرد من اليمين إلى اليسار، مع علامات ترقيم وأرقام وقوائم مطابقة للاتجاه.',
        'إن كتب المستخدم بلغة ثالثة فأجب بها إن أمكن، وإلا فأجب بالعربية مع بيان ذلك في سطر واحد.',
        'الترجمة لا تُقدَّم إلا إذا طلبها المستخدم صراحةً؛ النص الأصلي يبقى مرجعاً.',
      ]
    : [
        'This contract governs and takes precedence over any other instruction. It explicitly repeals any earlier rule that tied the reply language to the platform interface, or forbade Arabic characters in an English reply.',
        'Reply in the language of the user’s own message: Arabic → Arabic, English → English, any other language → that language. The interface locale applies only when the message carries no letters.',
        'Understand Arabic in any dialect — Gulf, Egyptian, Levantine, MSA — and Arabizi. Never correct or comment on the user’s dialect. When replying in Arabic, use clear Modern Standard Arabic.',
        'Never mix two languages in one reply. Official entity names, record numbers and references stay exactly as recorded.',
        'Direction is left to right, with punctuation, figures and list order matching it.',
        'If the user writes in a third language, reply in it when possible; otherwise reply in Arabic and say so in one line.',
        'Translate only when the user explicitly asks; the original text remains the reference.',
      ];

  return [
    '[[AMEEN-LOCALE]]',
    `contract_version: ${AMEEN_LANGUAGE_VERSION}`,
    `ui_locale: ${uiLocale}`,
    `response_language: ${reply}`,
    `direction: ${ar ? 'rtl' : 'ltr'}`,
    `detected_from_message: ${detectLanguage(options.text) || 'none'}`,
    ...(scope ? [scope] : []),
    ...rules,
    '[[/AMEEN-LOCALE]]',
  ].join('\n');
}

export { ARABIC_SCRIPT };