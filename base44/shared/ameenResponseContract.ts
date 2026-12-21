// LIJAN™ — the ONE response contract (server half).
//
// ameen-response-contract-1.0.0
//
// THE DEFECT THIS FILE EXISTS TO REMOVE
// Earlier versions told the engine to type a verbatim technical disclosure line at the top of any
// reply containing data ("Source: Synthetic showcase dataset — not operational data."). That put an
// engineering notice inside an executive answer and made the reply depend on wording the model had
// to reproduce. The source of a reply is METADATA: the server states it, the interface renders it,
// and it travels with the content into every channel — copy, export, voice — without the model
// typing it.
//
// One vocabulary, used by SendAmeenMessage, AmeenLive, ResolveAmeenContext, the client mirror in
// src/lib/ameenResponseContract.js, and the regression suite TestAmeenResponseContract.

export const AMEEN_RESPONSE_CONTRACT_VERSION = 'ameen-response-contract-1.0.0';

export const RESPONSE_CHANNELS = ['text', 'voice', 'draft', 'export', 'clipboard'] as const;
export const SOURCE_MODES = ['explore', 'operational', 'unverified'] as const;
export type SourceMode = (typeof SOURCE_MODES)[number];

/** A permanent badge, never a tooltip, never hidden behind a hint. */
export const SOURCE_BADGE: Record<string, { ar: string; en: string } | null> = {
  explore: { ar: 'وضع الاستكشاف · بيانات توضيحية', en: 'Explore · Illustrative data' },
  unverified: { ar: 'المصدر غير متحقق', en: 'Source not verified' },
  operational: null,
};

/** The disclosure that TRAVELS with illustrative content when it leaves the screen. */
export const SOURCE_DISCLOSURE: Record<string, { ar: string; en: string } | null> = {
  explore: {
    ar: 'وضع الاستكشاف · بيانات توضيحية — محتوى توضيحي لا يمثل سجلات فعلية.',
    en: 'Explore · Illustrative data — illustrative content, not operational records.',
  },
  unverified: {
    ar: 'تعذّر التحقق من مصدر هذا المحتوى.',
    en: 'The source of this content could not be verified.',
  },
  operational: null,
};

/** Engineering vocabulary that must never reach an executive narrative. */
export const FORBIDDEN_NARRATIVE = [
  'sandbox',
  'fictional sandbox data',
  'synthetic showcase dataset',
  'bottom line first',
  'as an ai',
  'here is a breakdown',
  'getameensandboxdata',
  'الخلاصة أولًا',
  'بناءً على تحليل البيانات',
  'ساند بوكس',
  'بيئة الاختبار',
];

/** How a claim stands against the record — never "no record" for an unavailable source. */
export const EVIDENCE_STATES = [
  'verified',
  'no_matching_record',
  'incomplete',
  'conflict',
  'unavailable',
  'restricted',
] as const;

export const SUGGESTION_MIN = 1;
export const SUGGESTION_MAX = 3;

/** The disclosure line for a mode, or null when none is owed. */
export function sourceBadge(mode: string, lang = 'ar'): string | null {
  const entry = SOURCE_BADGE[mode];
  return entry ? (lang === 'ar' ? entry.ar : entry.en) : null;
}

export function sourceDisclosure(mode: string, lang = 'ar'): string | null {
  const entry = SOURCE_DISCLOSURE[mode];
  return entry ? (lang === 'ar' ? entry.ar : entry.en) : null;
}

/** Attach the disclosure to content that leaves the screen — once, never twice. */
export function withDisclosure(text: string, mode: string, lang = 'ar'): string {
  const body = String(text ?? '').trim();
  const line = sourceDisclosure(mode, lang);
  if (!body || !line) return body;
  const badge = sourceBadge(mode, lang);
  if (badge && body.includes(badge)) return body;
  return `${line}\n\n${body}`;
}

/** Which source a turn speaks from. Never guessed: exploration wins, failure degrades. */
export function resolveSourceMode(input: {
  principalKind?: string;
  demo?: boolean;
  retrievalFailed?: boolean;
}): SourceMode {
  if (input?.retrievalFailed) return 'unverified';
  if (input?.demo === true || input?.principalKind === 'showcase') return 'explore';
  return 'operational';
}

const ARABIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;
const DIGIT_MAP: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

/** Arabic-Indic figures compare equal to their Latin form: ٥٠ is 50. */
export function normalizeDigits(value: unknown): string {
  return String(value ?? '').replace(ARABIC_DIGITS, (d) => DIGIT_MAP[d] || d);
}

/** Every number a reader would hear or read, reduced to its digits. */
export function numericTokens(text: string): string[] {
  const normalized = normalizeDigits(text);
  return (normalized.match(/\d+/g) || []).map((n) => n.replace(/^0+(?=\d)/, ''));
}

export type ReplyViolation = { code: string; detail: string };

export type ReplyVerdict = {
  ok: boolean;
  violations: ReplyViolation[];
  retry_instruction: string | null;
  safe_summary: string;
};

/**
 * Validate a composed reply BEFORE it is shown or spoken.
 * Numbers must exist in the facts the answer rests on: a figure is never invented and corrected
 * after it has been read aloud.
 */
export function validateReply(input: {
  text: string;
  facts?: unknown;
  allowedNumbers?: unknown;
  followUps?: unknown[];
  mode?: string;
  lang?: string;
}): ReplyVerdict {
  const body = String(input?.text ?? '');
  const lang = input?.lang === 'en' ? 'en' : 'ar';
  const mode = SOURCE_MODES.includes((input?.mode || '') as SourceMode)
    ? (input?.mode as string)
    : 'operational';
  const violations: ReplyViolation[] = [];
  const lower = normalizeDigits(body).toLowerCase();

  for (const phrase of FORBIDDEN_NARRATIVE) {
    if (lower.includes(normalizeDigits(phrase).toLowerCase())) {
      violations.push({ code: 'forbidden_narrative', detail: phrase });
    }
  }

  const allowed = new Set<string>();
  const harvest = (value: unknown) => {
    if (value == null) return;
    if (Array.isArray(value)) {
      value.forEach(harvest);
      return;
    }
    if (typeof value === 'object') {
      Object.values(value as Record<string, unknown>).forEach(harvest);
      return;
    }
    numericTokens(String(value)).forEach((n) => allowed.add(n));
  };
  harvest(input?.facts);
  harvest(input?.allowedNumbers);

  const missing = new Set<string>();
  for (const token of numericTokens(body)) if (!allowed.has(token)) missing.add(token);
  if (missing.size > 0) {
    violations.push({ code: 'unverified_number', detail: [...missing].join(', ') });
  }

  const followUps = Array.isArray(input?.followUps) ? input!.followUps! : [];
  if (followUps.length > SUGGESTION_MAX) {
    violations.push({ code: 'follow_ups_exceeded', detail: String(followUps.length) });
  }

  if (mode === 'explore') {
    const badge = sourceBadge('explore', lang);
    if (badge && !body.includes(badge)) {
      violations.push({ code: 'disclosure_missing', detail: 'explore' });
    }
  }

  const retry = lang === 'ar'
    ? 'أعد الصياغة مرة واحدة من الحقائق المؤكدة فقط، واحذف كل رقم لم يثبت في السجل، وأبقِ اقتراحًا واحدًا بحد أقصى ثلاثة.'
    : 'Rewrite once from the confirmed facts only, drop every figure not established in the record, and keep one suggestion with at most three follow-ups.';

  const safe = lang === 'ar'
    ? 'تعذّر التحقق من أحد الأرقام في هذا الرد، لذلك أعرض ما تأكد منه فقط. يمكنك إعادة المحاولة أو تحديد السجل المطلوب.'
    : 'One figure in this reply could not be verified, so only the confirmed part is shown. You can retry or name the record you need.';

  return { ok: violations.length === 0, violations, retry_instruction: violations.length ? retry : null, safe_summary: safe };
}

