// Presentation labels for the Documentation & Executive Pack page.
// Values shown on the page come from the release records; labels live here.

export const CATEGORY_LABELS = {
  executive_pack: { ar: "الحزمة التنفيذية", en: "Executive Pack", order: 1 },
  platform_capabilities: { ar: "قدرات المنصة", en: "Platform Capabilities", order: 2 },
  operating_model: { ar: "نموذج التشغيل", en: "Operating Model", order: 3 },
  user_guides: { ar: "أدلة المستخدم", en: "User Guides", order: 4 },
  it_integration: { ar: "تقنية المعلومات والتكامل", en: "IT & Integration", order: 5 },
  security_data: { ar: "الأمن والبيانات", en: "Security & Data", order: 6 },
  implementation_training: { ar: "التنفيذ والتدريب", en: "Implementation & Training", order: 7 },
  support_continuity: { ar: "الدعم والاستمرارية", en: "Support & Continuity", order: 8 },
  templates_checklists: { ar: "القوالب وقوائم التحقق", en: "Templates & Checklists", order: 9 },
};

export const CATEGORY_ORDER = Object.entries(CATEGORY_LABELS)
  .sort((a, b) => a[1].order - b[1].order)
  .map(([key]) => key);

export const FORMAT_LABELS = {
  docx: "DOCX",
  pdf: "PDF",
  pptx: "PPTX",
  xlsx: "XLSX",
  zip: "ZIP",
};

// Approved classification wording for document records (mirrors the pack classification statement).
export const CLASSIFICATION_LABELS = {
  public: { ar: "عام", en: "Public" },
  internal: { ar: "داخلي", en: "Internal" },
  confidential: { ar: "سري", en: "Confidential" },
  restricted: { ar: "مقيد", en: "Restricted" },
  highly_restricted: { ar: "سري للغاية", en: "Highly Restricted" },
};

// Counts shown in the summary come from the release record itself.
export const SUMMARY_INDICATORS = [
  { key: "total_files", ar: "إجمالي الملفات في الحزمة", en: "Total packaged files" },
  { key: "word_documents", ar: "وثائق Word قابلة للتحرير", en: "Editable Word documents" },
  { key: "pdf_documents", ar: "وثائق PDF", en: "PDF documents" },
  { key: "presentations", ar: "عروض تنفيذية", en: "Executive presentations" },
  { key: "workbooks", ar: "مصنفات تشغيلية", en: "Operational workbooks" },
  { key: "editions", ar: "إصدارات اللغة", en: "Language editions" },
];

// Quality indicators are DEFINITIONS only. Their status comes from the release's own
// verification evidence (release.quality_verification); with no evidence they read "unverified".
export const QUALITY_INDICATORS = [
  { key: "arabic_font", ar: "خط Noto Naskh Arabic بوزني 400 و700", en: "Noto Naskh Arabic, weights 400 and 700" },
  { key: "embedded_fonts", ar: "تضمين الخطوط في الملفات", en: "Fonts embedded in files" },
  { key: "pdfa", ar: "توافق الأرشفة PDF/A-2B (بمدقق مستقل)", en: "PDF/A-2B conformance (independent validator)" },
  { key: "searchable_text", ar: "نص PDF قابل للبحث والتحديد", en: "Searchable, selectable PDF text" },
  { key: "logo_layout", ar: "موضع الشعارين ورقم الصفحة", en: "Logo and page-number placement" },
  { key: "direction", ar: "الاتجاه العربي RTL والإنجليزي LTR", en: "Arabic RTL and English LTR direction" },
  { key: "language_parity", ar: "تكافؤ اللغتين في المعنى والتغطية", en: "Arabic–English parity of meaning and coverage" },
  { key: "manifest_match", ar: "مطابقة البيان للملفات الفعلية", en: "Manifest matches actual files" },
  { key: "qa_report", ar: "تقرير ضمان الجودة مرفق", en: "Quality assurance report included" },
];

export const VERIFICATION_STATUS = {
  verified: { ar: "تم التحقق", en: "Verified", tone: "success" },
  partial: { ar: "تحقق جزئي", en: "Partially verified", tone: "warning" },
  failed: { ar: "فشل التحقق", en: "Failed", tone: "danger" },
  unverified: { ar: "غير متحقق منه", en: "Unverified", tone: "neutral" },
};

/** Reads the evidence recorded on the release; anything absent or malformed stays unverified. */
export function readVerification(release) {
  let rows = [];
  try {
    const parsed = JSON.parse(release?.quality_verification || "[]");
    if (Array.isArray(parsed)) rows = parsed;
  } catch {
    rows = [];
  }
  const byKey = new Map(rows.map((r) => [r?.key, r]));
  return QUALITY_INDICATORS.map((def) => {
    const row = byKey.get(def.key);
    const status = row && VERIFICATION_STATUS[row.status] ? row.status : "unverified";
    return { ...def, status, evidence: status === "unverified" ? null : row };
  });
}