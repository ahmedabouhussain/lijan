import React from "react";
import { SUMMARY_INDICATORS } from "@/lib/docs/releaseLabels";

// Only counts recorded on the release are shown here. Quality claims live in the
// evidence-driven quality panel, never as fixed values.
export default function DocumentationSummary({ release, isAr }) {
  if (!release) return null;

  return (
    <section className="raqeem-card p-5">
      <h2 className="mb-4 text-sm font-semibold text-foreground">
        {isAr ? "ملخص الحزمة" : "Package Summary"}
      </h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {SUMMARY_INDICATORS.map((indicator) => (
          <div key={indicator.key} className="rounded-lg border border-border bg-secondary/30 px-3 py-2.5">
            <div className="text-[11px] leading-tight text-muted-foreground">
              {isAr ? indicator.ar : indicator.en}
            </div>
            <div className="mt-1.5 font-heading text-lg font-bold tabular-nums text-foreground">
              {release[indicator.key] ?? "—"}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}