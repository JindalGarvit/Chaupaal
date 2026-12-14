/**
 * Kannada content for games/rajamantri-core.js — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Kannada content is needed
 * (Kannada UI or a room whose content language is Kannada — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('kn', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'kn', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"kn","roles":{"raja":"ರಾಜ","rani":"ರಾಣಿ","mantri":"ಮಂತ್ರಿ","senapati":"ಸೇನಾಪತಿ","daroga":"ದರೋಗ","sipahi":"ಸಿಪಾಯಿ","chor":"ಕಳ್ಳ","daku":"ಡಕಾಯಿತ"},"calls":{"mantri":"ಮಂತ್ರಿ, ಕಳ್ಳನನ್ನು ಹುಡುಕು!","sipahi":"ಸಿಪಾಯಿ, ಕಳ್ಳನನ್ನು ಹಿಡಿ!"},"quote":"ನಾನೇ ರಾಜ!"});
