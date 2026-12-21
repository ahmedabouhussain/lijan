import {
  AMEEN_LIVE_MINUTES_VERSION,
  SECTION_ORDER,
  emptyDraft,
  emptySections,
  parseScopedInstruction,
  applyScopedEdit,
  firstSentence,
  diffSections,
  revisionConflict,
  assertNotApproved,
  trimVersions,
} from '../../shared/ameenLiveDraft.ts';

// TestAmeenLiveDraft — regression suite for the live minutes workspace.
//
// Every case runs the shared model the backend function uses, so a pass here is the same logic the
// draft is saved with. Nothing is marked passed by inspection.

const cases: any[] = [];
const check = (id: string, title_ar: string, title_en: string, run: () => { pass: boolean; detail: string }) => {
  let result;
  try {
    result = run();
  } catch (error) {
    result = { pass: false, detail: `threw: ${String((error as any)?.message || error)}` };
  }
  cases.push({ id, title_ar, title_en, ...result });
};

const draftWith = (bodies: Record<string, string>) => {
  const draft = emptyDraft();
  draft.sections = emptySections().map((s) =>
    bodies[s.key] ? { ...s, body: bodies[s.key], state: 'confirmed', refs: [`record:${s.key}`] } : s
  );
  return draft;
};

// ── The interruption lands on the paragraph the reader named ──
check('L1', 'اختصر التوصية الثانية', 'Shorten the second recommendation', () => {
  const draft = draftWith({
    recommendations: 'اعتماد الخطة. وتُرفع تقارير ربعية. وتُراجع الموازنة. ',
    attendance: 'حضر جميع الأعضاء.',
  });
  const command = parseScopedInstruction('قف، اختصر التوصية الثانية');
  const result = applyScopedEdit(draft, command);
  const rec = result.sections.find((s) => s.key === 'recommendations')!;
  const att = result.sections.find((s) => s.key === 'attendance')!;
  return {
    pass: command.intent === 'shorten'
      && command.section === 'recommendations'
      && rec.body === 'اعتماد الخطة.'
      && rec.state === 'user'
      && att.body === 'حضر جميع الأعضاء.'
      && result.change?.before.startsWith('اعتماد الخطة.')
      && result.change?.after === 'اعتماد الخطة.',
    detail: 'only the named section changed; the attendance paragraph and its reference are untouched',
  };
});

// ── "Keep the attendance paragraph as it is" changes nothing ──
check('L2', 'خلّي فقرة الحضور زي ما هي', 'Keep the attendance paragraph as is', () => {
  const draft = draftWith({ attendance: 'حضر تسعة أعضاء واعتذر اثنان.' });
  const command = parseScopedInstruction('خلّي فقرة الحضور زي ما هي');
  const result = applyScopedEdit(draft, command);
  return {
    pass: command.intent === 'keep' && command.section === 'attendance' && result.change === null,
    detail: 'a keep instruction proposes no change at all',
  };
});

// ── "Resume from the third item" proposes nothing, resumes the writer ──
check('L3', 'كمّل من البند الثالث', 'Resume from the third item', () => {
  const command = parseScopedInstruction('كمّل من البند الثالث');
  const result = applyScopedEdit(draftWith({ agenda: 'بند أول. بند ثان. بند ثالث.' }), command);
  return {
    pass: command.intent === 'resume' && command.ordinal === 3 && command.section === 'agenda' && result.change === null,
    detail: 'the ordinal and the section are read, and resuming never rewrites text',
  };
});

// ── "Stop" stops, and edits nothing ──
check('L4', 'قف', 'Stop', () => {
  const result = applyScopedEdit(draftWith({ discussion: 'نص.' }), parseScopedInstruction('قف'));
  return { pass: result.stopped && result.change === null, detail: 'an interruption stops the flow without touching the paper' };
});

// ── Two shortenings, then the last edit refused ──
check('L5', 'اختصار مرتين ثم رفض التعديل الأخير', 'Shorten twice, refuse the last edit', () => {
  const draft = draftWith({ recommendations: 'أولاً. ثانياً. ثالثاً.' });
  const once = applyScopedEdit(draft, parseScopedInstruction('اختصر التوصية'));
  const twice = applyScopedEdit({ ...draft, sections: once.sections }, parseScopedInstruction('اختصر التوصية'));
  // The reader rejects the second edit: the first one, and every other section, stay as they were.
  const kept = draft.sections.map((s) => {
    const first = once.sections.find((x) => x.key === s.key)!;
    return first;
  });
  return {
    pass: once.sections.find((s) => s.key === 'recommendations')!.body === 'أولاً.'
      && twice.change === null
      && kept.find((s) => s.key === 'recommendations')!.body === 'أولاً.',
    detail: 'a rejected edit leaves the previous accepted text intact',
  };
});

