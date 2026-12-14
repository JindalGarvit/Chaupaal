/**
 * Global L21 — Indonesian (id) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l21-id.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Indonesian: Latin script, Western digits,
 * id-style (kamu / not Malaysian Malay), default Inter stack (no script webfont).
 */
'use strict';
const { main } = require('./lib/lang-pass');
const { idStyleProblems } = require('./lib/id-style');

main({
  lang: 'id',
  name: 'Indonesian',
  script: /[A-Za-z]/,
  banned: [
    [/[\u0900-\u097F]/, 'Devanagari'],
    [/[\u0600-\u06FF]/, 'Arabic / Urdu'],
    [/[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/, 'CJK / Hangul'],
  ],
  terms: {
    Cancel: 'Batal',
    Save: 'Simpan',
    Share: 'Bagikan',
    Delete: 'Hapus',
    Settings: 'Pengaturan',
    Profile: 'Profil',
    Send: 'Kirim',
    Report: 'Lapor',
    Block: 'Blokir',
  },
  searchNative: ['game', 'teman', 'berita', 'catur'],
  searchLatin: ['cari', 'main', 'obrolan'],
  extra: async ({ assert, pack, enKeys, read, fmtFor }) => {
    const inn = fmtFor('id', 'ID');
    assert(/^[\d,.\s\u00a0]+$/.test(inn.formatNumber(1234)) && !inn.localeUsesNativeDigits(), `digits: id-ID renders 0–9 (${inn.formatNumber(1234)})`);
    const layout = read('public/src/js/core/i18n-layout.js');
    assert(!/\bid:\s*\{/.test(layout), 'fonts: Indonesian stays on the Latin Inter stack (no script webfont)');
    let styleHits = 0;
    const sample = enKeys.filter((k) => !/^legal\./.test(k)).slice(0, 400);
    sample.forEach((k) => {
      idStyleProblems(pack[k], k).forEach(() => {
        styleHits++;
      });
    });
    assert(styleHits <= 8, `id-style sample clean (${styleHits} hits on ${sample.length} keys)`);
  },
});
