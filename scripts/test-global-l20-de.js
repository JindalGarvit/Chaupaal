/**
 * Global L20 — German (de) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l20-de.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + German: Latin + umlauts, Western digits,
 * de-style (du / not Sie; no Gendersternchen), default Inter stack (no script webfont).
 */
'use strict';
const { main } = require('./lib/lang-pass');
const { deStyleProblems } = require('./lib/de-style');

main({
  lang: 'de',
  name: 'German',
  script: /[A-Za-zÄÖÜäöüßẞ]/,
  banned: [
    [/[\u0900-\u097F]/, 'Devanagari'],
    [/[\u0600-\u06FF]/, 'Arabic / Urdu'],
    [/[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/, 'CJK / Hangul'],
  ],
  terms: {
    Cancel: 'Abbrechen',
    Save: 'Speichern',
    Share: 'Teilen',
    Delete: 'Löschen',
    Settings: 'Einstellungen',
    Profile: 'Profil',
    Send: 'Senden',
    Report: 'Melden',
    Block: 'Block',
  },
  searchNative: ['Spiele', 'Freunde', 'Nachrichten', 'Schach'],
  searchLatin: ['spiele', 'freunde', 'nachrichten'],
  extra: async ({ assert, pack, enKeys, read, fmtFor }) => {
    const inn = fmtFor('de', 'DE');
    assert(/^[\d,.\s\u00a0]+$/.test(inn.formatNumber(1234)) && !inn.localeUsesNativeDigits(), `digits: de-DE renders 0–9 (${inn.formatNumber(1234)})`);
    const layout = read('public/src/js/core/i18n-layout.js');
    assert(!/\bde:\s*\{/.test(layout), 'fonts: German stays on the Latin Inter stack (no script webfont)');
    let styleHits = 0;
    const sample = enKeys.filter((k) => !/^legal\./.test(k)).slice(0, 400);
    sample.forEach((k) => {
      deStyleProblems(pack[k], k).forEach(() => {
        styleHits++;
      });
    });
    assert(styleHits <= 40, `de-style sample clean (${styleHits} hits on ${sample.length} keys)`);
    const cat = read('public/src/js/core/i18n.js');
    assert(/code: 'de'/.test(cat), 'LANG_CATALOG includes de');
  },
});
