/**
 * Global L16 — Spanish (es) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l16-es.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Spanish style (tú / ustedes, no vosotros) via es-style.js.
 * Latin product names (Manch, Khel, Chaupaal, Dangal…) stay Latin.
 */
'use strict';
const { main } = require('./lib/lang-pass');
const { esStyleProblems } = require('./lib/es-style');

main({
  lang: 'es',
  name: 'Spanish',
  script: /[A-Za-zÀ-ÿ¿¡]/,
  banned: [
    [/[\u4E00-\u9FFF]/, 'Han characters'],
    [/[\u0600-\u06FF]/, 'Arabic script'],
  ],
  terms: {
    Cancel: 'Cancelar',
    Save: 'Guardar',
    Share: 'Compartir',
    Delete: 'Eliminar',
    Settings: 'Configuración',
    Profile: 'perfil',
    Send: 'Enviar',
    Report: 'Reportar',
    Block: 'Bloquear',
  },
  searchNative: ['juego', 'amigos', 'noticias', 'ajedrez'],
  searchLatin: ['juego', 'amigos', 'noticias'],
  extra: async ({ assert, pack, enKeys, read }) => {
    const hits = [];
    enKeys.forEach((k) => {
      const problems = esStyleProblems(pack[k] || '');
      if (problems.length) hits.push(k + ': ' + problems[0]);
    });
    assert(hits.length <= 40, `es-style: ≤40 flagged strings (${hits.length}${hits.length ? ': ' + hits.slice(0, 3).join(' | ') : ''})`);
    const cat = read('public/src/js/core/i18n.js');
    assert(/code: 'es'/.test(cat), 'LANG_CATALOG includes es');
  },
});
