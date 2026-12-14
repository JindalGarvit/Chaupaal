/**
 * Chinese Simplified content for games/rajamantri-core.js — role names and the guesser’s call — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Chinese Simplified content is needed
 * (Chinese UI or a room whose content language is Chinese — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('zh', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'zh', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"zh","roles":{"raja":"国王","rani":"王后","mantri":"大臣","senapati":"将军","daroga":"卫队长","sipahi":"卫兵","chor":"小偷","daku":"强盗"},"calls":{"mantri":"大臣，找出小偷！","sipahi":"卫兵，抓住小偷！"},"quote":"我是国王！"});
