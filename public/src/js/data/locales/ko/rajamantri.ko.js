/**
 * Korean content for games/rajamantri-core.js — role names and the guesser’s call — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Korean content is needed
 * (Korean UI or a room whose content language is Korean — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('ko', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'ko', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"ko","roles":{"raja":"왕","rani":"왕비","mantri":"대신","senapati":"장군","daroga":"경감","sipahi":"병사","chor":"도둑","daku":"산적"},"calls":{"mantri":"대신, 도둑을 찾아라!","sipahi":"병사, 도둑을 잡아라!"},"quote":"내가 왕이다!"});
