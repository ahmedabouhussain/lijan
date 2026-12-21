import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, Copy } from "lucide-react";
import { readVerification, VERIFICATION_STATUS } from "@/lib/docs/releaseLabels";

const TONE = {
  success: "bg-state-success-surface text-state-success-ink",
  warning: "bg-state-warning-surface text-state-warning-ink",
  danger: "bg-state-danger-surface text-state-danger-ink",
  neutral: "bg-state-neutral-surface text-state-neutral-ink",
};

function EvidenceLine({ evidence, isAr }) {
  if (!evidence) return null;
  const parts = [
    evidence.method && `${isAr ? "الطريقة" : "Method"}: ${evidence.method}`,
    evidence.verified_on && `${isAr ? "التاريخ" : "Date"}: ${evidence.verified_on}`,
    evidence.file_count != null && `${isAr ? "الملفات" : "Files"}: ${evidence.file_count}`,
    evidence.evidence_ref && `${isAr ? "المرجع" : "Ref"}: ${evidence.evidence_ref}`,
    evidence.exception && `${isAr ? "استثناء" : "Exception"}: ${evidence.exception}`,
    evidence.reviewer && `${isAr ? "المراجع" : "Reviewer"}: ${evidence.reviewer}`,
  ].filter(Boolean);
  return <p className="mt-1 text-[11px] text-muted-foreground">{parts.join(" · ")}</p>;
}

export default function DocumentationQualityPanel({ release, isAr, t }) {
  const [copied, setCopied] = useState(false);
  const checksum = release?.sha256 || "";
  const indicators = readVerification(release);
  const anyVerified = indicators.some((i) => i.status !== "unverified");

  const copyChecksum = async () => {
    try {
      await navigator.clipboard.writeText(checksum);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="raqeem-card p-5">
        <h2 className="mb-1 text-sm font-semibold text-foreground">
          {isAr ? "حالة التحقق من الجودة" : "Quality Verification Status"}
        </h2>
        <p className="mb-4 text-[11px] leading-relaxed text-muted-foreground">
          {anyVerified
            ? t("الحالة أدناه مأخوذة من أدلة التحقق المسجلة لهذا الإصدار.", "Status below comes from the verification evidence recorded for this release.")
            : t("لا توجد أدلة تحقق مسجلة لهذا الإصدار، لذا تبقى جميع المؤشرات غير متحقق منها.", "No verification evidence is recorded for this release, so every indicator stays unverified.")}
        </p>
        <ul className="space-y-3">
          {indicators.map((item) => {
            const meta = VERIFICATION_STATUS[item.status];
            return (
              <li key={item.key} className="text-xs leading-relaxed">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-foreground">{isAr ? item.ar : item.en}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${TONE[meta.tone]}`}>
                    {isAr ? meta.ar : meta.en}
                  </span>
                </div>
                <EvidenceLine evidence={item.evidence} isAr={isAr} />
              </li>
            );
          })}
        </ul>
      </div>

      <div className="raqeem-card p-5 self-start">
        <h2 className="mb-3 text-sm font-semibold text-foreground">
          {isAr ? "بصمة الإصدار" : "Release Checksum"}
        </h2>
        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
          {isAr
            ? `تُستخدم هذه البصمة للتحقق من مطابقة النسخة المنزَّلة للإصدار ${release?.version || ""} المسجّل. وهي تثبت سلامة الملف المسلَّم لا جاهزية المنتج.`
            : `This checksum verifies that a downloaded copy matches recorded release ${release?.version || ""}. It proves file integrity, not product readiness.`}
        </p>
        <div className="flex items-center gap-2">
          <Input value={checksum} readOnly dir="ltr" aria-label={t("بصمة SHA-256", "SHA-256 checksum")} className="font-mono text-[11px]" />
          <Button type="button" variant="outline" size="sm" onClick={copyChecksum} className="gap-1.5 shrink-0">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? t("تم النسخ", "Copied") : t("نسخ", "Copy")}
          </Button>
        </div>
      </div>
    </section>
  );
}