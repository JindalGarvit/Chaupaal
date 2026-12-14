/**
 * Marathi content — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Marathi content is needed
 * (Marathi UI or a room whose content language is Marathi — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('mr', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'mr', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"mr","roles":{"raja":"राजा","rani":"राणी","mantri":"मंत्री","senapati":"सेनापती","daroga":"कोतवाल","sipahi":"शिपाई","chor":"चोर","daku":"दरोडेखोर"},"calls":{"mantri":"मंत्री, चोराला ओळखा!","sipahi":"शिपाई, चोराला पकडा!"},"quote":"मीच राजा!"});
