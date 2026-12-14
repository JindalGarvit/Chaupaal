/**
 * Global L18 — Malayalam (ml) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l18-ml.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Malayalam: Noto Sans Malayalam,
 * Western digits, tall-mark line-height.
 */
'use strict';
const { main } = require('./lib/lang-pass');

main({
  lang: 'ml',
  name: 'Malayalam',
  script: /[\u0D00-\u0D7F]/,
  banned: [
    [/[\u0B80-\u0BFF]/, 'Tamil script'],
    [/[\u0C00-\u0C7F]/, 'Telugu script'],
    [/[\u3040-\u30FF\u4E00-\u9FFF]/, 'Japanese / CJK'],
  ],
  terms: {
    Cancel: 'റദ്ദാക്കുക',
    Save: 'സേവ്',
    Share: 'പങ്കിടുക',
    Delete: 'ഇല്ലാതാക്കുക',
    Settings: 'ക്രമീകരണം',
    Profile: 'പ്രൊഫൈൽ',
    Send: 'അയയ്ക്കുക',
    Report: 'റിപ്പോർട്ട്',
    Block: 'ബ്ലോക്ക്',
  },
  searchNative: ['ഗെയിം', 'സുഹൃത്ത്', 'വാർത്ത', 'ചെസ്സ്'],
  searchLatin: ['kali', 'vaartha', 'suhruthu'],
  extra: async ({ assert, read, fmtFor }) => {
    const inn = fmtFor('ml', 'IN');
    assert(/^[\d,.\s\u00a0]+$/.test(inn.formatNumber(1234)) && !inn.localeUsesNativeDigits(), `digits: ml-IN renders 0–9 (${inn.formatNumber(1234)})`);
    const layout = read('public/src/js/core/i18n-layout.js');
    const css = read('public/src/styles/i18n.css');
    assert(/ml: \{ family: 'Noto Sans Malayalam'/.test(layout) && /:root:lang\(ml\) \{ --font-script:/.test(css), 'fonts: Noto Sans Malayalam');
    assert(/:lang\(ml\)[^{]*\) body \{ line-height: 1\.6; \}/.test(css), 'tall-mark scripts get line-height 1.6');
  },
});
