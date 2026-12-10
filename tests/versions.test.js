// SPEC:R47 the version check must fail when package.json, versionName or the tag differ.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { versionProblems } = require('../tools/check-versions.js');

const gradle = (v) => `defaultConfig {\n    versionCode 1\n    versionName "${v}"\n}\n`;

test('SPEC:R47 matching versions pass', () => {
  assert.deepEqual(versionProblems('1.2.3', gradle('1.2.3')), []);
  assert.deepEqual(versionProblems('1.2.3', gradle('1.2.3'), 'v1.2.3'), []);
});

test('SPEC:R47 a versionName that differs from package.json fails', () => {
  assert.equal(versionProblems('1.2.3', gradle('1.2.4')).length, 1);
});

test('SPEC:R47 a tag that differs from the version fails', () => {
  assert.equal(versionProblems('1.2.3', gradle('1.2.3'), 'v1.3.0').length, 1);
});

test('SPEC:R47 a version that is not X.Y.Z fails', () => {
  assert.ok(versionProblems('1.0', gradle('1.0')).length >= 1);
});

test('SPEC:R47 the repository itself passes', () => {
  const root = path.join(__dirname, '..');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  const text = fs.readFileSync(path.join(root, 'android', 'app', 'build.gradle'), 'utf8');
  assert.deepEqual(versionProblems(pkg, text), []);
});

test('SPEC:R47 the command exits 1 on a wrong tag', () => {
  const script = path.join(__dirname, '..', 'tools', 'check-versions.js');
  assert.throws(() => execFileSync(process.execPath, [script, 'v0.0.0'], { stdio: 'pipe' }), (e) => e.status === 1);
});
