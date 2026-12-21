import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import {
  AMEEN_LIVE_MINUTES_VERSION,
  SECTION_ORDER,
  emptySections,
  parseScopedInstruction,
  applyScopedEdit,
  revisionConflict,
  trimVersions,
  assertNotApproved,
  type MinutesDraft,
} from '../../shared/ameenLiveDraft.ts';

// AmeenMinutesDraft — the live minutes workspace's only write path.
//
// The draft is the SECRETARIAT'S working paper: «أمين» proposes, the secretariat edits, and the
// institution approves elsewhere. Nothing here can approve, issue, sign or send a minute, and a
// stale writer is told about the newer revision instead of overwriting it.
//
// actions: load · propose · save · restore

const fail = (code: string, status = 400, extra: Record<string, unknown> = {}) =>
  Response.json({ ok: false, code, ...extra }, { status });

const decode = (value: unknown, fallback: unknown) => {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

/** Sections are normalised to the contract's order — a stored draft never loses a section. */
function normalizeSections(input: unknown) {
  const list = Array.isArray(input) ? input : [];
  return SECTION_ORDER.map((key) => {
    const found = list.find((s: any) => s?.key === key) || {};
    return {
      key,
      body: typeof found.body === 'string' ? found.body : '',
      state: ['pending', 'confirmed', 'assistant', 'user'].includes(found.state) ? found.state : 'pending',
      refs: Array.isArray(found.refs) ? found.refs.filter((r: any) => typeof r === 'string').slice(0, 8) : [],
    };
  });
}

function toDraft(record: any, meta: { committee: any; meeting: any }): MinutesDraft {
  const sections = normalizeSections(decode(record?.sections, emptySections()));
  return {
    contract_version: record?.contract_version || AMEEN_LIVE_MINUTES_VERSION,
    language: record?.language === 'en' ? 'en' : 'ar',
    status: record?.status === 'for_review' ? 'for_review' : 'draft',
    committee: { id: record?.committee_id || meta.committee?.id || null, name: meta.committee?.name_ar || meta.committee?.name || null },
    meeting: {
      id: record?.meeting_id || meta.meeting?.id || null,
      title: meta.meeting?.title_ar || meta.meeting?.title || null,
      date: meta.meeting?.date || null,
    },
    sections,
    revision: Number(record?.revision || 0),
    updated_at: record?.updated_at || null,
    updated_by: record?.updated_by_name || null,
    note: record?.note || null,
  };
}

export default async function (req) {
  const base44 = createClientFromRequest(req);
  const sr = base44.asServiceRole;

  const user = await base44.auth.me().catch(() => null);
  if (!user) return fail('unauthenticated', 401);

  const body = await req.json().catch(() => ({}));
  const action = String(body?.action || 'load');
  const committeeId = typeof body?.committee_id === 'string' ? body.committee_id : '';
  const meetingId = typeof body?.meeting_id === 'string' ? body.meeting_id : '';
  if (!committeeId || !meetingId) return fail('scope_required', 400);

  const committee = await sr.entities.Committee.get(committeeId).catch(() => null);
  if (!committee) return fail('not_found', 404);

  // ── The seat is what authorises a draft, not the request body. An administrator may read a
  //    committee's working paper; a member only their own committee. ──
  const membership = user.role === 'admin'
    ? true
    : await sr.entities.CommitteeMembership
        .filter({ committee_id: committeeId, user_id: user.id }, { limit: 1 })
        .then((rows: any) => (Array.isArray(rows) ? rows.length > 0 : (rows?.items || []).length > 0))
        .catch(() => false);
  if (!membership) return fail('not_a_member', 403);

  const meeting = await sr.entities.Meeting.get(meetingId).catch(() => null);
  if (!meeting || meeting.committee_id !== committeeId) return fail('not_found', 404);

  const meta = { committee, meeting };
  const existing = await sr.entities.AmeenMinutesDraft
    .filter({ committee_id: committeeId, meeting_id: meetingId }, { sort: '-updated_date', limit: 1 })
    .then((rows: any) => (Array.isArray(rows) ? rows[0] : (rows?.items || [])[0]))
    .catch(() => null);

  /**
   * A section appears the moment its SOURCE exists — attendance from the attendance register,
   * quorum from the meeting's own requirement, agenda from the agenda items, decisions only from
   * decision records, follow-up actions from the actions assigned in the meeting. Everything else
   * stays «قيد التأكيد»: the paper is never filled from a guess.
   */
  async function hydrate(): Promise<ReturnType<typeof emptySections>> {
    const sections = normalizeSections(emptySections());
    const set = (key: string, body: string, refs: string[]) => {
      const index = sections.findIndex((s) => s.key === key);
      if (index === -1 || !body.trim()) return;
      sections[index] = { ...sections[index], body, state: 'confirmed', refs };
    };

    const [attendance, agenda, decisions, actions] = await Promise.all([
      sr.entities.Attendance.filter({ meeting_id: meetingId }, { limit: 200 }).catch(() => []),
      sr.entities.AgendaItem.filter({ meeting_id: meetingId }, { sort: 'sequence', limit: 100 }).catch(() => []),
      sr.entities.Decision.filter({ meeting_id: meetingId }, { limit: 100 }).catch(() => []),
      sr.entities.Action.filter({ meeting_id: meetingId }, { limit: 100 }).catch(() => []),
    ]);

    const rowsOf = (value: any) => (Array.isArray(value) ? value : value?.items || []);
    const att = rowsOf(attendance);
    const present = att.filter((a: any) => ['present', 'attended', 'proxy'].includes(String(a.attendance_status || '')));
    const apologies = att.filter((a: any) => String(a.attendance_status || '') === 'apology');
    if (att.length > 0) {
      set(
        'attendance',
        `${present.map((a: any) => a.member_name).filter(Boolean).join(' · ')}${apologies.length ? `\n${'اعتذر: '}${apologies.map((a: any) => a.member_name).filter(Boolean).join(' · ')}` : ''}`,
        [`attendance:${meetingId}`],
      );
      if (apologies.length) {
        set('apologies', apologies.map((a: any) => a.member_name).filter(Boolean).join(' · '), [`attendance:${meetingId}`]);
      }
      set(
        'quorum',
        `المطلوب ${Number(meeting.quorum_required || 0)} · الحاضر ${present.length}`,
        [`meeting:${meetingId}`],
      );
    }

    const items = rowsOf(agenda);
    if (items.length > 0) {
      set(
        'agenda',
        items.map((i: any) => `${i.sequence ?? ''}. ${i.title_ar || i.title || ''}`.trim()).filter(Boolean).join('\n'),
        items.map((i: any) => `agenda:${i.id}`),
      );
    }

    const decided = rowsOf(decisions);
    if (decided.length > 0) {
      set(
        'decisions',
        decided
          .map((d: any) => `${d.decision_number || d.id}${d.title_ar || d.title ? ` — ${d.title_ar || d.title}` : ''}`)
          .join('\n'),
        decided.map((d: any) => `decision:${d.id}`),
      );
    }

    const assigned = rowsOf(actions);
    if (assigned.length > 0) {
      set(
        'assignments',
        assigned
          .map((a: any) => `${a.title_ar || a.title || ''}${a.owner_name ? ` — ${a.owner_name}` : ''}${a.deadline ? ` — ${a.deadline}` : ''}`.trim())
          .filter(Boolean)
          .join('\n'),
        assigned.map((a: any) => `action:${a.id}`),
      );
    }

    return sections;
  }

  if (action === 'load') {
    if (existing) {
      return Response.json({ ok: true, draft: toDraft(existing, meta), exists: true });
    }
    const hydrated = await hydrate();
    return Response.json({
      ok: true,
      draft: { ...toDraft(null, meta), sections: hydrated },
      exists: false,
      // Nothing is written until the secretariat saves: the paper opens as a proposal.
      persisted: false,
    });
  }

  if (action === 'propose') {
    const command = parseScopedInstruction(String(body?.command || ''));
    const draft = toDraft(existing, meta);
    const result = applyScopedEdit(draft, command);
    return Response.json({
      ok: true,
      intent: result.intent,
      stopped: result.stopped,
      change: result.change,
      sections: result.sections,
      revision: draft.revision,
      // A proposal is never written: the reader accepts or rejects it.
      persisted: false,
    });
  }

  if (action === 'restore') {
    const versions = decode(existing?.versions, []) as any[];
    const target = versions.find((v) => Number(v?.revision) === Number(body?.version_revision));
    if (!target) return fail('version_not_found', 404);
    return Response.json({
      ok: true,
      sections: normalizeSections(decode(target.sections, emptySections())),
      revision: Number(existing?.revision || 0),
      restored_from: Number(target.revision),
      persisted: false,
    });
  }

  if (action === 'save') {
    const sections = normalizeSections(body?.sections);
    const status = body?.status === 'for_review' ? 'for_review' : 'draft';
    const language = body?.language === 'en' ? 'en' : 'ar';
    const note = typeof body?.note === 'string' ? body.note.slice(0, 500) : null;

    if (!assertNotApproved({ status } as MinutesDraft)) return fail('approval_not_permitted', 403);

    const baseRevision = Number(body?.base_revision || 0);
    const serverRevision = Number(existing?.revision || 0);
    if (existing && revisionConflict(baseRevision, serverRevision)) {
      return fail('revision_conflict', 409, {
        draft: toDraft(existing, meta),
        message_ar: 'حُفظت نسخة أحدث من هذا المحضر. راجع الفروق قبل الحفظ.',
        message_en: 'A newer revision of this draft was saved. Review the differences before saving.',
      });
    }

    const versions = trimVersions([
      {
        revision: serverRevision,
        at: existing?.updated_at || new Date().toISOString(),
        by: existing?.updated_by_name || null,
        sections: existing?.sections || JSON.stringify(emptySections()),
        note: existing?.note || null,
      },
      ...((decode(existing?.versions, []) as any[]) || []),
    ]);

    const payload = {
      organization_id: committee.organization_id || user.data?.active_org_id || null,
      committee_id: committeeId,
      meeting_id: meetingId,
      language,
      status,
      sections: JSON.stringify(sections),
      revision: serverRevision + 1,
      base_revision: baseRevision,
      versions: JSON.stringify(versions),
      note,
      updated_by_user_id: user.id,
      updated_by_name: user.full_name || user.email || null,
      contract_version: AMEEN_LIVE_MINUTES_VERSION,
    };

    const saved = existing
      ? await sr.entities.AmeenMinutesDraft.update(existing.id, payload)
      : await sr.entities.AmeenMinutesDraft.create(payload);

    return Response.json({ ok: true, draft: toDraft(saved, meta), revision: payload.revision });
  }

  return fail('unknown_action', 400);
}