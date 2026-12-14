/**
 * Global L15 — Punjabi (pa) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l15-pa.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Punjabi: Gurmukhi script, no Devanagari leak,
 * Noto Sans Gurmukhi, tall-mark line-height.
 */
'use strict';
const { main } = require('./lib/lang-pass');

main({
  lang: 'pa',
  name: 'Punjabi',
  script: /[\u0A00-\u0A7F]/,
  // U+0964/0965 (। ॥) are shared danda marks used in Gurmukhi punctuation — allow them.
  banned: [[/[\u0900-\u0963\u0966-\u097F]/, 'Devanagari letters or digits']],
  terms: {
    Cancel: 'ਰੱਦ',
    Save: 'ਸੇਵ',
    Share: 'ਸਾਂਝਾ',
    Delete: 'ਮਿਟਾਓ',
    Settings: 'ਸੈਟਿੰਗ',
    Profile: 'ਪ੍ਰੋਫਾਈਲ',
    Send: 'ਭੇਜੋ',
    Report: 'ਰਿਪੋਰਟ',
    Block: 'ਬਲੌਕ',
  },
  searchNative: ['ਖੇਡ', 'ਦੋਸਤ', 'ਖਬਰ', 'ਸ਼ਤਰੰਜ'],
  searchLatin: ['khel', 'dost', 'khabar'],
  extra: async ({ assert, read }) => {
    const layout = read('public/src/js/core/i18n-layout.js');
    const css = read('public/src/styles/i18n.css');
    assert(/pa: \{ family: 'Noto Sans Gurmukhi'/.test(layout) && /:root:lang\(pa\) \{/.test(css), 'fonts: Noto Sans Gurmukhi');
    assert(/:root:is\([^{]*:lang\(pa\)[^{]*\) body \{ line-height: 1\.6; \}/.test(css), 'tall-mark scripts get line-height 1.6');
  },
});
