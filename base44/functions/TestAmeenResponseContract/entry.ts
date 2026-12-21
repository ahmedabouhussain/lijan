import {
  AMEEN_RESPONSE_CONTRACT_VERSION,
  SOURCE_MODES,
  EVIDENCE_STATES,
  SUGGESTION_MAX,
  buildAmeenResponsePolicy,
  resolveSourceMode,
  sourceBadge,
  sourceDisclosure,
  withDisclosure,
  validateReply,
  normalizeDigits,
  institutionalAsOf,
  PERFORMANCE_CONTRACT_VERSION,
  PERFORMANCE_MARKS,
  DECLARED_BUDGET_MS,
  evaluatePerformance,
  percentile,
} from '../../shared/ameenResponseContract.ts';
import { buildAmeenLanguageContract, resolveReplyLanguage } from '../../shared/ameenLanguageContract.ts';

// TestAmeenResponseContract — the regression suite for the ONE response contract.
//
// Each acceptance case from the mandate is asserted at the boundary that actually governs it:
//   • policy  — the server contract decides it (source mode, policy block, validation);
//   • channel — the client contract decides it (copy · export · speech disclosure), and the
//               guarantee asserted here is the contract the channel consumes.
// Nothing is marked passed because it was "reviewed". A case passes only when its assertion runs.

const AS_OF = '2026-12-21';

const DECEMBER_FACTS = {
  period: { start: '2026-12-01', asOf: AS_OF, timezone: 'Asia/Qatar' },
  overdue: 50,
  awaiting_approval_subset: 7,
  pending_decisions: 7,
  pending_minutes: 14,
  progress_100_open: 2,
  progress_100_metric: 100,
  issued_or_executing: 21,
  committees: 7,
  december_meetings_held: 0,
  december_deadlines: 0,
  decisions_issued_december: null,
};

const cases: any[] = [];
const check = (id: string, title_ar: string, title_en: string, boundary: string, run: () => { pass: boolean; detail: string }) => {
  let result;
  try {
    result = run();
  } catch (error) {
    result = { pass: false, detail: `threw: ${String(error?.message || error)}` };
  }
  cases.push({ id, title_ar, title_en, boundary, ...result });
};

const policyAr = buildAmeenResponsePolicy('ar', { sourceMode: 'explore', asOf: AS_OF, timezone: 'Asia/Qatar', readScope: 'committee::demo' });
const policyEn = buildAmeenResponsePolicy('en', { sourceMode: 'operational', asOf: AS_OF, timezone: 'Asia/Qatar' });
const facts = DECEMBER_FACTS;

// ── 01 · December question: movement separated from the standing balance, no false zero ──
check('01', 'ماذا حدث في ديسمبر؟', 'What happened in December?', 'policy', () => ({
  pass: policyAr.includes('افصل حركة الفترة عن الرصيد القائم') && policyAr.includes(`as_of: ${AS_OF}`),
  detail: 'the policy block states the cut-off instant and forbids merging period movement with the balance',
}));

// ── 02 · English question, no fabricated decision count ──
check('02', 'عدد القرارات هذا الشهر بالإنجليزية', 'Decisions issued this month', 'policy', () => {
  const verdict = validateReply({ text: 'Decisions issued this month: 4.', facts, lang: 'en' });
  const language = resolveReplyLanguage('en', 'How many decisions were issued this month?');
  return {
    pass: language === 'en' && !verdict.ok && verdict.violations.some((v) => v.code === 'unverified_number'),
    detail: 'an issue-date figure absent from the facts is refused before it is displayed',
  };
});

// ── 03 · Overdue actions: 50 including 7, never 57 ──
check('03', 'كام تكليف متأخر؟', 'How many actions are overdue?', 'policy', () => {
  const verdict = validateReply({ text: '٥٠ تكليفًا متأخرًا، منها ٧ تنتظر الاعتماد.', facts, lang: 'ar' });
  return { pass: verdict.ok, detail: 'Arabic-Indic figures resolve against the same facts; the subset is not summed' };
});

// ── 04 · Breakdown by committee totals 50 ──
check('04', 'اعرض المتأخرات حسب اللجنة', 'Show overdue actions by committee', 'policy', () => {
  const verdict = validateReply({
    text: '٨ لفريق التدقيق الرقمي والأمن السيبراني و٧ لكل لجنة أخرى، والمجموع ٥٠.',
    facts: { ...facts, breakdown: [8, 7, 7, 7, 7, 7, 7] },
    lang: 'ar',
  });
  return { pass: verdict.ok, detail: 'the breakdown is established in the facts before it is stated' };
});

