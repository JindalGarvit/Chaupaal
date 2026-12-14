/**
 * Portuguese (pt-BR) content for rajamantri — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Portuguese content is needed
 * (Portuguese UI or a room whose content language is Portuguese — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('pt', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'pt', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"pt","roles":{"raja":"Raja","rani":"Rani","mantri":"Mantri","senapati":"Senapati","daroga":"Daroga","sipahi":"Sipahi","chor":"Chor","daku":"Daku"},"calls":{"mantri":"Mantri, encontre o Chor!","sipahi":"Sipahi, pegue o Chor!"},"quote":"Eu sou o Raja!"});
