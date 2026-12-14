/**
 * Global L20 — Korean (ko) language pass.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-l20-ko.js
 *
 * Shared checks (scripts/lib/lang-pass.js) + Korean: Noto Sans KR, Western digits,
 * Hangul word-break keep-all.
 */
'use strict';
const { main } = require('./lib/lang-pass');

main({
  lang: 'ko',
  name: 'Korean',
  script: /[\uAC00-\uD7A3]/,
  banned: [
    [/[\u3040-\u30FF]/, 'Japanese kana'],
    [/[\u0900-\u097F]/, 'Devanagari'],
    [/[\u0C80-\u0CFF]/, 'Kannada script'],
  ],
  terms: {
    Cancel: '취소',
    Save: '저장',
    Share: '공유',
    Delete: '삭제',
    Settings: '설정',
    Profile: '프로필',
    Send: '보내기',
    Report: '신고',
    Block: '차단',
  },
  searchNative: ['게임', '친구', '뉴스', '체스'],
  searchLatin: ['geimu', 'nyuseu', 'chingu'], // romanised; chingu must appear in a ko: keyword list
  extra: async ({ assert, read, fmtFor }) => {
    const inn = fmtFor('ko', 'KR');
    assert(/^[\d,.\s\u00a0]+$/.test(inn.formatNumber(1234)) && !inn.localeUsesNativeDigits(), `digits: ko-KR renders 0–9 (${inn.formatNumber(1234)})`);
    const layout = read('public/src/js/core/i18n-layout.js');
    const css = read('public/src/styles/i18n.css');
    assert(/ko: \{ family: 'Noto Sans KR'/.test(layout) && /:root:lang\(ko\) \{ --font-script:/.test(css), 'fonts: Noto Sans KR');
    assert(/:root:lang\(ko\) body \{ word-break: keep-all/.test(css), 'Hangul gets word-break: keep-all');
  },
});
