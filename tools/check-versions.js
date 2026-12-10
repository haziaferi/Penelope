// SPEC:R47 package.json "version" and the Android versionName must be the same X.Y.Z.
// With a tag argument (`node tools/check-versions.js v1.2.3`), the tag must match too.
// Exits 1 with a message when they differ. Standard library only.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pkgVersion = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const gradle = fs.readFileSync(path.join(root, 'android', 'app', 'build.gradle'), 'utf8');
const match = gradle.match(/versionName\s+"([^"]+)"/);
const versionName = match ? match[1] : null;

const problems = [];
if (!/^\d+\.\d+\.\d+$/.test(pkgVersion || '')) problems.push(`package.json version "${pkgVersion}" is not X.Y.Z`);
if (versionName !== pkgVersion) problems.push(`versionName "${versionName}" differs from package.json "${pkgVersion}"`);
const tag = process.argv[2];
if (tag && tag !== `v${pkgVersion}`) problems.push(`tag "${tag}" differs from v${pkgVersion}`);

if (problems.length) {
  problems.forEach(p => console.error(`SPEC:R47 ${p}`));
  process.exit(1);
}
console.log(`versions match: ${pkgVersion}${tag ? ` (${tag})` : ''}`);