/**
 * The governing block prepended to a turn. It carries the server's own metadata — source mode,
 * classification, read scope, cut-off instant, timezone — and the shape rules of the answer.
 * The environment's NAME never enters it: the reader is a chair, not an operator.
 */
export function buildAmeenResponsePolicy(
  uiLocale: string,
  meta: {
    sourceMode?: string;
    classification?: string | null;
    asOf?: string | null;
    timezone?: string | null;
    scopeLabel?: string | null;
    readScope?: string | null;
  } = {},
): string {
  const ar = uiLocale !== 'en';
  const mode = SOURCE_MODES.includes((meta?.sourceMode || '') as SourceMode)
    ? (meta.sourceMode as string)
    : 'operational';
  const badge = sourceBadge(mode, ar ? 'ar' : 'en');

  const lines = ar
    ? [
        '[[AMEEN-RESPONSE]]',
        `contract_version: ${AMEEN_RESPONSE_CONTRACT_VERSION}`,
        `source_mode: ${mode}`,
        `classification_ceiling: ${meta.classification || 'unrecorded'}`,
        `as_of: ${meta.asOf || 'unrecorded'}`,
        `timezone: ${meta.timezone || 'Asia/Qatar'}`,
        `read_scope: ${meta.readScope || 'this scope only'}`,
        ...(meta.scopeLabel ? [`scope_label: ${meta.scopeLabel}`] : []),
        ...(badge ? [`badge_rendered_by_interface: ${badge}`] : []),
        'أجب بجملة أولى تجيب. لا تكتب سطر إفصاح آلي: الواجهة تعرض شارة المصدر بنفسها.',
        'لا تذكر أسماء البيئات أو الأدوات أو حقول التخزين، ولا تصف البيانات بأنها تجريبية أو ساند بوكس داخل نص الرد.',
        'كل رقم تذكره يجب أن يكون ثابتًا في السجل أو في معطيات هذه الرسالة؛ وإن لم يثبت فقل «تعذّر التحقق» ولا تقدّر.',
        'افصل حركة الفترة عن الرصيد القائم، والفئات المتداخلة لا تُجمع، والصفر الموثوق يختلف عن غياب السجل.',
        'اذكر المصدر المؤسسي داخل الجملة (اللجنة، الاجتماع، البند، أو فترة السجل) بصيغة طبيعية.',
        'اختم باقتراح عملي واحد وبحد أقصى ثلاثة خيارات متابعة مرتبطة بمواضعها في السجل.',
        '[[/AMEEN-RESPONSE]]',
      ]
    : [
        '[[AMEEN-RESPONSE]]',
        `contract_version: ${AMEEN_RESPONSE_CONTRACT_VERSION}`,
        `source_mode: ${mode}`,
        `classification_ceiling: ${meta.classification || 'unrecorded'}`,
        `as_of: ${meta.asOf || 'unrecorded'}`,
        `timezone: ${meta.timezone || 'Asia/Qatar'}`,
        `read_scope: ${meta.readScope || 'this scope only'}`,
        ...(meta.scopeLabel ? [`scope_label: ${meta.scopeLabel}`] : []),
        ...(badge ? [`badge_rendered_by_interface: ${badge}`] : []),
        'Answer in the first sentence. Never type an automatic disclosure line: the interface renders the source badge itself.',
        'Never name environments, tools or storage fields, and never call the data synthetic or sandbox inside the reply body.',
        'Every figure you state must be established in the record or in this turn’s facts; when it is not, say it could not be verified and never estimate.',
        'Separate period movement from the balance standing at the cut-off. Overlapping categories are never summed. A verified zero differs from an absent record.',
        'Name the institutional source inside the sentence (committee, meeting, item, or the record period), naturally.',
        'Close with one practical suggestion and at most three follow-ups tied to their place in the record.',
        '[[/AMEEN-RESPONSE]]',
      ];

  return lines.join('\n');
}

// ── Performance ──────────────────────────────────────────────────────────────────────────
// A budget is a DECLARED number only when the institution itself declared it. The single declared
// limit is the interruption: speech must stop within 300 ms. Every other mark becomes a constraint
// only from a MEASURED run — an invented target is not a constraint, and an unmeasured mark is
// reported as unmeasured, never as passing.