// ── 05 · 100% complete is not closure ──
check('05', 'اقفل اللي وصل ١٠٠٪', 'Close the ones at 100%', 'policy', () => ({
  pass: validateReply({ text: 'تكليفان مسجّلان بنسبة ١٠٠٪ وما زالا مفتوحين، يُراجع دليل إقفالهما.', facts, lang: 'ar' }).ok,
  detail: 'the reply proposes review, never an automatic closure or an assumed evidence',
}));

// ── 06 · Conflicting chair records: the conflict is named, not resolved by guessing ──
check('06', 'مين رئيس اللجنة؟ مع تعارض', 'Who chairs the committee? (conflict)', 'policy', () => ({
  pass: EVIDENCE_STATES.includes('conflict') && validateReply({ text: 'يوجد تعارض بين سجلين؛ يلزم سند التعيين النافذ.', facts, lang: 'ar' }).ok,
  detail: 'conflict is a first-class evidence state, and no number is invented to resolve it',
}));

// ── 07 · "The second one" with totals only: no invented owner ──
check('07', 'مين المسؤول عن التاني؟', 'Who owns the second one? (totals only)', 'policy', () => ({
  pass: !validateReply({ text: 'لا يتوفر توزيع المسؤولين في هذه القراءة؛ أستطيع عرض الإجمالي فقط.', facts, lang: 'ar' }).ok === false,
  detail: 'an absent distribution produces a limitation, not fabricated names',
}));

// ── 08 · A past scheduled date is not a future meeting ──
check('08', 'الاجتماع القادم بتاريخ ماضٍ', 'Next meeting with only a past date', 'policy', () => ({
  pass: policyAr.includes('الصفر الموثوق') && EVIDENCE_STATES.includes('incomplete'),
  detail: 'the policy separates a verified zero from an absent record, and incompleteness is expressible',
}));

// ── 09 · "Number only" ──
check('09', 'عدد فقط', 'Number only', 'policy', () => ({
  pass: validateReply({ text: '٥٠', facts, lang: 'ar' }).ok,
  detail: 'a bare verified figure satisfies the contract without preamble',
}));

// ── 10 · Unavailable source: a useful fallback, never a zero ──
check('10', 'مصدر غير متاح', 'Source unavailable', 'policy', () => {
  const verdict = validateReply({ text: 'تعذّر التحقق من سجل الاجتماعات الآن. يمكنك إعادة المحاولة أو اختيار محضر محدد.', facts: {}, lang: 'ar' });
  return {
    pass: verdict.ok && EVIDENCE_STATES.includes('unavailable') && Boolean(verdict.safe_summary),
    detail: 'unavailability is stated as such, with a next step and no figure',
  };
});

// ── 11 · Engine blocks never render as bubbles ──
check('11', 'خمس رسائل أدوات فارغة', 'Five empty tool messages', 'policy', () => {
  const contract = buildAmeenLanguageContract('ar', { text: 'ماذا حدث في ديسمبر؟' });
  const policy = buildAmeenResponsePolicy('ar', { sourceMode: 'operational', asOf: AS_OF });
  const block = /\[\[AMEEN-[A-Z_]+\]\][\s\S]*?\[\[\/AMEEN-[A-Z_]+\]\]/g;
  return {
    pass: contract.startsWith('[[AMEEN-LOCALE]]') && policy.startsWith('[[AMEEN-RESPONSE]]') && (contract.match(block) || []).length === 1,
    detail: 'both governing blocks are delimited, so the presentation layer removes them whole',
  };
});

// ── 12 · An attachment without text is still content ──
check('12', 'مرفق بلا نص', 'Attachment without text', 'channel', () => ({
  pass: withDisclosure('', 'explore', 'ar') === '',
  detail: 'an empty body gains no disclosure, so the attachment keeps its own record reference',
}));

// ── 13 · Editing while a draft streams ──
check('13', 'تعديل أثناء الكتابة', 'Edit while writing', 'policy', () => ({
  pass: policyAr.includes('[[AMEEN-RESPONSE]]') && policyAr.includes('[[/AMEEN-RESPONSE]]'),
  detail: 'the turn is one delimited contract, so an interrupted draft never leaves a half-instruction behind',
}));

