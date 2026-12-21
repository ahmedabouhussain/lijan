import React from "react";
import { Button } from "@/components/ui/button";
import { PILOT_FIELDS } from "./pilotDraftFields";

export default function PilotDraftPreview({ draft, isAr, t, onClose }) {
  return (
    <div className="raqeem-card p-4 space-y-3" role="region" aria-label={t("معاينة المسودة", "Draft preview")}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{t("معاينة مسودة التجربة المؤسسية", "Institutional pilot draft preview")}</p>
        <Button variant="outline" size="sm" onClick={onClose}>{t("إغلاق", "Close")}</Button>
      </div>
      <p className="rounded-md bg-state-warning-surface px-3 py-2 text-xs leading-relaxed text-state-warning-ink">
        {t(
          "هذه المعاينة مؤقتة في هذه الصفحة فقط: لم تُحفظ ولم تُرسل ولم تُعتمد، ولا يوجد تصدير. تختفي المدخلات عند مغادرة الصفحة أو تحديثها.",
          "This preview is temporary and lives on this page only: nothing is saved, submitted or approved, and there is no export. Inputs disappear when you leave or refresh the page."
        )}
      </p>
      <dl className="grid gap-2 md:grid-cols-2">
        {PILOT_FIELDS.map((f) => (
          <div key={f.key} className="rounded-lg border border-border p-2.5">
            <dt className="text-[11px] text-muted-foreground">{isAr ? f.ar : f.en}</dt>
            <dd className="mt-0.5 whitespace-pre-wrap text-sm">
              {draft[f.key]?.trim() || <span className="text-muted-foreground">{t("غير محدد", "Not specified")}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}