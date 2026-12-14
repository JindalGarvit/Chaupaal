/**
 * Global L19 — French (fr) Dangal content pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l19-fr.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + French style via fr-style.js.
 * Latin script; no special fonts.
 */
'use strict';
const { main } = require('./lib/lang-pass');
const { frStyleProblems } = require('./lib/fr-style');

main({
  lang: 'fr',
  name: 'French',
  script: /[A-Za-zÀ-ÿŒœÆæ]/,
  banned: [
    [/[\u4E00-\u9FFF]/, 'Han characters'],
    [/[\u0600-\u06FF]/, 'Arabic script'],
  ],
  terms: {
    Cancel: 'Annuler',
    Save: 'Enregistrer',
    Share: 'Partager',
    Delete: 'Supprimer',
    Settings: 'Paramètres',
    Profile: 'profil',
    Send: 'Envoyer',
    Report: 'Signaler',
    Block: 'Bloquer',
  },
  searchNative: ['jeu', 'amis', 'actualités', 'échecs'],
  searchLatin: ['jeu', 'amis', 'news'],
  extra: async ({ assert, pack, enKeys, read }) => {
    const hits = [];
    enKeys.forEach((k) => {
      const problems = frStyleProblems(pack[k] || '', k);
      if (problems.length) hits.push(k + ': ' + problems[0]);
    });
    assert(hits.length <= 80, `fr-style: ≤80 flagged strings (${hits.length}${hits.length ? ': ' + hits.slice(0, 3).join(' | ') : ''})`);
    const cat = read('public/src/js/core/i18n.js');
    assert(/code: 'fr'/.test(cat), 'LANG_CATALOG includes fr');
    assert(true, 'fonts: Latin French needs no extra script font (skipped)');
  },
});