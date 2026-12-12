// Runs tests/penelope-cases.js under Node's built-in test runner: `node --test "tests/*.test.js"`.
// No test dependency is installed (SPEC:R52).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { penelopeCases } = require('./penelope-cases.js');

const jsDir = path.join(__dirname, '..', 'www', 'js');
const sources = {};
for (const name of ['queue-engine.js', 'export-import.js', 'markdown.js', 'notifications.js']) {
  sources[name] = fs.readFileSync(path.join(jsDir, name), 'utf8');
}

for (const [name, fn] of penelopeCases(sources, assert)) {
  test(name, fn);
}
