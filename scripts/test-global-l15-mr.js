/**
 * Global L15 — Marathi (mr) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l15-mr.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Marathi: Devanagari digits for mr-IN (CLDR),
 * no Bengali script leak, Noto Sans Devanagari, tall-mark line-height.
 */
'use strict';
const { main } = require('./lib/lang-pass');

main({
  lang: 'mr',
  name: 'Marathi',
  script: /[\u0900-\u097F]/,
  banned: [[/[\u0980-\u09FF]/, 'Bengali script or digits']],
  terms: {
    Cancel: 'रद्द',
    Save: 'सेव्ह',
    Share: 'शेअर',
    Delete: 'हटवा',
    Settings: 'सेटिंग्ज',
    Profile: 'प्रोफाइल',
    Send: 'पाठवा',
    Report: 'रिपोर्ट',
    Block: 'ब्लॉक',
  },
  searchNative: ['खेळ', 'मित्र', 'बातम्या', 'बुद्धिबळ'],
  searchLatin: ['khel', 'mitra', 'batmya'],
  extra: async ({ assert, read, fmtFor }) => {
    const inn = fmtFor('mr', 'IN');
    assert(/[०-९]/.test(inn.formatNumber(1234)) && inn.localeUsesNativeDigits(), 'digits: mr-IN renders Devanagari numerals');
    const layout = read('public/src/js/core/i18n-layout.js');
    const css = read('public/src/styles/i18n.css');
    assert(/mr: \{ family: 'Noto Sans Devanagari'/.test(layout) && /:root:lang\(hi\), :root:lang\(mr\) \{\s*--font-script:/.test(css), 'fonts: Noto Sans Devanagari');
    assert(/:lang\(mr\)[^{]*\) body \{ line-height: 1\.6; \}/.test(css), 'tall-mark scripts get line-height 1.6');
  },
});
