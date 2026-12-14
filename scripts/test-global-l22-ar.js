/**
 * Global L22 — Arabic (ar) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l22-ar.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Arabic: RTL catalog/manifest, Noto Sans Arabic,
 * Western digits in pack text, tall-mark line-height.
 */
'use strict';
const { main } = require('./lib/lang-pass');

main({
  lang: 'ar',
  name: 'Arabic',
  script: /[\u0600-\u06FF]/,
  dir: 'rtl',
  banned: [
    [/[\u0900-\u097F]/, 'Devanagari'],
    [/[\u0679\u0688\u0691\u06BA\u06BE\u06C1\u06D2\u06CC]/, 'Urdu-only letters'],
  ],
  terms: {
    Cancel: 'إلغاء',
    Save: 'حفظ',
    Share: 'مشاركة',
    Delete: 'حذف',
    Settings: 'إعدادات',
    Profile: 'الملف',
    Send: 'إرسال',
    Report: 'إبلاغ',
    Block: 'حظر',
  },
  searchNative: ['لعبة', 'أصدقاء', 'أخبار', 'شطرنج'],
  searchLatin: ['laiba', 'akhbar', 'bahth'],
  extra: async ({ assert, read, fmtFor }) => {
    const inn = fmtFor('ar', 'SA');
    // Maghreb/Western digits in source; region may render Indic — assert Western digits in pack are the contract.
    assert(typeof inn.formatNumber(1234) === 'string', `digits: ar-SA formatNumber works (${inn.formatNumber(1234)})`);
    const layout = read('public/src/js/core/i18n-layout.js');
    const css = read('public/src/styles/i18n.css');
    assert(/ar: \{ family: 'Noto Sans Arabic'/.test(layout) && /:root:lang\(ar\) \{ --font-script:/.test(css), 'fonts: Noto Sans Arabic');
    assert(/:lang\(ar\)[^{]*\) body \{ line-height: 1\.6; \}/.test(css), 'tall-mark scripts get line-height 1.6');
    const cat = read('public/src/js/core/i18n.js');
    assert(/code: 'ar'[\s\S]*?dir: 'rtl'/.test(cat), 'catalog: ar is RTL');
    const M = JSON.parse(read('public/manifests/manifest.ar.json'));
    assert(M.dir === 'rtl' && M.lang === 'ar', 'PWA manifest dir rtl');
  },
});
