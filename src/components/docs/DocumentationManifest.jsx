import React, { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Download, Loader2 } from "lucide-react";
import { CATEGORY_LABELS, CATEGORY_ORDER, CLASSIFICATION_LABELS, FORMAT_LABELS } from "@/lib/docs/releaseLabels";
import { BRAND, BRAND_LOGO_URL, CONNECTION_LOGO_URL } from "@/lib/brand";

/**
 * DocumentationManifest — the executive contents table of the pack.
 *
 * The library is read as cards; a pack is also read as a TABLE: what is inside, its identifier,
 * version, classification, owner and the formats actually held. Every cell is direction-aware, so
 * the Arabic edition prints as an Arabic table (right-aligned, Latin figures, tabular numbers).
 */
export default function DocumentationManifest({
  items,
  assets,
  isAr,
  t,
  release,
  onDownload,
  busy,
  edition,
}) {
  // Both editions present for a deliverable is a completeness fact, computed — never assumed.
  const editionsByDeliverable = useMemo(() => {
    const map = new Map();
    for (const asset of assets || []) {
      const entry = map.get(asset.deliverable_id) || new Set();
      entry.add(asset.language);
      map.set(asset.deliverable_id, entry);
    }
    return map;
  }, [assets]);

  const groups = useMemo(
    () =>
      CATEGORY_ORDER.map((key) => ({
        key,
        label: isAr ? CATEGORY_LABELS[key].ar : CATEGORY_LABELS[key].en,
        rows: (items || []).filter((item) => item.category === key),
      })).filter((group) => group.rows.length > 0),
    [items, isAr]
  );

  const totalFiles = (assets || []).length;

  return (
    <section className="docs-manifest raqeem-card overflow-hidden" aria-label={t("فهرس الحزمة", "Pack contents")}>
      {/* Print cover: the paper that leaves the screen carries the pack's identity — the two
          approved marks, the title in clear type, and the classification it is handled under. */}
      <div className="docs-cover hidden print:block">
        <div className="docs-cover-logos">
          <img
            src={BRAND_LOGO_URL}
            alt={isAr ? "شعار منصة لِجان™" : "LIJAN™ platform logo"}
            className="docs-cover-logo docs-cover-logo-lijan"
          />
          <span className="docs-cover-rule" aria-hidden="true" />
          <img
            src={CONNECTION_LOGO_URL}
            alt="CONNECTION™"
            className="docs-cover-logo docs-cover-logo-connection"
          />
        </div>

        <p className="docs-cover-eyebrow">
          {isAr ? BRAND.descriptorAr : BRAND.descriptorEn}
        </p>

        <h1 className="docs-cover-title">{isAr ? release?.title_ar : release?.title_en}</h1>

        <p className="docs-cover-company">
          {isAr ? BRAND.nameAr : BRAND.nameEn}
          {BRAND.trademark}
          <span className="docs-cover-dot" aria-hidden="true">·</span>
          {isAr ? BRAND.poweredByAr : BRAND.poweredBy}
        </p>

        <p className="docs-cover-meta">
          {isAr ? release?.release_badge_ar : release?.release_badge_en}
          <span className="docs-cover-dot" aria-hidden="true">·</span>
          {isAr ? `${(items || []).length} وثيقة` : `${(items || []).length} documents`}
          <span className="docs-cover-dot" aria-hidden="true">·</span>
          {isAr ? `${totalFiles} ملفًا` : `${totalFiles} files`}
          <span className="docs-cover-dot" aria-hidden="true">·</span>
          {isAr ? "نسختان: العربية والإنجليزية" : "Two editions: Arabic and English"}
        </p>

        <p className="docs-cover-classification">
          {isAr ? release?.classification_ar : release?.classification_en}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3" data-docs-chrome>
        <div>
          <h2 className="ui-section text-sm">{t("فهرس الحزمة التنفيذي", "Executive contents")}</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {t(
              `نسخة ${edition === "ar" ? "عربية" : "إنجليزية"} · ${(items || []).length} وثيقة · ${totalFiles} ملفًا`,
              `${edition === "ar" ? "Arabic" : "English"} edition · ${(items || []).length} documents · ${totalFiles} files`
            )}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <caption className="sr-only">
            {t("فهرس وثائق الحزمة", "Pack document index")}
          </caption>
          <thead>
            <tr className="border-b border-border bg-secondary/50 text-[11px] text-muted-foreground">
              <th scope="col" className="px-3 py-2 text-start font-semibold whitespace-nowrap">
                {t("المعرّف", "ID")}
              </th>
              <th scope="col" className="px-3 py-2 text-start font-semibold">
                {t("الوثيقة", "Document")}
              </th>
              <th scope="col" className="px-3 py-2 text-start font-semibold whitespace-nowrap">
                {t("الإصدار", "Version")}
              </th>
              <th scope="col" className="px-3 py-2 text-start font-semibold whitespace-nowrap">
                {t("التصنيف", "Classification")}
              </th>
              <th scope="col" className="px-3 py-2 text-start font-semibold whitespace-nowrap">
                {t("الصيغ", "Formats")}
              </th>
              <th scope="col" className="px-3 py-2 text-start font-semibold whitespace-nowrap">
                {t("النسختان", "Editions")}
              </th>
              <th scope="col" className="px-3 py-2 text-start font-semibold whitespace-nowrap print:hidden">
                {t("تنزيل", "Download")}
              </th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <React.Fragment key={group.key}>
                <tr className="docs-group-row border-y border-border bg-secondary/40">
                  <td colSpan={7} className="px-3 py-1.5 text-[11px] font-semibold text-foreground">
                    {group.label}
                    <span className="ms-2 font-normal text-muted-foreground tabular-nums">
                      {group.rows.length}
                    </span>
                  </td>
                </tr>
                {group.rows.map((item) => {
                  const formats = Array.from(new Set((item.files || []).map((f) => f.format))).filter(Boolean);
                  const editions = editionsByDeliverable.get(item.deliverable_id) || new Set();
                  const firstFile = (item.files || [])[0];
                  const busyState = firstFile ? busy?.[firstFile.asset_key] : null;
                  const classification = CLASSIFICATION_LABELS[item.classification];
                  return (
                    <tr key={item.deliverable_id} className="border-b border-border/60 last:border-0 align-top">
                      <td className="px-3 py-2 whitespace-nowrap font-mono text-[10px] text-muted-foreground" dir="ltr">
                        {item.deliverable_id}
                      </td>
                      <td className="px-3 py-2">
                        <p className="font-medium leading-snug text-foreground">
                          {isAr ? item.title_ar : item.title_en}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                          {isAr ? item.purpose_ar : item.purpose_en}
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          {t("المالك", "Owner")}: {item.owner}
                        </p>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap tabular-nums text-muted-foreground">{item.version}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {isAr ? classification?.ar : classification?.en}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          {formats.map((format) => (
                            <Badge key={format} variant="outline" className="text-[10px]">
                              {FORMAT_LABELS[format] || format.toUpperCase()}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap" dir="ltr">
                        <span className={editions.has("ar") ? "text-foreground" : "text-muted-foreground/50"}>AR</span>
                        <span className="mx-1 text-muted-foreground/40">·</span>
                        <span className={editions.has("en") ? "text-foreground" : "text-muted-foreground/50"}>EN</span>
                      </td>
                      <td className="px-3 py-2 print:hidden">
                        {firstFile && (
                          <button
                            type="button"
                            onClick={() => onDownload(firstFile)}
                            disabled={busyState === "loading"}
                            aria-label={t("تنزيل الوثيقة", "Download the document")}
                            className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] text-foreground hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {busyState === "loading" ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Download className="h-3 w-3" />
                            )}
                            {FORMAT_LABELS[firstFile.format] || t("ملف", "File")}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}