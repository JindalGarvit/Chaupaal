/**
 * Global L23 — Portuguese (pt / pt-BR) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l23-pt.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Portuguese: Latin + accents, Western digits,
 * pt-BR base (você), Inter stack (no script webfont).
 */
'use strict';
const { main } = require('./lib/lang-pass');
const { ptStyleProblems } = require('./lib/pt-style');

main({
  lang: 'pt',
  name: 'Portuguese',
  script: /[A-Za-zÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿ]/,
  banned: [
    [/[\u0900-\u097F]/, 'Devanagari'],
    [/[\u0600-\u06FF]/, 'Arabic / Urdu'],
    [/[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/, 'CJK / Hangul'],
  ],
  terms: {
    Cancel: 'Cancelar',
    Save: 'Salvar',
    Share: 'Compartilhar',
    Delete: 'Excluir',
    Settings: 'Configurações',
    Profile: 'Perfil',
    Send: 'Enviar',
    Report: 'Denunciar',
    Block: 'Bloquear',
  },
  searchNative: ['jogos', 'amigos', 'notícias', 'xadrez'],
  searchLatin: ['busca', 'chat', 'jogo'],
  extra: async ({ assert, pack, enKeys, read, fmtFor }) => {
    const inn = fmtFor('pt', 'BR');
    assert(/^[\d,.\s\u00a0]+$/.test(inn.formatNumber(1234)) && !inn.localeUsesNativeDigits(), `digits: pt-BR renders 0–9 (${inn.formatNumber(1234)})`);
    const layout = read('public/src/js/core/i18n-layout.js');
    assert(!/\bpt:\s*\{/.test(layout), 'fonts: Portuguese stays on the Latin Inter stack (no script webfont)');
    let styleHits = 0;
    const sample = enKeys.filter((k) => !/^legal\./.test(k)).slice(0, 400);
    sample.forEach((k) => {
      ptStyleProblems(pack[k], k).forEach(() => {
        styleHits++;
      });
    });
    assert(styleHits <= 40, `pt-style sample clean (${styleHits} hits on ${sample.length} keys)`);
    const cat = read('public/src/js/core/i18n.js');
    assert(/code: 'pt'/.test(cat), 'LANG_CATALOG includes pt');
  },
});