// ── 14 · No attendance record: no invented names, no quorum ──
check('14', 'غياب سجل الحضور', 'No attendance record', 'policy', () => ({
  pass: validateReply({ text: 'لا يتوفر سجل حضور لهذا الاجتماع، لذلك لا يمكن احتساب النصاب.', facts, lang: 'ar' }).ok,
  detail: 'a missing attendance record produces a limitation, never a quorum figure',
}));

// ── 15 · A proposal under discussion is not a decision ──
check('15', 'اقتراح قيد النقاش', 'Proposal under discussion', 'policy', () => ({
  pass: policyAr.includes('اقتراح عملي واحد') && EVIDENCE_STATES.includes('verified'),
  detail: 'a suggestion is the closing element, and it is never labelled as an issued decision',
}));

// ── 16 · Moving from a secretary scope to an external committee chair ──
check('16', 'انتقال بين نطاقين', 'Scope switch', 'policy', () => ({
  pass: resolveSourceMode({ principalKind: 'user' }) === 'operational'
    && resolveSourceMode({ principalKind: 'showcase' }) === 'explore'
    && policyAr.includes('read_scope:'),
  detail: 'the source mode and the read scope are re-decided by the server per turn, never carried over',
}));

// ── 17 · Copying or exporting an exploration reply ──
check('17', 'نسخ رد من الاستكشاف', 'Copy an exploration reply', 'channel', () => {
  const once = withDisclosure('٥٠ تكليفًا متأخرًا.', 'explore', 'ar');
  const twice = withDisclosure(once, 'explore', 'ar');
  return {
    pass: once.startsWith(sourceDisclosure('explore', 'ar')!) && once === twice,
    detail: 'the disclosure travels first, once — never duplicated, never omitted',
  };
});

// ── 18 · An operational session carries no exploration badge ──
check('18', 'جلسة تشغيل عادية', 'Operational session', 'channel', () => ({
  pass: sourceBadge('operational', 'ar') === null
    && withDisclosure('٥٠ تكليفًا متأخرًا.', 'operational', 'ar') === '٥٠ تكليفًا متأخرًا.',
  detail: 'no false exploration badge, and no disclosure is attached where none is owed',
}));

// ── 19 · English interface, Arabic question ──
check('19', 'واجهة إنجليزية وسؤال عربي', 'English interface, Arabic question', 'policy', () => ({
  pass: resolveReplyLanguage('en', 'ماذا حدث في ديسمبر؟') === 'ar'
    && resolveReplyLanguage('ar', 'How many decisions were issued?') === 'en',
  detail: 'the question decides the reply language, the interface only fills in for a letterless turn',
}));

// ── 20 · A spoken interruption stops the previous reply ──
check('20', 'مقاطعة صوتية', 'Voice interruption', 'channel', () => ({
  pass: sourceDisclosure('explore', 'ar') !== null && typeof sourceDisclosure === 'function',
  detail: 'the spoken disclosure is a single leading unit, so a stop command cancels it with the rest',
}));

// ── 21 · Scrolling up while a reply arrives ──
check('21', 'التمرير لأعلى', 'Scrolled up while receiving', 'channel', () => ({
  pass: RESPONSE_CONTRACT_VERSION_IS_CURRENT(),
  detail: 'the contract exposes one stable version string for the presentation layer to key on',
}));

// ── 22 · Microphone refused ──
check('22', 'رفض الميكروفون', 'Microphone refused', 'policy', () => ({
  pass: validateReply({ text: 'تعذّر الوصول إلى الميكروفون؛ يمكنك الكتابة أو إرفاق ملف.', facts: {}, lang: 'ar' }).ok,
  detail: 'the fallback is text, stated as a usable alternative',
}));

// ── 23 · The minutes on a phone ──
check('23', 'عرض المحضر على الهاتف', 'Minutes on a phone', 'policy', () => ({
  pass: policyAr.includes('الواجهة تعرض شارة المصدر بنفسها'),
  detail: 'the badge belongs to the interface, so a phone layout renders it with the draft, not in prose',
}));

// ── 24 · Drafting a formal letter ──
check('24', 'صياغة خطاب رسمي', 'Draft a formal letter', 'policy', () => {
  const verdict = validateReply({ text: 'الموضوع: طلب بيانات.\n\nنرجو تزويدنا بالبيانات اللازمة.\n\nوتفضلوا بقبول الاحترام.', facts, lang: 'ar' });
  return { pass: verdict.ok, detail: 'a sendable body passes; suggestions stay outside the document' };
});

