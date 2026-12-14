#!/usr/bin/env node
/**
 * Windows-safe test runner (avoids "command line is too long" on npm test).
 * Reads the list from package.json scripts._testSteps, or falls back to parsing
 * the historical &&-chained scripts.test if _testSteps is absent.
 */
'use strict';
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

function steps() {
  if (Array.isArray(pkg.scripts._testSteps) && pkg.scripts._testSteps.length) {
    return pkg.scripts._testSteps;
  }
  const t = String(pkg.scripts.test || '');
  // If test already points here, require _testSteps
  if (/run-tests\.js/.test(t) && !pkg.scripts._testSteps) {
    console.error('package.json scripts._testSteps missing');
    process.exit(1);
  }
  return t
    .split(/\s*&&\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const list = steps();
let failed = 0;
for (const step of list) {
  console.log('\n›', step);
  const parts = step.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
  const cmd = parts[0];
  const args = parts.slice(1).map((a) => a.replace(/^"(.*)"$/, '$1'));
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: false, env: process.env });
  if (r.status !== 0) {
    failed++;
    console.error('FAILED:', step, 'exit', r.status);
    process.exit(r.status || 1);
  }
}
console.log('\nAll', list.length, 'steps passed.');
process.exit(0);
