/**
 * French content for games/rajamantri-core.js — role names and the guesser’s call — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when French content is needed
 * (French UI or a room whose content language is French — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('fr', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'fr', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"fr","roles":{"raja":"Roi","rani":"Reine","mantri":"Ministre","senapati":"Général","daroga":"Inspecteur","sipahi":"Soldat","chor":"Voleur","daku":"Bandit"},"calls":{"mantri":"Ministre, trouve le voleur !","sipahi":"Soldat, attrape le voleur !"},"quote":"C'est moi le roi !"});
