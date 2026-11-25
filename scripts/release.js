// Releases the version in package.json to the live demo deployment.
//
//   1. refuses to run with uncommitted changes or an existing tag
//   2. pushes the code to Apps Script
//   3. updates the existing web-app deployment, so the demo URL stays the same
//   4. tags the commit vX.Y.Z
//
// Run the tenant-isolation tests in Apps Script before releasing.
// Afterwards: git push && git push --tags, then create a GitHub release.

const { execSync } = require('child_process');
const pkg = require('../package.json');

const tag = 'v' + pkg.version;
const deploymentId = pkg.config && pkg.config.deploymentId;
const run = (command) => execSync(command, { stdio: 'inherit' });
const read = (command) => execSync(command, { encoding: 'utf8' }).trim();

if (!deploymentId) {
  console.error('Set config.deploymentId in package.json first.');
  process.exit(1);
}
if (read('git status --porcelain')) {
  console.error('Commit or stash your changes before releasing.');
  process.exit(1);
}
if (read('git tag --list ' + tag)) {
  console.error(tag + ' already exists. Bump the version in package.json and CHANGELOG.md first.');
  process.exit(1);
}

console.log('Releasing ' + tag + ' ...');
run('npx clasp push --force');
run('npx clasp deploy --deploymentId ' + deploymentId + ' --description "' + tag + '"');
run('git tag -a ' + tag + ' -m "Release ' + tag + '"');
console.log('\nDone. Now run: git push && git push --tags');
