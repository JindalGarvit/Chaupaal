/**
 * Global L16 — Chinese Simplified (zh) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l16-zh.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Noto Sans SC, CJK line-break strict, Western digits.
 * Latin product names stay Latin.
 */
'use strict';
const { main } = require('./lib/lang-pass');

main({
  lang: 'zh',
  name: 'Chinese',
  script: /[\u4E00-\u9FFF]/,
  banned: [
    [/[\u3040-\u30FF]/, 'Japanese kana'],
    [/[\uAC00-\uD7AF]/, 'Hangul'],
    // Distinctive Traditional forms only (定/息/文 are shared with Simplified).
    [/[設訊貼帳號]/, 'Traditional Chinese forms'],
  ],
  terms: {
    Cancel: '取消',
    Save: '保存',
    Share: '分享',
    Delete: '删除',
    Settings: '设置',
    Profile: '个人资料',
    Send: '发送',
    Report: '举报',
    Block: '屏蔽',
  },
  searchNative: ['游戏', '朋友', '新闻', '国际象棋'],
  searchLatin: ['youxi', 'pengyou', 'xinwen'],
  extra: async ({ assert, read, fmtFor }) => {
    const inn = fmtFor('zh', 'CN');
    assert(/^[\d,.\s\u00a0]+$/.test(inn.formatNumber(1234)) && !inn.localeUsesNativeDigits(), `digits: zh-CN renders 0–9 (${inn.formatNumber(1234)})`);
    const layout = read('public/src/js/core/i18n-layout.js');
    const css = read('public/src/styles/i18n.css');
    assert(/zh: \{ family: 'Noto Sans SC'/.test(layout) && /:root:lang\(zh\) \{ --font-script:/.test(css), 'fonts: Noto Sans SC');
    assert(/:root:is\(:lang\(ja\), :lang\(zh\)\) body \{ line-break: strict/.test(css), 'CJK scripts get line-break: strict');
  },
});
