/**
 * Japanese content for rajamantri — locale data kept out of the default (English) file.
 * Loaded by the server with the packs, and in the browser only when Japanese content is needed
 * (Japanese UI or a room whose content language is Japanese — see dangal/content-locales.js).
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else if (root.RajaMantriCore && typeof root.RajaMantriCore.applyLocale === 'function') root.RajaMantriCore.applyLocale('ja', data);
  else (root.__dangalPendingLocales = root.__dangalPendingLocales || []).push({ target: 'RajaMantriCore', lang: 'ja', data });
})(typeof self !== 'undefined' ? self : this, {"v":1,"lang":"ja","roles":{"raja":"ラージャ","rani":"ラーニー","mantri":"マントリー","senapati":"セーナーパティ","daroga":"ダローガー","sipahi":"シパーヒー","chor":"チョール","daku":"ダークー"},"calls":{"mantri":"マントリー、泥棒を見つけろ！","sipahi":"シパーヒー、泥棒を捕まえろ！"},"quote":"私がラージャだ！"});
