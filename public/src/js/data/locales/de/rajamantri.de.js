/**
 * German content for rajamantri — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when German content is needed
 * (German UI or a room whose content language is German — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('de', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'de', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"de","roles":{"raja":"König","rani":"Königin","mantri":"Minister","senapati":"General","daroga":"Inspektor","sipahi":"Soldat","chor":"Dieb","daku":"Bandit"},"calls":{"mantri":"Minister, finde den Dieb!","sipahi":"Soldat, schnapp den Dieb!"},"quote":"Ich bin der König!"});
