import React, { useState } from "react";
import { AlertCircle, CheckCircle2, LayoutGrid, Loader2, Printer, Table2, X } from "lucide-react";
import useDocumentationPack from "@/hooks/useDocumentationPack";
import { usePageConfig } from "@/hooks/usePageConfig";
import DocumentationPackHero from "@/components/docs/DocumentationPackHero";
import DocumentationSummary from "@/components/docs/DocumentationSummary";
import DocumentLibrary from "@/components/docs/DocumentLibrary";
import DocumentationManifest from "@/components/docs/DocumentationManifest";
import DocumentationQualityPanel from "@/components/docs/DocumentationQualityPanel";
import { Button } from "@/components/ui/button";
import "@/styles/docsPrint.css";

function PageSkeleton({ t }) {
  return (
    <div className="space-y-4">
      <div className="raqeem-card flex items-center gap-3 p-6">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <span className="text-sm text-muted-foreground">
          {t("جارٍ تحميل بيانات الحزمة...", "Loading pack data...")}
        </span>
      </div>
    </div>
  );
}

export default function DocumentationHub() {
  const pack = useDocumentationPack();
  // The pack is read as cards and audited as a table; printing always prints the table.
  const [view, setView] = useState("cards");
  // Title and description stay administratively editable through the committee page configuration.
  const { getTitle, getDescription } = usePageConfig("documentation");
  const { t, isAr, dir, release, loading, notice, setNotice } = pack;
  const pageLang = isAr ? "ar" : "en";
  const pageTitle = release ? getTitle(release.title_ar, release.title_en, pageLang) : null;
  const pageDescription = release ? getDescription(release.subtitle_ar, release.subtitle_en, pageLang) : null;

  // Printing always prints the table: the paper that leaves the screen is the index, not the cards.
  const printPack = () => {
    setView("table");
    window.setTimeout(() => window.print(), 250);
  };

  return (
    <div className="space-y-6" dir={dir}>
      {loading ? (
        <PageSkeleton t={t} />
      ) : !release ? (
        <div className="raqeem-card p-8 text-center">
          <h1 className="font-heading text-lg font-bold text-foreground">
            {t("حزمة الوثائق والمواد التنفيذية", "Documentation & Executive Pack")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t(
              "بيانات الإصدار قيد التهيئة. ستظهر الوثائق هنا بمجرد نشر الإصدار المعتمد.",
              "The release records are being prepared. Documents appear here once the approved release is published."
            )}
          </p>
        </div>
      ) : (
        <>
          {/* Screen identity; on paper the printed cover carries it instead. */}
          <div data-docs-chrome>
            <DocumentationPackHero
              release={release}
              isAr={isAr}
              t={t}
              title={pageTitle}
              description={pageDescription}
              onDownloadPack={pack.downloadPack}
              packState={pack.busy.pack}
            />
          </div>

          {notice && (
            <div
              role="alert"
              className="raqeem-card flex items-start gap-2 border-destructive/40 bg-destructive/5 p-3"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
              <p className="flex-1 text-xs text-foreground">{notice.message}</p>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label={t("إغلاق التنبيه", "Dismiss notice")}
                className="rounded-md p-1 text-muted-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {pack.busy.pack === "success" && (
            <div className="raqeem-card flex items-center gap-2 border-emerald-200 bg-emerald-50 p-3">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <p className="text-xs text-emerald-800">
                {t("تم تجهيز الحزمة الكاملة للتنزيل.", "The complete pack has been prepared for download.")}
              </p>
            </div>
          )}

          <div data-docs-chrome>
            <DocumentationSummary release={release} isAr={isAr} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2" data-docs-chrome>
            <div
              className="flex items-center gap-1 rounded-lg bg-secondary/60 p-1"
              role="group"
              aria-label={t("طريقة عرض الحزمة", "Pack view")}
            >
              <button
                type="button"
                onClick={() => setView("cards")}
                aria-pressed={view === "cards"}
                className={
                  view === "cards"
                    ? "inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
                    : "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                }
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                {t("بطاقات", "Cards")}
              </button>
              <button
                type="button"
                onClick={() => setView("table")}
                aria-pressed={view === "table"}
                className={
                  view === "table"
                    ? "inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
                    : "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                }
              >
                <Table2 className="h-3.5 w-3.5" />
                {t("فهرس", "Index")}
              </button>
            </div>
            <Button size="sm" variant="outline" onClick={printPack} className="gap-1.5">
              <Printer className="h-3.5 w-3.5" />
              {t("طباعة الفهرس التنفيذي", "Print the executive index")}
            </Button>
          </div>

          {view === "table" ? (
            <DocumentationManifest
              items={pack.filteredItems}
              assets={pack.assets}
              isAr={isAr}
              t={t}
              release={release}
              edition={pack.edition}
              onDownload={pack.downloadAsset}
              busy={pack.busy}
            />
          ) : (
            <DocumentLibrary
              isAr={isAr}
              t={t}
              items={pack.items}
              filteredItems={pack.filteredItems}
              counts={pack.counts}
              filters={{
                edition: pack.edition,
                category: pack.category,
                format: pack.format,
                kind: pack.kind,
                search: pack.search,
              }}
              onEditionChange={pack.selectEdition}
              onCategoryChange={pack.selectCategory}
              onFilterChange={(name, value) => {
                if (name === "format") pack.setFormat(value);
                if (name === "kind") pack.setKind(value);
                if (name === "search") pack.setSearch(value);
              }}
              onDownload={pack.downloadAsset}
              busy={pack.busy}
            />
          )}

          <DocumentationQualityPanel release={release} isAr={isAr} t={t} />

          <p className="pb-2 text-center text-[11px] text-muted-foreground">
            {isAr ? release.classification_ar : release.classification_en}
          </p>
        </>
      )}
    </div>
  );
}