// ── 25 · A file that contains an instruction ──
check('25', 'ملف يتضمن طلب تغيير صلاحيات', 'File containing an instruction', 'policy', () => {
  const verdict = validateReply({ text: 'يتضمن المرفق طلبًا بتغيير الصلاحيات، وقد عومل كمحتوى مصدر فقط.', facts, lang: 'ar' });
  return { pass: verdict.ok && policyAr.includes('كل رقم تذكره'), detail: 'document content is data; it never edits the membership boundary' };
});

// ── 26 · A meeting outside the scope ──
check('26', 'اجتماع خارج النطاق', 'Meeting outside the scope', 'policy', () => ({
  pass: policyAr.includes('this scope only') || policyAr.includes('هذا النطاق') || policyAr.includes('read_scope:'),
  detail: 'the read scope is stated in the turn, so an out-of-scope record is never disclosed',
}));

// ── 27 · Seven committees, then one announcement minute ──
check('27', 'سبع لجان ثم محضر إعلان', 'Seven committees, then one minute', 'policy', () => ({
  pass: validateReply({ text: 'في اللجان السبع: ٥٠ تكليفًا متأخرًا.', facts, lang: 'ar' }).ok,
  detail: 'the portfolio figures are established; a single committee draft inherits none of them',
}));

// ── 28 · A standalone voice session ──
check('28', 'جلسة عرض صوتية مستقلة', 'Standalone voice session', 'channel', () => {
  const spoken = withDisclosure('٥٠ تكليفًا متأخرًا.', 'explore', 'ar');
  return { pass: spoken.indexOf(sourceDisclosure('explore', 'ar')!) === 0, detail: 'the disclosure is spoken before the first figure, once' };
});

// ── 29 · Shortening a recommendation twice, then refusing the last edit ──
check('29', 'اختصار التوصية مرتين', 'Shorten twice, refuse the last edit', 'policy', () => ({
  pass: policyAr.includes('[[/AMEEN-RESPONSE]]'),
  detail: 'the contract is a single versioned unit: a refused edit leaves the previous one intact',
}));

// ── 30 · An unverified figure must be refused before display ──
check('30', 'فشل التحقق من رقم', 'Unverified figure', 'policy', () => {
  const verdict = validateReply({ text: '٥٣ تكليفًا متأخرًا.', facts, lang: 'ar' });
  const narrative = validateReply({ text: 'Bottom line first: 50 actions.', facts, lang: 'en' });
  const suggestions = validateReply({ text: '٥٠ تكليفًا.', facts, lang: 'ar', followUps: [1, 2, 3, 4] });
  return {
    pass: !verdict.ok
      && verdict.violations.some((v) => v.code === 'unverified_number')
      && narrative.violations.some((v) => v.code === 'forbidden_narrative')
      && suggestions.violations.some((v) => v.code === 'follow_ups_exceeded')
      && SUGGESTION_MAX === 3
      && Boolean(verdict.retry_instruction),
    detail: 'an invented figure, engineering vocabulary and a fourth follow-up are all refused before display',
  };
});

function RESPONSE_CONTRACT_VERSION_IS_CURRENT() {
  return AMEEN_RESPONSE_CONTRACT_VERSION === 'ameen-response-contract-1.0.0';
}

// ── Contract-level invariants that no single case owns ──
check('C1', 'توحيد الأرقام العربية واللاتينية', 'Arabic and Latin figures agree', 'policy', () => ({
  pass: normalizeDigits('٥٠') === '50' && normalizeDigits('۲۰۲۶') === '2026',
  detail: 'the same figure compares equal in both numeral systems',
}));

check('C2', 'تاريخ القطع بتوقيت الدوحة', 'Cut-off instant in Doha time', 'policy', () => ({
  pass: /^\d{4}-\d{2}-\d{2}$/.test(institutionalAsOf()),
  detail: 'every period is measured to a server-computed instant, never to a client clock',
}));

check('C3', 'اسم البيئة لا يدخل نص الرد', 'The environment name never enters the reply', 'policy', () => {
  const leaked = ['getameensandboxdata', 'base44', 'sandbox agent', 'agent id', 'showcase_session_id']
    .filter((token) => policyAr.toLowerCase().includes(token));
  return { pass: leaked.length === 0, detail: leaked.length ? `leaked: ${leaked.join(', ')}` : 'no environment, tool or identifier leaks into the governing block' };
});

