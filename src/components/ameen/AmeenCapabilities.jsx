import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays, Gavel, ListChecks, FileText, FilePlus2,
  BarChart3, ShieldCheck, Archive, Sun,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { cn } from "@/lib/utils";

// Capability discovery — what «أمين» can actually do, in this reader's own committee scope.
// Every card opens a surface that exists; nothing here is decorative.
const GROUPS = [
  { key: "meetings", to: "/meetings", icon: CalendarDays,
    ar: "الاجتماعات", en: "Meetings",
    descAr: "حضّرني للاجتماع، لخّص الحزمة، راجع الجدول والنصاب.",
    descEn: "Prepare me for the meeting, summarise the pack, review agenda and quorum." },
  { key: "decisions", to: "/decisions", icon: Gavel,
    ar: "القرارات والمذكرات", en: "Decisions & memos",
    descAr: "ابحث عن قرار سابق، اشرحه، أو تتبّع تاريخه.",
    descEn: "Find a previous decision, explain it, or trace its history." },
  { key: "actions", to: "/actions", icon: ListChecks,
    ar: "المتابعات والتنفيذ", en: "Follow-up & execution",
    descAr: "المتأخرات، بلا مسؤول، بلا موعد، وبانتظار تحديث.",
    descEn: "Overdue items, missing owners, missing deadlines, stale updates." },
  { key: "documents", to: "/documents", icon: FileText,
    ar: "المستندات", en: "Documents",
    descAr: "لخّص مستندًا، استخرج منه، أو قارن إصداراته.",
    descEn: "Summarise a document, extract from it, or compare versions." },
  { key: "reports", to: "/reports", icon: BarChart3,
    ar: "التقارير", en: "Reports",
    descAr: "ملخصات تنفيذية وتقارير جاهزة للتصدير.",
    descEn: "Executive summaries and reports ready to export." },
  { key: "governance", to: "/mandate", icon: ShieldCheck,
    ar: "الحوكمة", en: "Governance",
    descAr: "صلاحيتي، القواعد، التفويض، والتنحي.",
    descEn: "My mandate, the rules, delegations and recusals." },
  { key: "formation", to: "/formation", icon: FilePlus2,
    ar: "التشكيل والتعديلات", en: "Formation & amendments",
    descAr: "سند التشكيل، الأعضاء والأدوار، والمدة.",
    descEn: "The formation instrument, members and roles, and term." },
  { key: "memory", to: "/memory", icon: Archive,
    ar: "الذاكرة المؤسسية", en: "Institutional memory",
    descAr: "قرارات مشابهة، وما تغيّر عبر الاجتماعات.",
    descEn: "Similar decisions, and what changed across meetings." },
  { key: "today", to: "", icon: Sun,
    ar: "يومي في لِجان", en: "My day in LIJAN",
    descAr: "ما يحتاج انتباهي الآن، وما هو مستحق اليوم.",
    descEn: "What needs my attention now, and what is due today." },
];

export default function AmeenCapabilities({ baseHref, className }) {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const [all, setAll] = useState(false);
  if (!baseHref) return null;

  const shown = all ? GROUPS : GROUPS.slice(0, 6);

  return (
    <section className={cn("space-y-2.5", className)} dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="ui-section text-foreground">
          {t("ماذا يستطيع أمين أن يفعل؟", "What can AMEEN help you accomplish?")}
        </h3>
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="text-xs text-primary hover:underline shrink-0"
        >
          {all
            ? t("أقل", "Show less")
            : t("استعرض جميع الخصائص", "Show all capabilities")}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {shown.map((g) => {
          const Icon = g.icon;
          return (
            <button
              key={g.key}
              type="button"
              onClick={() => navigate(`${baseHref}${g.to}`)}
              className="raqeem-card-interactive p-3 text-start flex items-start gap-2.5"
            >
              <span className="w-8 h-8 rounded-control bg-primary/8 text-primary flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-foreground">{t(g.ar, g.en)}</span>
                <span className="block text-[11px] text-muted-foreground leading-relaxed mt-0.5">
                  {t(g.descAr, g.descEn)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}