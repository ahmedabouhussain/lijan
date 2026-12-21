import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/LanguageContext";
import { PILOT_FIELDS, PILOT_PATHWAY } from "./pilotDraftFields";
import PilotDraftPreview from "./PilotDraftPreview";

export default function NationalAdoption() {
  const { lang, t } = useLanguage();
  const isAr = lang === "ar";
  const [draft, setDraft] = useState({});
  const [previewing, setPreviewing] = useState(false);

  const setField = (key, value) => setDraft((d) => ({ ...d, [key]: value }));

  return (
    <div className="space-y-5" dir={isAr ? "rtl" : "ltr"}>
      <h2 className="text-lg font-bold">
        {t("من لجنة واحدة إلى قدرة وطنية لإدارة اللجان", "From one committee to a national committee-management capability")}
      </h2>
      <p className="text-xs text-muted-foreground">
        {t("متاح للمؤسس أو مستخدمي العرض التنفيذي المصرح لهم فقط. المسار أدناه مقترح وليس التزامًا.", "Available to the founder or authorized executive-demonstration users only. The pathway below is a proposal, not a commitment.")}
      </p>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {PILOT_PATHWAY.map((p, i) => (
          <div key={p.en} className="raqeem-card p-3 text-center">
            <p className="text-xs text-muted-foreground">{i + 1}</p>
            <p className="mt-1 text-sm font-medium">{isAr ? p.ar : p.en}</p>
          </div>
        ))}
      </div>

      <div className="raqeem-card p-4 space-y-3">
        <p className="text-sm font-semibold">{t("تعريف التجربة المؤسسية (قابل للتعديل)", "Institutional pilot definition (editable)")}</p>
        <div className="grid gap-2 md:grid-cols-2">
          {PILOT_FIELDS.map((f) => {
            const label = isAr ? f.ar : f.en;
            return f.long ? (
              <Textarea key={f.key} className="md:col-span-2" rows={3} aria-label={label} placeholder={label} value={draft[f.key] || ""} onChange={(e) => setField(f.key, e.target.value)} />
            ) : (
              <Input key={f.key} aria-label={label} placeholder={label} value={draft[f.key] || ""} onChange={(e) => setField(f.key, e.target.value)} />
            );
          })}
        </div>
        <Button onClick={() => setPreviewing(true)}>
          {t("معاينة مسودة التجربة المؤسسية", "Preview Institutional Pilot Draft")}
        </Button>
      </div>

      {previewing && <PilotDraftPreview draft={draft} isAr={isAr} t={t} onClose={() => setPreviewing(false)} />}
    </div>
  );
}