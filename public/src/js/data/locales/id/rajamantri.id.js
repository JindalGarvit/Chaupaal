/**
 * Indonesian content for games/rajamantri-core.js — role names and the guesser’s call — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Indonesian content is needed
 * (Indonesian UI or a room whose content language is Indonesian — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('id', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'id', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"id","roles":{"raja":"Raja","rani":"Ratu","mantri":"Menteri","senapati":"Jenderal","daroga":"Komisaris","sipahi":"Prajurit","chor":"Pencuri","daku":"Bandit"},"calls":{"mantri":"Menteri, temukan pencurinya!","sipahi":"Prajurit, tangkap pencurinya!"},"quote":"Akulah rajanya!"});
