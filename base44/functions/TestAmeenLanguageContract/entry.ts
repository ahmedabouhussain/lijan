import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import {
  AMEEN_LANGUAGE_VERSION,
  buildAmeenLanguageContract,
  detectLanguage,
  looksArabizi,
  resolveReplyLanguage,
} from '../../shared/ameenLanguageContract.ts';

// TestAmeenLanguageContract — proves the ONE rule the language contract exists for:
// a reply follows the language the user wrote in, Arabic is fully supported in any
// dialect and in Arabizi, and the answer is bound to the scope it was asked from.
//
// Pure computation: reads no entity, writes no entity, calls no model.

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const results = [];
    const check = (name, actual, expected) => {
      const pass = JSON.stringify(actual) === JSON.stringify(expected);
      results.push({ name, expected, actual, pass });
    };

    // 1. The governing case: an Arabic question on an ENGLISH interface.
    check('arabic_question_english_ui', resolveReplyLanguage('en', 'إيه أهم حاجة محتاجة مني قرار النهارده؟'), 'ar');
    // 2. The mirror: an English question on an Arabic interface.
    check('english_question_arabic_ui', resolveReplyLanguage('ar', 'What needs my attention today?'), 'en');
    // 3. Dialects are Arabic, not a separate language.
    check('egyptian_dialect', detectLanguage('مش لاقي قرار بالعنوان ده، جرّب المرفقات القديمة'), 'ar');
    check('gulf_dialect', detectLanguage('وش صار على قرار اللجنة؟'), 'ar');
    // 4. Arabizi is Arabic typed in Latin letters.
    check('arabizi_digits', looksArabizi('3ayez a3raf el qarar'), true);
    check('arabizi_reply_language', resolveReplyLanguage('en', '3ayez a3raf el qarar elly fat'), 'ar');
    check('arabizi_token', resolveReplyLanguage('en', 'khalas, yalla nekmel'), 'ar');
    // 5. Plain English stays English — no false Arabic.
    check('plain_english', resolveReplyLanguage('ar', 'Prepare the chair report for the last meeting'), 'en');
    // 6. A message with no letters falls back to the interface locale, never to a guess.
    check('no_letters_arabic_ui', resolveReplyLanguage('ar', '2026/12'), 'ar');
    check('no_letters_english_ui', resolveReplyLanguage('en', '01/2026'), 'en');
    // 7. Mixed script: Arabic dominates when Arabic letters are at least the Latin count.
    check('mixed_script', detectLanguage('قرار رقم 01/2026 — decision 01'), 'ar');

    // 8. The contract states the reply language, the direction, and the version.
    const arBlock = buildAmeenLanguageContract('en', { text: 'اعرض القرارات المفتوحة', scopeLabel: 'اللجنة التنفيذية', contextLabel: 'committee' });
    check('contract_response_language', /response_language: ar/.test(arBlock), true);
    check('contract_direction', /direction: rtl/.test(arBlock), true);
    check('contract_version', arBlock.includes(AMEEN_LANGUAGE_VERSION), true);
    check('contract_keeps_ui_locale', /ui_locale: en/.test(arBlock), true);
    // 9. The contract is bound to the scope it was asked from.
    check('contract_scope', arBlock.includes('scope: اللجنة التنفيذية · committee'), true);
    // 10. The contract repeals the old interface-governs rule, explicitly.
    check('contract_repeals_old_rule', arBlock.includes('يلغي صراحةً'), true);
    // 11. English contract for an English question.
    const enBlock = buildAmeenLanguageContract('ar', { text: 'Show the open decisions' });
    check('english_contract_language', /response_language: en/.test(enBlock), true);
    check('english_contract_direction', /direction: ltr/.test(enBlock), true);
    // 12. An unsupported interface locale is refused, not guessed.
    let threw = false;
    try { buildAmeenLanguageContract('fr', { text: 'bonjour' }); } catch { threw = true; }
    check('invalid_ui_locale_refused', threw, true);

    const passed = results.filter((r) => r.pass).length;
    return Response.json({
      ok: passed === results.length,
      contract_version: AMEEN_LANGUAGE_VERSION,
      total: results.length,
      passed,
      failed: results.length - passed,
      failures: results.filter((r) => !r.pass),
      results,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}