/**
 * Arabic content for games/rajamantri-core.js — role names and the guesser’s call — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Arabic content is needed
 * (Arabic UI or a room whose content language is Arabic — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('ar', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'ar', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"ar","roles":{"raja":"ملك","rani":"ملكة","mantri":"وزير","senapati":"قائد","daroga":"ضابط","sipahi":"جندي","chor":"لص","daku":"قاطع طريق"},"calls":{"mantri":"يا وزير، اعثر على اللص!","sipahi":"يا جندي، اقبض على اللص!"},"quote":"أنا الملك!"});