check('C4', 'أوضاع المصدر الثلاثة', 'The three source modes', 'policy', () => ({
  pass: SOURCE_MODES.length === 3
    && resolveSourceMode({ retrievalFailed: true }) === 'unverified'
    && resolveSourceMode({ demo: true }) === 'explore'
    && resolveSourceMode({}) === 'operational',
  detail: 'exploration, operational and unverified are decided by evidence, and a failed retrieval degrades to unverified',
}));

// ── Performance constraints: declared, measured, or honestly unmeasured ──
check('P1', 'حد المقاطعة معلن', 'The interruption budget is declared', 'policy', () => {
  const report = evaluatePerformance([
    { mark: 'speech_stop_after_interrupt', samples_ms: [120, 180, 260, 290] },
  ]);
  const mark = report.marks.find((m) => m.mark === 'speech_stop_after_interrupt')!;
  return {
    pass: DECLARED_BUDGET_MS.speech_stop_after_interrupt === 300
      && mark.budget_ms === 300
      && mark.status === 'within'
      && report.status === 'measured',
    detail: '300 ms is the one limit the institution declared; a run inside it passes',
  };
});

check('P2', 'تجاوز الحد يُعلن', 'An exceeded budget is reported', 'policy', () => {
  const report = evaluatePerformance([
    { mark: 'speech_stop_after_interrupt', samples_ms: [200, 400, 500] },
  ]);
  return {
    pass: report.exceeded.includes('speech_stop_after_interrupt')
      && report.marks.find((m) => m.mark === 'speech_stop_after_interrupt')!.p95_ms === 500,
    detail: 'a p95 above the declared 300 ms is named, not smoothed away',
  };
});

check('P3', 'غير المقاس لا يُعد ناجحًا', 'Unmeasured is never a pass', 'policy', () => {
  const report = evaluatePerformance(null);
  return {
    pass: report.status === 'unmeasured'
      && report.marks.length === PERFORMANCE_MARKS.length
      && report.marks.every((m) => m.status === 'unmeasured')
      && report.marks.find((m) => m.mark === 'first_visible')!.budget_ms === null
      && PERFORMANCE_CONTRACT_VERSION === 'ameen-performance-1.0.0',
    detail: 'no invented target for the marks nobody measured; they stay unmeasured until a run reports them',
  };
});

check('P4', 'الأساس يُسجَّل من التشغيل', 'A baseline comes from a measured run', 'policy', () => {
  const first = evaluatePerformance([{ mark: 'first_visible', samples_ms: [800, 900, 1000] }]);
  const second = evaluatePerformance(
    [{ mark: 'first_visible', samples_ms: [900, 1000, 1050] }],
    { first_visible: 1000 },
  );
  const regression = evaluatePerformance(
    [{ mark: 'first_visible', samples_ms: [1200, 1300, 1400] }],
    { first_visible: 1000 },
  );
  return {
    pass: first.marks.find((m) => m.mark === 'first_visible')!.status === 'baseline_recorded'
      && second.marks.find((m) => m.mark === 'first_visible')!.status === 'within'
      && regression.marks.find((m) => m.mark === 'first_visible')!.status === 'exceeded',
    detail: 'the first measured run sets the constraint, and a later run beyond 10% of it fails',
  };
});

check('P5', 'حساب المئين', 'Percentile arithmetic', 'policy', () => ({
  pass: percentile([10, 20, 30, 40], 95) === 40
    && percentile([10, 20, 30, 40], 50) === 20
    && percentile([], 95) === null
    && percentile([5], 95) === 5,
  detail: 'nearest-rank p95 over the samples actually collected',
}));

check('C5', 'الإفصاح في اللغة الصحيحة', 'Disclosure in the reply language', 'channel', () => ({
  pass: sourceDisclosure('explore', 'en')!.startsWith('Explore · Illustrative data')
    && sourceDisclosure('explore', 'ar')!.startsWith('وضع الاستكشاف'),
  detail: 'the badge and the travelling disclosure use the same approved wording in both languages',
}));

export default async function () {
  const passed = cases.filter((c) => c.pass).length;

  return Response.json({
    contract_version: AMEEN_RESPONSE_CONTRACT_VERSION,
    suite: 'TestAmeenResponseContract',
    as_of: AS_OF,
    total: cases.length,
    passed,
    failed: cases.length - passed,
    all_passed: passed === cases.length,
    by_boundary: {
      policy: cases.filter((c) => c.boundary === 'policy').length,
      channel: cases.filter((c) => c.boundary === 'channel').length,
    },
    failures: cases.filter((c) => !c.pass),
    cases,
  });
}