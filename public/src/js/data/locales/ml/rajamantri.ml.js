/**
 * Malayalam content for rajamantri — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Malayalam content is needed
 * (Malayalam UI or a room whose content language is Malayalam — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('ml', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'ml', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"ml","roles":{"raja":"രാജാവ്","rani":"റാണി","mantri":"മന്ത്രി","senapati":"സേനാപതി","daroga":"കോത്വാൾ","sipahi":"സിപായി","chor":"കള്ളൻ","daku":"കൊള്ളയാളി"},"calls":{"mantri":"മന്ത്രി, കള്ളനെ കണ്ടെത്തൂ!","sipahi":"സിപായി, കള്ളനെ പിടിക്കൂ!"},"quote":"ഞാനാണ് രാജാവ്!"});
