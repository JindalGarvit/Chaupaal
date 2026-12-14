/**
 * Punjabi content for games/rajamantri-core.js — role names and the guesser’s call — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Punjabi content is needed
 * (Punjabi UI or a room whose content language is Punjabi — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('pa', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'pa', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"pa","roles":{"raja":"ਰਾਜਾ","rani":"ਰਾਣੀ","mantri":"ਮੰਤਰੀ","senapati":"ਸੈਨਾਪਤੀ","daroga":"ਦਾਰੋਗਾ","sipahi":"ਸਿਪਾਹੀ","chor":"ਚੋਰ","daku":"ਡਾਕੂ"},"calls":{"mantri":"ਮੰਤਰੀ, ਚੋਰ ਲੱਭੋ!","sipahi":"ਸਿਪਾਹੀ, ਚੋਰ ਨੂੰ ਫੜੋ!"},"quote":"ਮੈਂ ਰਾਜਾ ਹਾਂ!"});
