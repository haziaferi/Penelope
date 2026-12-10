// SPEC:R47 package.json "version" and the Android versionName must be the same X.Y.Z.
// With a tag argument (`node tools/check-versions.js v1.2.3`), the tag must match too.
// Exits 1 with a message when they differ. Standard library only.
const fs = require('node:fs');
const path = require('node:path');

// Returns the list of problems; empty when everything matches.
function versionProblems(pkgVersion, gradleText, tag) {
  const match = gradleText.match(/versionName\s+"([^"]+)"/);
  const versionName = match ? match[1] : null;
  const problems = [];
  if (!/^\d+\.\d+\.\d+$/.test(pkgVersion || '')) problems.push(`package.json version "${pkgVersion}" is not X.Y.Z`);
  if (versionName !== pkgVersion) problems.push(`versionName "${versionName}" differs from package.json "${pkgVersion}"`);
  if (tag && tag !== `v${pkgVersion}`) problems.push(`tag "${tag}" differs from v${pkgVersion}`);
  return problems;
}

if (require.main === module) {
  const root = path.join(__dirname, '..');
  const pkgVersion = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  const gradle = fs.readFileSync(path.join(root, 'android', 'app', 'build.gradle'), 'utf8');
  const tag = process.argv[2];
  const problems = versionProblems(pkgVersion, gradle, tag);
  if (problems.length) {
    problems.forEach(p => console.error(`SPEC:R47 ${p}`));
    process.exit(1);
  }
  console.log(`versions match: ${pkgVersion}${tag ? ` (${tag})` : ''}`);
}

module.exports = { versionProblems };
