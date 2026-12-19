/**
 * Global soak — IME composition guard + legal draft banners for finished language packs.
 *   node -r ./scripts/lib/i18n-node-shim.js scripts/test-global-soak-ime-legal.js
 *
 * Device residual (not automated): Android Chrome + iPhone Safari journeys in each shipped language.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

let passes = 0;
let failures = 0;
function assert(cond, msg) {
  if (cond) {
    passes++;
    console.log('  ✓ ' + msg);
  } else {
    failures++;
    console.log('  FAIL ' + msg);
  }
}

/** Finished UI packs (100% keys). Extend as language passes ship. */
const FINISHED = ['hi', 'ur', 'bn', 'ta', 'te', 'mr', 'pa', 'es', 'zh', 'fr', 'ja', 'ml', 'kn', 'ko', 'de', 'id', 'pt', 'ar'];

function loadEn() {
  const ctx = { window: {} };
  vm.runInNewContext(read('public/src/i18n/en.js'), ctx);
  return ctx.window.CHAUPAAL_I18N_EN;
}

function pack(lang) {
  return JSON.parse(read(`public/src/i18n/${lang}.json`));
}

function runIme() {
  console.log('\nIME composition Enter guard');
  const layout = read('public/src/js/core/i18n-layout.js');
  assert(/compositionstart/.test(layout) && /compositionend/.test(layout), 'compositionstart/end tracked');
  assert(/isComposing/.test(layout) && /keyCode === 229/.test(layout), 'isComposing + keyCode 229 handled');
  assert(/stopImmediatePropagation/.test(layout), 'confirming Enter does not reach submit handlers');
  assert(/AppleWebKit/.test(layout) && /Android/.test(layout), 'Safari-only heuristics; Android uses isComposing');

  const listeners = [];
  const doc = {
    readyState: 'complete',
    addEventListener(type, fn, opts) {
      listeners.push({ target: 'document', type, fn, opts });
    },
    querySelectorAll: () => [],
    head: { appendChild() {} },
    createElement: () => ({ dataset: {}, rel: '', href: '' }),
  };
  const winListeners = [];
  const ctx = {
    window: {
      addEventListener(type, fn, opts) {
        winListeners.push({ type, fn, opts });
      },
    },
    document: doc,
    navigator: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15' },
    performance: { now: () => 1000 },
    fetch: () => Promise.resolve({ ok: false }),
    normalizeLang: (c) => c,
    currentLang: 'ja',
    console: { log() {}, warn() {}, error() {} },
  };
  vm.createContext(ctx);
  vm.runInContext(layout, ctx);

  const keydown = [...winListeners, ...listeners].find((l) => l.type === 'keydown');
  assert(!!keydown, 'keydown IME guard attached');

  let stopped = false;
  const fakeEvent = (extra) => {
    stopped = false;
    return Object.assign(
      {
        key: 'Enter',
        keyCode: 13,
        isComposing: false,
        stopImmediatePropagation() {
          stopped = true;
        },
        preventDefault() {},
      },
      extra
    );
  };

  keydown.fn(fakeEvent({ isComposing: true }));
  assert(stopped, 'Safari: Enter while isComposing is swallowed');

  stopped = false;
  keydown.fn(fakeEvent({ isComposing: false, keyCode: 229 }));
  assert(stopped, 'Safari: keyCode 229 Enter is swallowed');

  // Android UA — only isComposing should stop
  const ctxA = {
    window: {
      addEventListener(type, fn) {
        this._kd = type === 'keydown' ? fn : this._kd;
      },
      _kd: null,
    },
    document: {
      readyState: 'complete',
      addEventListener() {},
      querySelectorAll: () => [],
      head: { appendChild() {} },
      createElement: () => ({ dataset: {} }),
    },
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36' },
    performance: { now: () => 1000 },
    fetch: () => Promise.resolve({ ok: false }),
    normalizeLang: (c) => c,
    currentLang: 'ja',
    console: { log() {}, warn() {}, error() {} },
  };
  vm.createContext(ctxA);
  vm.runInContext(layout, ctxA);
  let stoppedA = false;
  ctxA.window._kd(
    Object.assign(fakeEvent({ isComposing: false }), {
      stopImmediatePropagation() {
        stoppedA = true;
      },
    })
  );
  assert(!stoppedA, 'Android: plain Enter after composition is not swallowed');
  ctxA.window._kd(
    Object.assign(fakeEvent({ isComposing: true }), {
      stopImmediatePropagation() {
        stoppedA = true;
      },
    })
  );
  assert(stoppedA, 'Android: Enter while isComposing is swallowed');
}

function runLegal() {
  console.log('\nLegal draft banners (finished packs)');
  const en = loadEn();
  assert(!!en['legal.draft_banner'] && !!en['legal.draft_footer'], 'en has legal.draft_banner + draft_footer');
  for (const lang of FINISHED) {
    const p = pack(lang);
    const banner = p['legal.draft_banner'];
    const footer = p['legal.draft_footer'];
    assert(!!banner && banner !== en['legal.draft_banner'], `${lang}: legal.draft_banner translated`);
    assert(!!footer && footer !== en['legal.draft_footer'], `${lang}: legal.draft_footer translated`);
    assert(!/Draft — requires legal review/i.test(banner + ' ' + footer), `${lang}: English draft phrase not left raw`);
  }
}

function runDeviceResidual() {
  console.log('\nDevice residual (documented)');
  assert(true, 'Hardware soak still required: Android Chrome + iPhone Safari per shipped language (signup, chat, Khoj IME, legal screens)');
}

async function main() {
  runIme();
  runLegal();
  runDeviceResidual();
  console.log(`\n${passes} passed, ${failures} failed`);
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
