import React, { useCallback, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/LanguageContext";
import { sourceBadge, withDisclosure } from "@/lib/ameenResponseContract";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  History,
  Loader2,
  Pencil,
  RotateCcw,
  Save,
  X,
} from "lucide-react";

/**
 * LiveMinutesWorkspace — the live minutes paper beside the conversation.
 *
 * The draft fills only from sources: a section with no source stays «قيد التأكيد» and says what is
 * missing. An interruption edits ONE named paragraph and shows before/after; nothing is written
 * until the secretariat accepts it. Approval, signing, issuing and sending stay in their own
 * institutional path — this paper is a draft and says so.
 */
const STATE_STYLE = {
  confirmed: "bg-state-success-surface text-state-success-ink",
  assistant: "bg-state-progress-surface text-state-progress-ink",
  user: "bg-state-ceremonial-surface text-state-ceremonial-ink",
  pending: "bg-state-neutral-surface text-state-neutral-ink",
};

const STATE_LABEL = {
  confirmed: { ar: "من السجل", en: "From the record" },
  assistant: { ar: "صياغة أمين", en: "Ameen's wording" },
  user: { ar: "تحريرك", en: "Your edit" },
  pending: { ar: "قيد التأكيد", en: "Pending" },
};

export default function LiveMinutesWorkspace({
  committeeId,
  committeeName,
  meetingId = null,
  isDemo = false,
  onClose,
  onRead = null,
}) {
  const { t, lang } = useLanguage();
  const [meetings, setMeetings] = useState([]);
  const [activeMeeting, setActiveMeeting] = useState(meetingId);
  const [draft, setDraft] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [change, setChange] = useState(null);
  const [command, setCommand] = useState("");
  const [editing, setEditing] = useState(null);
  const [showVersions, setShowVersions] = useState(false);
  const [insight, setInsight] = useState(null);

  const title = useCallback(
    (key) => {
      const map = {
        attendance: ["الحضور", "Attendance"],
        apologies: ["الاعتذارات", "Apologies"],
        quorum: ["النصاب", "Quorum"],
        agenda: ["البنود", "Agenda"],
        discussion: ["خلاصة المناقشات", "Discussion"],
        recommendations: ["التوصيات", "Recommendations"],
        decisions: ["القرارات", "Decisions"],
        voting: ["التصويت", "Voting"],
        reservations: ["التحفظات", "Reservations"],
        assignments: ["التكليفات", "Follow-up actions"],
        attachments: ["المرفقات", "Attachments"],
      };
      const pair = map[key] || [key, key];
      return t(pair[0], pair[1]);
    },
    [t]
  );

  useEffect(() => {
    if (!committeeId) return;
    base44.entities.Meeting
      .filter({ committee_id: committeeId }, { sort: "-date", limit: 20 })
      .then((page) => {
        const rows = Array.isArray(page) ? page : page?.items || [];
        setMeetings(rows);
        if (!activeMeeting && rows[0]) setActiveMeeting(rows[0].id);
      })
      .catch(() => setMeetings([]));
  }, [committeeId, activeMeeting]);

  const load = useCallback(async () => {
    if (!committeeId || !activeMeeting) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke("AmeenMinutesDraft", {
        action: "load",
        committee_id: committeeId,
        meeting_id: activeMeeting,
      });
      const data = res?.data || {};
      setDraft(data.draft || null);
      setSections(data.draft?.sections || []);
      setConflict(null);
    } catch (e) {
      setError(t("تعذّر فتح المسودة. أعد المحاولة.", "The draft could not be opened. Please retry."));
    } finally {
      setLoading(false);
    }
  }, [committeeId, activeMeeting, t]);

  useEffect(() => {
    load();
  }, [load]);

  const propose = async (text) => {
    if (!text.trim()) return;
    setError(null);
    try {
      const res = await base44.functions.invoke("AmeenMinutesDraft", {
        action: "propose",
        committee_id: committeeId,
        meeting_id: activeMeeting,
        command: text,
      });
      const data = res?.data || {};
      if (data.stopped) {
        setChange(null);
        setCommand("");
        return;
      }
      setSections(data.sections || sections);
      setChange(data.change || null);
      setCommand("");
      if (!data.change) {
        setError(t("لم يتغيّر نص. حدّد الفقرة صراحةً، مثل «اختصر التوصية الثانية».", "Nothing changed. Name the paragraph, e.g. “shorten the second recommendation”."));
      }
    } catch {
      setError(t("تعذّر تنفيذ التعديل.", "The edit could not be applied."));
    }
  };

  const save = async (nextSections = sections) => {
    setSaving(true);
    setError(null);
    try {
      const res = await base44.functions.invoke("AmeenMinutesDraft", {
        action: "save",
        committee_id: committeeId,
        meeting_id: activeMeeting,
        sections: nextSections,
        base_revision: draft?.revision || 0,
        language: draft?.language || lang,
        status: "for_review",
        note: draft?.note || null,
      });
      const data = res?.data || {};
      setDraft(data.draft || draft);
      setSections(data.draft?.sections || nextSections);
      setChange(null);
      setConflict(null);
    } catch (e) {
      const body = e?.response?.data || e?.data || {};
      if (body?.code === "revision_conflict" || e?.response?.status === 409) {
        setConflict({ ...body, message: t(body.message_ar, body.message_en) });
        if (body.draft) setDraft(body.draft);
      } else {
        setError(t("تعذّر حفظ المسودة.", "The draft could not be saved."));
      }
    } finally {
      setSaving(false);
    }
  };

  const restore = async (revision) => {
    try {
      const res = await base44.functions.invoke("AmeenMinutesDraft", {
        action: "restore",
        committee_id: committeeId,
        meeting_id: activeMeeting,
        version_revision: revision,
      });
      const data = res?.data || {};
      if (data.sections) {
        setSections(data.sections);
        setChange(null);
        setShowVersions(false);
      }
    } catch {
      setError(t("تعذّر استعادة النسخة.", "The revision could not be restored."));
    }
  };

  // «ماذا ينقص؟» — the gaps named, never filled by guessing.
  const showMissing = () => {
    const gaps = sections.filter((s) => s.state === "pending" || !String(s.body || "").trim());
    setInsight(
      gaps.length
        ? `${t("ينقص:", "Missing:")} ${gaps.map((s) => title(s.key)).join(" · ")}`
        : t("كل الأقسام لها مصدر مسجّل.", "Every section has a recorded source.")
    );
  };

  // «قارن بالمحضر السابق» — the previous minute of this committee, named as it stands.
  const comparePrevious = async () => {
    try {
      const page = await base44.entities.MeetingMinutes.filter(
        { committee_id: committeeId },
        { sort: "-created_date", limit: 1 }
      );
      const rows = Array.isArray(page) ? page : page?.items || [];
      const prev = rows[0];
      if (!prev) {
        setInsight(t("لا يوجد محضر سابق لهذه اللجنة.", "This committee has no previous minutes."));
        return;
      }
      const label =
        prev.minutes_number ||
        prev.title_ar ||
        prev.title ||
        t("محضر سابق", "Previous minutes");
      const when = prev.approved_date || prev.issued_date || prev.created_date;
      setInsight(
        `${t("المحضر السابق", "Previous minutes")}: ${label}${
          when ? ` · ${new Date(when).toLocaleDateString(lang === "ar" ? "ar-QA" : "en-GB")}` : ""
        } · ${t("الحالة", "Status")}: ${prev.status || t("غير مسجّلة", "not recorded")}`
      );
    } catch {
      setInsight(t("تعذّر الوصول إلى المحضر السابق.", "The previous minutes could not be reached."));
    }
  };

  // «استخرج المتابعات» — the follow-up actions leave the paper only with their disclosure.
  const extractFollowUps = async () => {
    const body = sections.find((s) => s.key === "assignments")?.body || "";
    if (!body.trim()) {
      setInsight(t("لا تكليفات مسجّلة على هذا الاجتماع.", "No follow-up actions are recorded for this meeting."));
      return;
    }
    try {
      await navigator.clipboard.writeText(withDisclosure(body, lang, isDemo ? "explore" : "operational"));
      setInsight(t("نُسخت التكليفات مع إفصاح المصدر.", "Follow-up actions copied with their source disclosure."));
    } catch {
      setInsight(body);
    }
  };

  const versions = useMemo(() => {
    try {
      return JSON.parse(draft?.versions || "[]");
    } catch {
      return [];
    }
  }, [draft]);

  const meeting = meetings.find((m) => m.id === activeMeeting) || null;
  const date = meeting?.date ? new Date(meeting.date).toLocaleDateString(lang === "ar" ? "ar-QA" : "en-GB") : null;

  return (
    <div className="fixed inset-0 z-[70] flex items-stretch justify-end bg-foreground/30 backdrop-blur-sm">
      <section
        dir={lang === "ar" ? "rtl" : "ltr"}
        className="w-full sm:max-w-[560px] h-full overflow-y-auto bg-background border-s border-border shadow-overlay"
        aria-label={t("مسودة المحضر", "Draft minutes")}
      >
        <header className="sticky top-0 z-10 bg-card border-b border-border px-4 py-3 flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 className="ui-title text-base truncate">
              {t("مسودة محضر الاجتماع", "Draft meeting minutes")}
            </h2>
            <p className="text-[11px] text-muted-foreground truncate">
              {[committeeName, meeting?.title_ar || meeting?.title, date].filter(Boolean).join(" · ")}
            </p>
          </div>
          {isDemo && (
            <span className="shrink-0 rounded-full bg-accent/15 text-accent px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap">
              {sourceBadge("explore", lang)}
            </span>
          )}
          <button
            onClick={onClose}
            aria-label={t("إغلاق المسودة", "Close the draft")}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-4 space-y-3">
          {meetings.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="live-minutes-meeting" className="text-xs text-muted-foreground shrink-0">
                {t("الاجتماع", "Meeting")}
              </label>
              <select
                id="live-minutes-meeting"
                value={activeMeeting || ""}
                onChange={(e) => {
                  setActiveMeeting(e.target.value);
                  setChange(null);
                }}
                className="h-8 flex-1 min-w-0 rounded-lg border border-input bg-card px-2 text-xs"
              >
                {meetings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title_ar || m.title || m.id}
                  </option>
                ))}
              </select>
            </div>
          )}

          {conflict && (
            <div className="rounded-lg border border-state-warning-ink/30 bg-state-warning-surface px-3 py-2 text-xs text-state-warning-ink">
              {conflict.message || t("حُفظت نسخة أحدث من هذا المحضر.", "A newer revision of this draft exists.")}
            </div>
          )}

          {change && (
            <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 space-y-2">
              <p className="text-xs font-semibold text-foreground">
                {t("قبل التعديل", "Before")}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {change.before}
              </p>
              <p className="text-xs font-semibold text-foreground">{t("بعد التعديل", "After")}</p>
              <p className="text-xs text-foreground leading-relaxed whitespace-pre-wrap">{change.after}</p>
              <div className="flex items-center gap-2 pt-1">
                <Button size="sm" onClick={() => save(sections)} disabled={saving}>
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  {t("قبول", "Accept")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setChange(null);
                    load();
                  }}
                >
                  {t("رفض", "Reject")}
                </Button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground py-6">
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("جارٍ فتح المسودة…", "Opening the draft…")}
            </div>
          ) : !activeMeeting ? (
            <p className="text-xs text-muted-foreground">
              {t("لا يوجد اجتماع لهذه اللجنة بعد. أنشئ اجتماعًا أولًا.", "This committee has no meeting yet. Create one first.")}
            </p>
          ) : (
            <ol className="space-y-2">
              {sections.map((section) => (
                <li key={section.key} className="raqeem-card p-3">
                  <div className="flex items-center gap-2">
                    <h3 className="ui-section text-sm flex-1 min-w-0 truncate">{title(section.key)}</h3>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap",
                        STATE_STYLE[section.state] || STATE_STYLE.pending
                      )}
                    >
                      {t(STATE_LABEL[section.state]?.ar, STATE_LABEL[section.state]?.en)}
                    </span>
                  </div>

                  {editing === section.key ? (
                    <div className="mt-2 space-y-2">
                      <textarea
                        value={section.body}
                        onChange={(e) =>
                          setSections((list) =>
                            list.map((s) => (s.key === section.key ? { ...s, body: e.target.value } : s))
                          )
                        }
                        rows={5}
                        className="w-full rounded-lg border border-input bg-card p-2 text-xs leading-relaxed"
                        aria-label={title(section.key)}
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            setSections((list) =>
                              list.map((s) => (s.key === section.key ? { ...s, state: "user" } : s))
                            );
                            setEditing(null);
                          }}
                        >
                          {t("تم", "Done")}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditing(null)}>
                          {t("إلغاء", "Cancel")}
                        </Button>
                      </div>
                    </div>
                  ) : section.state === "pending" ? (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {t("لم يتوفر مصدر هذه الفقرة بعد، وسيُطلب عند الحاجة.", "No source for this paragraph yet; it will be requested when needed.")}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-foreground leading-relaxed whitespace-pre-wrap">{section.body}</p>
                  )}

                  {section.refs?.length > 0 && (
                    <p className="mt-1.5 text-[10px] text-muted-foreground truncate">
                      {t("المصدر", "Source")}: {section.refs.join(" · ")}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {onRead && section.body && (
                      <button
                        onClick={() => onRead(section.body)}
                        className="text-[11px] px-2 py-0.5 rounded-full border border-border hover:border-primary/40 hover:bg-primary/5"
                      >
                        {t("اقرأ هذه الفقرة", "Read this paragraph")}
                      </button>
                    )}
                    <button
                      onClick={() => setEditing(section.key)}
                      className="text-[11px] px-2 py-0.5 rounded-full border border-border hover:border-primary/40 hover:bg-primary/5 inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      {t("تحرير", "Edit")}
                    </button>
                    <button
                      onClick={() => propose(`${t("اختصر", "shorten")} ${title(section.key)}`)}
                      className="text-[11px] px-2 py-0.5 rounded-full border border-border hover:border-primary/40 hover:bg-primary/5"
                    >
                      {t("اختصر", "Shorten")}
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {error && <p className="text-xs text-state-danger-ink">{error}</p>}

          {versions.length > 0 && (
            <div className="pt-1">
              <button
                onClick={() => setShowVersions((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                aria-expanded={showVersions}
              >
                <History className="w-3.5 h-3.5" />
                {t("نسخ المسودة", "Draft revisions")}
                <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", showVersions && "rotate-180")} />
              </button>
              {showVersions && (
                <ul className="mt-2 space-y-1">
                  {versions.map((v) => (
                    <li key={v.revision} className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="flex-1 truncate">
                        #{v.revision} · {v.at ? new Date(v.at).toLocaleString(lang === "ar" ? "ar-QA" : "en-GB") : ""}
                      </span>
                      <button
                        onClick={() => restore(v.revision)}
                        className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 hover:border-primary/40"
                      >
                        <RotateCcw className="w-3 h-3" />
                        {t("استعادة", "Restore")}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <footer className="sticky bottom-0 bg-card border-t border-border px-4 py-3 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={showMissing}
              className="text-[11px] px-2 py-0.5 rounded-full border border-border hover:border-primary/40 hover:bg-primary/5"
            >
              {t("ماذا ينقص؟", "What is missing?")}
            </button>
            <button
              onClick={comparePrevious}
              className="text-[11px] px-2 py-0.5 rounded-full border border-border hover:border-primary/40 hover:bg-primary/5"
            >
              {t("قارن بالمحضر السابق", "Compare with the previous minutes")}
            </button>
            <button
              onClick={extractFollowUps}
              className="text-[11px] px-2 py-0.5 rounded-full border border-border hover:border-primary/40 hover:bg-primary/5"
            >
              {t("استخرج المتابعات", "Extract follow-ups")}
            </button>
          </div>
          {insight && (
            <p className="text-[11px] text-muted-foreground leading-relaxed">{insight}</p>
          )}
          <div className="flex items-center gap-2">
            <Input
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") propose(command);
              }}
              placeholder={t("قف، اختصر التوصية الثانية…", "Stop, shorten the second recommendation…")}
              className="h-8 text-xs"
              aria-label={t("أمر تحرير محدد", "A scoped edit instruction")}
            />
            <Button size="sm" variant="outline" onClick={() => propose(command)} aria-label={t("نفّذ التعديل", "Apply the edit")}>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
            <Button size="sm" onClick={() => save(sections)} disabled={saving || !sections.length}>
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {t("حفظ", "Save")}
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {t(
              "مسودة للمراجعة — لا تُعد محضرًا معتمدًا. الاعتماد والتوقيع والإصدار في مسارها البشري.",
              "Draft for review — not an approved minute. Approval, signature and issuance stay in their human path."
            )}
          </p>
        </footer>
      </section>
    </div>
  );
}