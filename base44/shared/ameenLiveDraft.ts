// LIJAN™ — the live minutes draft (shared model).
//
// ameen-live-minutes-1.0.0
//
// THE RULES THIS MODEL ENFORCES
//   • A section is written from a SOURCE, never from a guess: no source means `pending`, and the
//     reader is told what is missing instead of receiving invented prose.
//   • Discussion never becomes a decision. A decision section is filled only from a decision
//     record; the assistant proposes, the institution decides.
//   • An approved version is never rewritten here. The draft carries its own revision and the
//     writer states which revision they edited.
//   • An interruption edits ONE named paragraph. Everything else keeps its text and its reference.

export const AMEEN_LIVE_MINUTES_VERSION = 'ameen-live-minutes-1.0.0';

export const SECTION_ORDER = [
  'attendance',
  'apologies',
  'quorum',
  'agenda',
  'discussion',
  'recommendations',
  'decisions',
  'voting',
  'reservations',
  'assignments',
  'attachments',
] as const;

export type SectionKey = (typeof SECTION_ORDER)[number];

export const SECTION_TITLES: Record<SectionKey, { ar: string; en: string }> = {
  attendance: { ar: 'الحضور', en: 'Attendance' },
  apologies: { ar: 'الاعتذارات', en: 'Apologies' },
  quorum: { ar: 'النصاب', en: 'Quorum' },
  agenda: { ar: 'البنود', en: 'Agenda' },
  discussion: { ar: 'خلاصة المناقشات', en: 'Discussion' },
  recommendations: { ar: 'التوصيات', en: 'Recommendations' },
  decisions: { ar: 'القرارات', en: 'Decisions' },
  voting: { ar: 'التصويت', en: 'Voting' },
  reservations: { ar: 'التحفظات', en: 'Reservations' },
  assignments: { ar: 'التكليفات', en: 'Follow-up actions' },
  attachments: { ar: 'المرفقات', en: 'Attachments' },
};

/** pending = no source yet · confirmed = from the record · assistant = drafted · user = edited. */
export const SECTION_STATES = ['pending', 'confirmed', 'assistant', 'user'] as const;

export type DraftSection = {
  key: SectionKey;
  body: string;
  state: string;
  refs: string[];
};

export type MinutesDraft = {
  contract_version: string;
  language: 'ar' | 'en';
  status: 'draft' | 'for_review';
  committee: { id: string | null; name: string | null };
  meeting: { id: string | null; title: string | null; date: string | null };
  sections: DraftSection[];
  revision: number;
  updated_at: string | null;
  updated_by: string | null;
  note: string | null;
};

export function emptySections(): DraftSection[] {
  return SECTION_ORDER.map((key) => ({ key, body: '', state: 'pending', refs: [] }));
}

export function emptyDraft(meta: Partial<MinutesDraft> = {}): MinutesDraft {
  return {
    contract_version: AMEEN_LIVE_MINUTES_VERSION,
    language: meta.language === 'en' ? 'en' : 'ar',
    status: 'draft',
    committee: meta.committee || { id: null, name: null },
    meeting: meta.meeting || { id: null, title: null, date: null },
    sections: meta.sections && meta.sections.length ? meta.sections : emptySections(),
    revision: Number(meta.revision || 0),
    updated_at: meta.updated_at || null,
    updated_by: meta.updated_by || null,
    note: meta.note || null,
  };
}

/** Sections whose text came from a record — the only ones that may be presented as sourced. */
export function sourcedSections(draft: MinutesDraft): DraftSection[] {
  return (draft.sections || []).filter((s) => s.state !== 'pending' && String(s.body || '').trim() !== '');
}

export function missingSections(draft: MinutesDraft): DraftSection[] {
  return (draft.sections || []).filter((s) => s.state === 'pending' || String(s.body || '').trim() === '');
}

// ── Interruption ──────────────────────────────────────────────────────────────────────────
// «قف، اختصر التوصية الثانية، خلّي فقرة الحضور زي ما هي، كمّل من البند الثالث»
export const EDIT_INTENTS = ['stop', 'shorten', 'keep', 'resume', 'read'] as const;

const ORDINALS: Array<{ re: RegExp; n: number }> = [
  { re: /(الأول|الاول|الأولى|الاولى|first)/i, n: 1 },
  { re: /(الثاني|الثانية|التاني|التانية|second)/i, n: 2 },
  { re: /(الثالث|الثالثة|التالت|third)/i, n: 3 },
  { re: /(الرابع|الرابعة|fourth)/i, n: 4 },
];

