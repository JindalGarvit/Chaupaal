/**
 * True when a test file is wired into npm test (package.json scripts.test or _testSteps).
 */
'use strict';
function testListed(pkg, fileBase) {
  const re = fileBase instanceof RegExp ? fileBase : new RegExp(String(fileBase).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const test = String((pkg.scripts && pkg.scripts.test) || '');
  if (re.test(test)) return true;
  const steps = (pkg.scripts && pkg.scripts._testSteps) || [];
  return steps.some((s) => re.test(String(s)));
}

function allListedTests(pkg) {
  const fromTest = String((pkg.scripts && pkg.scripts.test) || '').match(/test-[\w.-]+\.js/g) || [];
  const fromSteps = ((pkg.scripts && pkg.scripts._testSteps) || [])
    .join(' ')
    .match(/test-[\w.-]+\.js/g) || [];
  return [...new Set(fromTest.concat(fromSteps))];
}

module.exports = { testListed, allListedTests };
