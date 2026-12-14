/**
 * Spanish content for games/rajamantri-core.js — role names and the guesser’s call — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Spanish content is needed
 * (Spanish UI or a room whose content language is Spanish — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('es', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'es', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"es","roles":{"raja":"Rey","rani":"Reina","mantri":"Ministro","senapati":"General","daroga":"Inspector","sipahi":"Soldado","chor":"Ladrón","daku":"Bandido"},"calls":{"mantri":"¡Ministro, encuentra al ladrón!","sipahi":"¡Soldado, atrapa al ladrón!"},"quote":"¡Soy el rey!"});
