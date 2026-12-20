# LIJAN — بيانات اختبار تركيبية (Synthetic Test Fixtures)

**اللقطة:** 2026-12-20 · **الحالة:** TEST — NOT PRODUCTION · **النطاق:** 68 كيانًا · 116 سجلًا · 14 ملفًا

هذه الحزمة **ملفات توثيقية فقط**. لم يُدخل أي سجل إلى قاعدة البيانات، ولم يُغيَّر أي إعداد أو صلاحية أو نشر.

---

## 1. لماذا هذه الحزمة

تمكين أي جهة (مستثمر، شركة تطوير، فريق استمرارية) من تشغيل المنصة ببيانات كاملة التركيب
تمر عبر **كل سلاسل العمل الحاكمة**: التأسيس ← التشكيل ← المقاعد ← الاجتماع ← الحضور والنصاب ←
المحضر ← القرار ← التصويت ← المصادقة ← التنفيذ ← الأدلة ← التصدير ← الإغلاق، مع مسارات
التداول بالكتابة، مستخلص التنفيذ، رابط الضيف، ملف التشريع، والذكاء الاصطناعي المحكوم.

كل السجلات تحمل بصمة تمييز:
`is_demo_data: true` · `demo_dataset: "lijan-test-fixtures-2026-12-20"` · `data_origin: "synthetic_presentational"`
(حيث يوجد الحقل في المخطط). والبريد يستخدم نطاق `example.test` المحجوز للاختبار.

---

## 2. البنية

```
04_Data_Schemas_Relations_and_Test_Fixtures/
  00_manifest.json                  ← خريطة التغطية + ترتيب الإدخال + الحدود
  fixtures/
    01_identity_organization.json
    02_committee_formation.json
    03_seats_people.json
    04_meetings_agenda.json
    05_packs_minutes_deliberation.json
    06_decisions_voting.json
    07_circulation_ratification.json
    08_execution_evidence.json
    09_documents_annotations_review.json
    10_ai_governance.json
    11_governance_retention_change.json
    12_legislative_hearing.json
    13_showcase_export_products.json
    14_notifications_audit.json
```

كل ملف: `{ "meta": {...}, "entities": { "EntityName": [ ... ] } }`

---

## 3. السلسلة المرجعية (كيف تتصل السجلات)

```
tst_org_council_001
  └── tst_com_leg_001 (لجنة تشريعية)  ←  tst_com_leg_sub_003 (فرعية)
        ├── tst_inst_001 (سند التأسيس) → tst_cfv_001/002 (إصدارات التشكيل) → tst_amd_001
        ├── المقاعد tst_seat_001..006 → tst_sae_001/002 (أحداث التعيين)
        ├── tst_mtg_001 (منعقد) → tst_agi_001..003 → tst_att_001..006 → tst_pack_001 → tst_min_001
        │      └── tst_dec_001 (مُصدر) → tst_evs_001 (أهلية مجمّدة) → tst_vote_001..004 → tst_issue_001
        │             ├── tst_rat_route_001 → tst_rat_rec_001
        │             └── tst_act_001 (مغلق بدليل مقبول) / tst_act_002 (دليل مُعاد)
        │                    └── tst_grant_001 → tst_clar_001
        ├── tst_mtg_002 (مجدول) → tst_agi_004/005
        ├── tst_dec_002 (مسودة) → tst_circ_001 → tst_cresp_001..004
        ├── tst_doc_001 (إصداران) → tst_ann_001/002 → tst_rev_001
        └── tst_lf_001 (ملف تشريعي) → tst_hearing_001 → tst_doc_002 (تقرير اللجنة)
```

---

## 4. الإدخال

**ترتيب الإدخال إلزامي** (احترامًا للمراجع بين الكيانات): راجع `import_order` في `00_manifest.json`.

**الطرق الممكنة:**

1. **بيئة اختبار المنصة (مفضّل):** بدّل المحرر إلى **Test**، ثم استخدم لوحة البيانات أو استدعاء
   الدوال عبر SDK لكل كيان بالترتيب أعلاه.
2. **مشروع منفصل:** استخدم الحزمة لتهيئة نسخة مستقلة (نسخة تجريبية أو بيئة عرض).
3. **يدويًا:** الملفات JSON صالحة وقابلة للقراءة الآلية مباشرة.

**لا تُدخلها إلى قاعدة الإنتاج** — السجلات تحمل معرّفات `tst_` لكنها ستظهر في القوائم الحقيقية.

---

## 5. التغطية مقابل المسارات

| المسار | الملف |
|---|---|
| `/` · `/create-portal` · `/o/:orgRef` · `/o/:orgRef/admin` | 01 |
| `/committees` · `/establishment` · `/formation` · `/formation-history` · `/amendments` · `/workstreams` | 02 |
| `/members` · `/roles` · `/delegations` · `/alternates` · `/recusals` · `/people` | 03 |
| `/meetings` · `/meetings/:id` · `/calendar` · `/agenda` · `/attendance` · `/guest/:token` | 04 |
| `/packs` · `/minutes` · `/signatures` · `/records` | 05 |
| `/decisions` · `/decisions/:id` · `/voting` · `/intelligence` | 06 |
| التداول بالكتابة والمصادقة (داخل `/decisions` و`/governance-rules`) | 07 |
| `/actions` · `/evidence` · `/escalations` · `/extract/:token` · `/execution` | 08 |
| `/documents` · `/documents/:documentId` | 09 |
| `/ai` · `/ai-register` | 10 |
| `/governance` · `/governance-rules` · `/reports` | 11 |
| `/legislative-file/:id` · جلسات الاستماع | 12 |
| `/explore` · `/explore/:personaSlug` · المنتجات المولّدة | 13 |
| `/notifications` · `/audit` · `/audit-trail` · `/activity-log` | 14 |

---

## 6. الحدود (معلنة لا مخفية)

- المعرّفات ثابتة ومقروءة، وليست معرّفات المنصة المولّدة.
- `file_url` و`file_uri` مراجع نائبة؛ لا ملفات مرفقة في هذه الحزمة.
- قيم `sha256` بطول صحيح لكنها **نائبة**، وليست تجزئات فعلية.
- الحقول المحسوبة على الخادم (تواريخ الإنشاء/التعديل) تُملأ عند الإدخال.
- 39 كيانًا لم تُملأ (كيانات مساندة أو قديمة أو مُدارة بالمنصة) — مذكورة في `schema_only_not_populated`.
