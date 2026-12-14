/**
 * Global L17 — Japanese (ja) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l17-ja.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Japanese: Noto Sans JP, Western digits,
 * CJK line-break strict.
 */
'use strict';
const { main } = require('./lib/lang-pass');

main({
  lang: 'ja',
  name: 'Japanese',
  script: /[\u3040-\u30FF\u4E00-\u9FFF]/,
  banned: [
    [/[\uAC00-\uD7AF]/, 'Hangul'],
    [/[\u0D00-\u0D7F]/, 'Malayalam script'],
  ],
  terms: {
    Cancel: 'キャンセル',
    Save: '保存',
    Share: '共有',
    Delete: '削除',
    Settings: '設定',
    Profile: 'プロフィール',
    Send: '送信',
    Report: '報',
    Block: 'ブロック',
  },
  searchNative: ['ゲーム', '友だち', 'ニュース', 'チェス'],
  searchLatin: ['geemu', 'kensaku', 'nyuusu'],
  extra: async ({ assert, read, fmtFor }) => {
    const inn = fmtFor('ja', 'JP');
    assert(/^[\d,.\s\u00a0]+$/.test(inn.formatNumber(1234)) && !inn.localeUsesNativeDigits(), `digits: ja-JP renders 0–9 (${inn.formatNumber(1234)})`);
    const layout = read('public/src/js/core/i18n-layout.js');
    const css = read('public/src/styles/i18n.css');
    assert(/ja: \{ family: 'Noto Sans JP'/.test(layout) && /:root:lang\(ja\) \{ --font-script:/.test(css), 'fonts: Noto Sans JP');
    assert(/:root:is\(:lang\(ja\), :lang\(zh\)\) body \{ line-break: strict/.test(css), 'CJK scripts get line-break: strict');
  },
});