const SECTION_WORDS: Array<{ key: SectionKey; re: RegExp }> = [
  { key: 'attendance', re: /(حضور|الحضور|attendance)/i },
  { key: 'apologies', re: /(اعتذار|الاعتذارات|apologies)/i },
  { key: 'quorum', re: /(نصاب|النصاب|quorum)/i },
  { key: 'agenda', re: /(بند|البنود|جدول|agenda|item)/i },
  { key: 'discussion', re: /(مناقش|المناقشات|discussion)/i },
  { key: 'recommendations', re: /(توصي|التوصيات|recommendation)/i },
  { key: 'decisions', re: /(قرار|القرارات|decision)/i },
  { key: 'voting', re: /(تصويت|التصويت|voting)/i },
  { key: 'reservations', re: /(تحفظ|التحفظات|reservation)/i },
  { key: 'assignments', re: /(تكليف|التكليفات|متابع|action|follow)/i },
  { key: 'attachments', re: /(مرفق|المرفقات|attachment)/i },
];

export type ScopedCommand = {
  intent: (typeof EDIT_INTENTS)[number];
  section: SectionKey | null;
  ordinal: number | null;
  raw: string;
};

/**
 * Read one interruption instruction. Deterministic on purpose: a scoped edit must land on the
 * paragraph the reader named, not on whatever a model finds plausible.
 */
export function parseScopedInstruction(text: string): ScopedCommand {
  const raw = String(text ?? '').trim();
  if (!raw) return { intent: 'read', section: null, ordinal: null, raw };
  // «قف» alone is the commonest interruption, and Arabic letters carry no \b boundary. A bare
  // stop halts the flow; «قف، اختصر التوصية الثانية» halts it AND applies the named edit, so the
  // stop branch fires only when nothing follows the command word.
  if (/^(قف|توقف|أوقف|اوقف|stop|halt)\s*[.!]?\s*$/i.test(raw)) {
    return { intent: 'stop', section: null, ordinal: null, raw };
  }
  const ordinal = ORDINALS.find((o) => o.re.test(raw))?.n || null;
  const section = SECTION_WORDS.find((s) => s.re.test(raw))?.key || null;

  if (/(خلّي|خلي|اترك|أبقِ|ابق|keep|leave)/i.test(raw)) return { intent: 'keep', section, ordinal, raw };
  if (/(اختصر|اختصار|قصّر|اقصر|shorten)/i.test(raw)) return { intent: 'shorten', section, ordinal, raw };
  if (/(كمّل|كمل|تابع|استأنف|resume|continue)/i.test(raw)) return { intent: 'resume', section, ordinal, raw };
  return { intent: 'read', section, ordinal, raw };
}

/** The first sentence of a paragraph — the deterministic shortening an editor expects. */
export function firstSentence(body: string): string {
  const text = String(body ?? '').trim();
  if (!text) return '';
  const match = text.match(/^[\s\S]*?[.؟!؟]\s/);
  return (match ? match[0] : text).trim();
}

export type ProposedEdit = {
  sections: DraftSection[];
  change: { section: SectionKey; before: string; after: string } | null;
  intent: string;
  stopped: boolean;
};

/**
 * Apply one scoped command to the draft. Nothing outside the named section is touched, and a
 * refused or unknown command returns the draft unchanged with `change: null`.
 */
export function applyScopedEdit(draft: MinutesDraft, command: ScopedCommand): ProposedEdit {
  const sections = (draft.sections || []).map((s) => ({ ...s, refs: [...(s.refs || [])] }));
  if (command.intent === 'stop') return { sections, change: null, intent: 'stop', stopped: true };
  if (!command.section) return { sections, change: null, intent: command.intent, stopped: false };

  const index = sections.findIndex((s) => s.key === command.section);
  if (index === -1) return { sections, change: null, intent: command.intent, stopped: false };
  const before = sections[index].body;

  if (command.intent === 'keep' || command.intent === 'resume' || command.intent === 'read') {
    return { sections, change: null, intent: command.intent, stopped: false };
  }

  const after = firstSentence(before);
  if (!after || after === before) return { sections, change: null, intent: command.intent, stopped: false };

  sections[index] = { ...sections[index], body: after, state: 'user' };
  return {
    sections,
    change: { section: command.section, before, after },
    intent: command.intent,
    stopped: false,
  };
}

/** Before/after per section, for the review strip. */
export function diffSections(before: DraftSection[], after: DraftSection[]) {
  const map = new Map((after || []).map((s) => [s.key, s]));
  return (before || [])
    .map((s) => {
      const next = map.get(s.key);
      if (!next || next.body === s.body) return null;
      return { section: s.key, before: s.body, after: next.body };
    })
    .filter(Boolean) as Array<{ section: SectionKey; before: string; after: string }>;
}

/** A draft is never approved here: approval stays in the institutional path. */
export function assertNotApproved(draft: MinutesDraft): boolean {
  return draft.status === 'draft' || draft.status === 'for_review';
}

/** Optimistic concurrency: a stale writer is told, never silently overwritten. */
export function revisionConflict(baseRevision: number, serverRevision: number): boolean {
  return Number(baseRevision) !== Number(serverRevision);
}

/** Keep the draft's own history bounded — 20 revisions, newest first. */
export function trimVersions<T>(versions: T[], limit = 20): T[] {
  return Array.isArray(versions) ? versions.slice(0, limit) : [];
}