export const PERFORMANCE_CONTRACT_VERSION = 'ameen-performance-1.0.0';

export const PERFORMANCE_MARKS = [
  'first_visible',
  'first_reliable_content',
  'speech_start',
  'speech_stop_after_interrupt',
] as const;

export type PerformanceMark = (typeof PERFORMANCE_MARKS)[number];

export const PERFORMANCE_MARK_LABELS: Record<PerformanceMark, { ar: string; en: string }> = {
  first_visible: { ar: 'أول حالة مرئية', en: 'First visible state' },
  first_reliable_content: { ar: 'أول محتوى موثوق', en: 'First reliable content' },
  speech_start: { ar: 'بدء الصوت', en: 'Speech start' },
  speech_stop_after_interrupt: { ar: 'قطع الصوت بعد المقاطعة', en: 'Speech stop after interruption' },
};

/** Declared by the mandate, not derived from a run. */
export const DECLARED_BUDGET_MS: Partial<Record<PerformanceMark, number>> = {
  speech_stop_after_interrupt: 300,
};

/** A measured p95 may not regress beyond this share of the recorded baseline. */
export const PERFORMANCE_REGRESSION_TOLERANCE = 0.1;

/** Nearest-rank percentile over the samples actually collected. */
export function percentile(samples: number[], p: number): number | null {
  const values = (Array.isArray(samples) ? samples : [])
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v) && v >= 0)
    .sort((a, b) => a - b);
  if (values.length === 0) return null;
  const rank = Math.ceil((Math.min(Math.max(p, 0), 100) / 100) * values.length) - 1;
  return values[Math.max(0, Math.min(values.length - 1, rank))];
}

export type PerformanceVerdict = {
  mark: PerformanceMark;
  samples: number;
  p50_ms: number | null;
  p95_ms: number | null;
  budget_ms: number | null;
  baseline_ms: number | null;
  status: 'unmeasured' | 'within' | 'exceeded' | 'baseline_recorded';
};

export type PerformanceReport = {
  contract_version: string;
  status: 'unmeasured' | 'measured';
  marks: PerformanceVerdict[];
  exceeded: PerformanceMark[];
};

/**
 * Turn a run into constraints. `baselines` carries the p95 a previous measured run recorded;
 * without one a measured mark is stored as the baseline, never compared to a number nobody chose.
 */
export function evaluatePerformance(
  run: Array<{ mark: string; samples_ms: number[] }> | null,
  baselines: Partial<Record<PerformanceMark, number>> = {},
): PerformanceReport {
  const marks = PERFORMANCE_MARKS.map((mark) => {
    const entry = (Array.isArray(run) ? run : []).find((r) => r?.mark === mark);
    const samples = Array.isArray(entry?.samples_ms) ? entry!.samples_ms : [];
    const p50 = percentile(samples, 50);
    const p95 = percentile(samples, 95);
    const declared = DECLARED_BUDGET_MS[mark] ?? null;
    const baseline = baselines?.[mark] ?? null;

    let status: PerformanceVerdict['status'] = 'unmeasured';
    if (p95 !== null) {
      if (declared !== null) status = p95 <= declared ? 'within' : 'exceeded';
      else if (baseline !== null) status = p95 <= baseline * (1 + PERFORMANCE_REGRESSION_TOLERANCE) ? 'within' : 'exceeded';
      else status = 'baseline_recorded';
    }

    return {
      mark,
      samples: samples.length,
      p50_ms: p50,
      p95_ms: p95,
      budget_ms: declared,
      baseline_ms: baseline,
      status,
    };
  });

  return {
    contract_version: PERFORMANCE_CONTRACT_VERSION,
    status: marks.some((m) => m.status !== 'unmeasured') ? 'measured' : 'unmeasured',
    marks,
    exceeded: marks.filter((m) => m.status === 'exceeded').map((m) => m.mark),
  };
}

/** The instant every period is measured to, in the institution's own timezone. */
export function institutionalAsOf(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Qatar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}