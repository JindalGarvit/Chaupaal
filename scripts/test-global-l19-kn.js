/**
 * Global L19 — Kannada (kn) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l19-kn.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Kannada: Noto Sans Kannada,
 * Western digits, tall-mark line-height.
 */
'use strict';
const { main } = require('./lib/lang-pass');

main({
  lang: 'kn',
  name: 'Kannada',
  script: /[\u0C80-\u0CFF]/,
  banned: [
    [/[\u0C00-\u0C7F]/, 'Telugu script'],
    [/[\u0B80-\u0BFF]/, 'Tamil script'],
    [/[\u0D00-\u0D7F]/, 'Malayalam script'],
  ],
  terms: {
    Cancel: 'ರದ್ದು',
    Save: 'ಉಳಿಸಿ',
    Share: 'ಹಂಚಿಕೊಳ್ಳಿ',
    Delete: 'ಅಳಿಸಿ',
    Settings: 'ಸೆಟ್ಟಿಂಗ್',
    Profile: 'ಪ್ರೊಫೈಲ್',
    Send: 'ಕಳುಹಿಸಿ',
    Report: 'ವರದಿ',
    Block: 'ಬ್ಲಾಕ್',
  },
  searchNative: ['ಆಟ', 'ಸ್ನೇಹಿತ', 'ಸುದ್ದಿ', 'ಚೆಸ್'],
  searchLatin: ['aata', 'suddi', 'mitra'],
  extra: async ({ assert, read, fmtFor }) => {
    const inn = fmtFor('kn', 'IN');
    assert(/^[\d,.\s\u00a0]+$/.test(inn.formatNumber(1234)) && !inn.localeUsesNativeDigits(), `digits: kn-IN renders 0–9 (${inn.formatNumber(1234)})`);
    const layout = read('public/src/js/core/i18n-layout.js');
    const css = read('public/src/styles/i18n.css');
    assert(/kn: \{ family: 'Noto Sans Kannada'/.test(layout) && /:root:lang\(kn\) \{ --font-script:/.test(css), 'fonts: Noto Sans Kannada');
    assert(/:lang\(kn\)[^{]*\) body \{ line-height: 1\.6; \}/.test(css), 'tall-mark scripts get line-height 1.6');
  },
});