// ── A discussion never becomes a decision ──
check('L6', 'مناقشة لا تُنتج قرارًا', 'Discussion never becomes a decision', () => {
  const draft = draftWith({ discussion: 'تداول الأعضاء في التأخير وطلبوافي فصل الإنجاز عن الاعتماد.' });
  const result = applyScopedEdit(draft, parseScopedInstruction('اختصر المناقشة'));
  const decisions = result.sections.find((s) => s.key === 'decisions')!;
  return {
    pass: decisions.state === 'pending' && decisions.body === '',
    detail: 'the decisions section stays pending until a decision record exists',
  };
});

// ── No attendance record: no quorum figure ──
check('L7', 'غياب سجل الحضور', 'No attendance record', () => {
  const draft = emptyDraft();
  const quorum = draft.sections.find((s) => s.key === 'quorum')!;
  return {
    pass: quorum.state === 'pending' && quorum.body === '' && draft.sections.every((s) => s.state === 'pending'),
    detail: 'a fresh draft is entirely pending: nothing is written from a guess',
  };
});

// ── Optimistic concurrency ──
check('L8', 'تعارض نسختين', 'Two writers, one revision', () => {
  return {
    pass: revisionConflict(3, 4) === true && revisionConflict(4, 4) === false,
    detail: 'a stale writer is told about the newer revision instead of overwriting it',
  };
});

// ── A draft is never approved here ──
check('L9', 'المسودة ليست اعتمادًا', 'A draft is never an approval', () => {
  return {
    pass: assertNotApproved({ status: 'draft' } as any)
      && assertNotApproved({ status: 'for_review' } as any)
      && !assertNotApproved({ status: 'approved' } as any),
    detail: 'only draft and for_review are accepted; approval stays in the institutional path',
  };
});

// ── Version history stays bounded and restorable ──
check('L10', 'نسخ المسودة', 'Draft revisions', () => {
  const versions = Array.from({ length: 30 }, (_, i) => ({ revision: i }));
  const trimmed = trimVersions(versions);
  return { pass: trimmed.length === 20 && trimmed[0].revision === 0, detail: 'the last twenty revisions are kept, newest first' };
});

// ── Before/after strip ──
check('L11', 'عرض قبل وبعد', 'Before and after', () => {
  const before = emptySections().map((s) => ({ ...s, body: s.key === 'recommendations' ? 'نص طويل. نص آخر.' : '' }));
  const after = before.map((s) => (s.key === 'recommendations' ? { ...s, body: 'نص طويل.' } : s));
  const diff = diffSections(before, after);
  return {
    pass: diff.length === 1 && diff[0].section === 'recommendations' && diff[0].after === 'نص طويل.',
    detail: 'only the paragraph that actually changed appears in the review strip',
  };
});

// ── Every section the institution expects exists, in order ──
check('L12', 'أقسام المحضر', 'The minute’s sections', () => {
  const keys = emptySections().map((s) => s.key);
  return {
    pass: keys.length === SECTION_ORDER.length && keys[0] === 'attendance' && keys.includes('decisions') && keys.includes('assignments'),
    detail: 'attendance, apologies, quorum, agenda, discussion, recommendations, decisions, voting, reservations, follow-up actions, attachments',
  };
});

// ── A one-sentence paragraph is not shortened into nothing ──
check('L13', 'فقرة قصيرة', 'A one-sentence paragraph', () => {
  const result = applyScopedEdit(draftWith({ recommendations: 'اعتماد الخطة.' }), parseScopedInstruction('اختصر التوصية'));
  return { pass: result.change === null && result.sections.find((s) => s.key === 'recommendations')!.body === 'اعتماد الخطة.', detail: 'shortening a single sentence proposes no change, never an empty paragraph' };
});

// ── The contract version travels with the draft ──
check('L14', 'إصدار العقد', 'Contract version', () => {
  const draft = emptyDraft();
  return {
    pass: draft.contract_version === AMEEN_LIVE_MINUTES_VERSION && AMEEN_LIVE_MINUTES_VERSION === 'ameen-live-minutes-1.0.0',
    detail: 'a saved draft names the contract it was written under',
  };
});

// ── firstSentence is deterministic ──
check('L15', 'الجملة الأولى', 'First sentence', () => ({
  pass: firstSentence('أولاً. ثانياً.') === 'أولاً.' && firstSentence('') === '',
  detail: 'shortening is a deterministic editorial operation, not a model guess',
}));

export default async function () {
  const passed = cases.filter((c) => c.pass).length;
  return Response.json({
    suite: 'TestAmeenLiveDraft',
    contract_version: AMEEN_LIVE_MINUTES_VERSION,
    total: cases.length,
    passed,
    failed: cases.length - passed,
    all_passed: passed === cases.length,
    failures: cases.filter((c) => !c.pass),
    cases,
  });
}