// One definition drives the form, the draft state and the preview, so every visible input
// is captured and every captured input is previewed.
export const PILOT_FIELDS = [
  { key: "committee", ar: "اللجنة التجريبية", en: "Pilot committee" },
  { key: "workflows", ar: "مسارات العمل المشمولة", en: "Workflows in scope" },
  { key: "entities", ar: "الجهات المشاركة", en: "Participating entities" },
  { key: "meetings", ar: "الاجتماعات المغطاة", en: "Meetings covered" },
  { key: "initiatives", ar: "عدد المبادرات", en: "Number of initiatives" },
  { key: "evidence", ar: "آليات الأدلة", en: "Evidence mechanisms" },
  { key: "decisions", ar: "آليات القرار", en: "Decision mechanisms" },
  { key: "residency", ar: "متطلبات إقامة البيانات", en: "Data residency requirements" },
  { key: "security", ar: "المتطلبات الأمنية", en: "Security requirements" },
  { key: "acceptance", ar: "معايير القبول", en: "Acceptance criteria" },
  { key: "acceptance_notes", ar: "معايير القبول: تفاصيل إضافية", en: "Acceptance criteria: additional detail", long: true },
  { key: "baseline", ar: "خط الأساس للقياس", en: "Measurement baseline" },
  { key: "timeline", ar: "الجدول الزمني المقترح", en: "Proposed timeline" },
  { key: "responsibilities", ar: "المسؤوليات", en: "Responsibilities", long: true },
  { key: "sponsor", ar: "راعي التجربة", en: "Pilot sponsor" },
  { key: "board", ar: "مجلس حوكمة التجربة", en: "Pilot governance board" },
];

export const PILOT_PATHWAY = [
  { ar: "تجربة تنفيذية محكومة", en: "Controlled Executive Demonstration" },
  { ar: "تجربة للجنة واحدة", en: "Single-Committee Pilot" },
  { ar: "توسيع متعدد اللجان والجهات", en: "Multi-Committee and Multi-Entity Expansion" },
  { ar: "قدرة وطنية مستدامة (مقترحة)", en: "Sustainable National Capability (proposed)" },
];