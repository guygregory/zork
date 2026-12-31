// Explicit release command for this repository. Previewing notes never writes
// to GitHub. Publishing attaches the exact static build from the pushed commit.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const repository = 'guygregory/zork'
const site = 'https://zork.guygregory.com/'
const repoUrl = 'https://github.com/' + repository
const version = JSON.parse(fs.readFileSync('package.json', 'utf8')).version
assert.match(version, /^\d+\.\d+\.\d+$/)
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'))
assert.equal(lock.version, version, 'Update the package lockfile version')
assert.equal(lock.packages[''].version, version, 'Update the root package in the lockfile')
const tag = 'v' + version
const args = process.argv.slice(2)
assert.ok(
  args.length === 0 || (args.length === 1 && args[0] === '--publish'),
  'Use --publish to create the release',
)
const changes = fs.readFileSync('CHANGELOG.md', 'utf8')
const latest = changes.split(/^## /m)[1]
assert.ok(latest?.startsWith(version + ' — '), 'Add the version and release date at the top of CHANGELOG.md')
const content = latest.slice(latest.indexOf('\n')).trim()
assert.ok(content.includes('### ') && content.includes('- '), 'Add release notes and a list of changes')
const title = 'Zork I 3D ' + tag
const notes =
  [
    '[Play the desktop game](' +
      site +
      ') · [Full changelog](' +
      repoUrl +
      '/blob/' +
      tag +
      '/CHANGELOG.md) · [Controls and licences](' +
      repoUrl +
      '/blob/' +
      tag +
      '/README.md)',
    content.replace(
      '\n\n### ',
      '\n\n![West of House in game](https://raw.githubusercontent.com/' +
        repository +
        '/' +
        tag +
        '/screenshots/west-of-house.jpg)\n\n### ',
    ),
    '### Run a local copy',
    'Download the web ZIP below and extract it. In the extracted folder run `python3 -m http.server 8080 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8080/). The game loads its worker, story and assets over HTTP. Saves are local to each site, so use Export and Import to transfer progress.',
  ].join('\n\n') + '\n'
if (!args.length) {
  console.log(title + '\n\n' + notes)
  process.exit(0)
}
const run = (tool, ...argv) =>
  execFileSync(tool, argv, { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 }).trim()
const git = (...argv) => run('git', ...argv)
const gh = (...argv) => run('gh', ...argv)
assert.equal(git('status', '--porcelain'), '', 'Commit the tested game and generated docs before publishing')
const commit = git('rev-parse', 'HEAD')
const entry = fs.readFileSync('docs/index.html', 'utf8').match(/src="\.\/assets\/(index-[^"]+\.js)"/)?.[1]
assert.ok(
  entry && fs.readFileSync('docs/assets/' + entry, 'utf8').includes(version),
  'Regenerate docs for this version',
)
assert.equal(fs.readFileSync('docs/CNAME', 'utf8').trim(), new URL(site).hostname)
for (const f of ['zork.z3', 'LICENSE.txt', 'ifvms.txt', 'notices.txt']) {
  assert.ok(
    fs.readFileSync('docs/' + f).equals(fs.readFileSync('public/' + f)),
    'Rebuild docs to include ' + f,
  )
}
assert.equal(
  gh('api', 'repos/' + repository + '/commits/main', '--jq', '.sha'),
  commit,
  'Push the tested version to main first',
)
const refs = git('ls-remote', '--tags', 'origin', 'refs/tags/' + tag, 'refs/tags/' + tag + '^{}')
if (refs)
  assert.equal(
    refs.split('\n').at(-1).split(/\s/)[0],
    commit,
    'The version tag belongs to a different commit',
  )
const releases = JSON.parse(
  gh('release', 'list', '--repo', repository, '--limit', '100', '--json', 'tagName'),
)
assert.ok(!releases.some((r) => r.tagName === tag), 'This version already has a release')
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'zork-release-'))
const output = (name) => path.join(folder, name)
const bundle = 'zork-3d-' + tag + '-web.zip'
git(
  'archive',
  '--format=zip',
  '--mtime=' + git('show', '-s', '--format=%cI', commit),
  '--output=' + output(bundle),
  'HEAD:docs',
  '--',
  '.',
  ':(exclude)CNAME',
)
fs.writeFileSync(output('CHANGELOG.md'), changes)
fs.writeFileSync(output('notes.md'), notes)
const digest = createHash('sha256')
  .update(fs.readFileSync(output(bundle)))
  .digest('hex')
fs.writeFileSync(output('SHA256SUMS'), digest + '  ' + bundle + '\n')
console.log('Prepared release files in ' + folder)
console.log(
  gh(
    'release',
    'create',
    tag,
    '--repo',
    repository,
    '--target',
    commit,
    '--title',
    title,
    '--notes-file',
    output('notes.md'),
    output(bundle),
    output('CHANGELOG.md'),
    output('SHA256SUMS'),
  ),
)
