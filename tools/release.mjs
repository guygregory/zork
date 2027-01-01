// Explicit release command for this repository. Previewing notes never writes
// to GitHub. Create and verify the release before attempting optional uploads.
// Every tagged source archive contains a ready-to-run game in docs/.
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
const [mode] = args
assert.ok(
  args.length === 0 || (args.length === 1 && ['--publish', '--verify', '--bundle'].includes(mode)),
  'Use --publish, --bundle or --verify',
)
const archiveUrl = repoUrl + '/archive/refs/tags/' + tag + '.zip'
const changelogUrl = repoUrl + '/blob/' + tag + '/CHANGELOG.md'
const raw = 'https://raw.githubusercontent.com/' + repository + '/' + tag
const changes = fs.readFileSync('CHANGELOG.md', 'utf8')
const latest = changes.split(/^## /m)[1]
assert.ok(latest?.startsWith(version + ' — '), 'Add the version and release date at the top of CHANGELOG.md')
const content = latest.slice(latest.indexOf('\n')).trim()
assert.ok(content.includes('### ') && content.includes('- '), 'Add release notes and a list of changes')
const title = 'Zork I 3D ' + tag
const notes =
  [
    '[Play on mobile or desktop](' +
      site +
      ') · [Full changelog](' +
      changelogUrl +
      ') · [Controls and licences](' +
      repoUrl +
      '/blob/' +
      tag +
      '/README.md)',
    content.replace(
      '\n\n### ',
      '\n\n![West of House with the mobile controls](' + raw + '/screenshots/mobile-landscape.jpg)\n\n### ',
    ),
    '### Run a local copy',
    'Download the [' +
      tag +
      ' ZIP](' +
      archiveUrl +
      ') and extract it. Open the **docs** folder in the extracted project. It holds the complete, built game. Run `python3 -m http.server 8080 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8080/). The game loads its worker, story and assets over HTTP. Saves are local to each site, so use Export and Import to transfer progress.',
    '[Read the full changelog](' + changelogUrl + ') · [Download CHANGELOG.md](' + raw + '/CHANGELOG.md)',
  ].join('\n\n') + '\n'
if (!args.length) {
  console.log(title + '\n\n' + notes)
  process.exit(0)
}
const run = (tool, ...argv) =>
  execFileSync(tool, argv, { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 }).trim()
const git = (...argv) => run('git', ...argv)
const gh = (...argv) => run('gh', ...argv)
const api = (endpoint) => JSON.parse(gh('api', 'repos/' + repository + '/' + endpoint))
function verify(expectedCommit) {
  const release = api('releases/tags/' + tag)
  const target = api('commits/' + tag).sha
  if (expectedCommit)
    assert.equal(target, expectedCommit, 'The release tag does not match the published commit')
  assert.equal(release.tag_name, tag)
  assert.equal(release.name, title)
  assert.equal(release.draft, false)
  assert.equal(release.prerelease, false)
  assert.equal(
    release.body.replaceAll('\r\n', '\n').trim(),
    notes.trim(),
    'The public release notes do not match this changelog',
  )
  const tree = api('git/trees/' + target).tree
  for (const name of ['docs', 'src', 'CHANGELOG.md', 'screenshots']) {
    assert.equal(
      tree.find((item) => item.path === name)?.sha,
      git('rev-parse', 'HEAD:' + name),
      name + ' differs from the release',
    )
  }
  console.log('Verified ' + release.html_url + ' at ' + target)
  console.log('Download ' + archiveUrl + ' and open the docs folder.')
  console.log('Separate attachments: ' + (release.assets.map((a) => a.name).join(', ') || 'none'))
}
if (mode === '--verify') {
  verify()
  process.exit(0)
}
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
if (mode === '--publish') {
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
}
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
if (mode === '--bundle') process.exit(0)
// Uploading files uses a separate GitHub host. Failure there must never
// undo the release or leave its tag and player-facing notes unpublished.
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
  ),
)
verify(commit)
try {
  gh(
    'release',
    'upload',
    tag,
    '--repo',
    repository,
    output(bundle),
    output('CHANGELOG.md'),
    output('SHA256SUMS'),
  )
} catch {
  console.warn(
    'The release is public. Separate upload failed. Check the assets before retrying. The tagged ZIP and changelog links remain available.',
  )
  process.exit(0)
}
const files = api('releases/tags/' + tag).assets
for (const name of [bundle, 'CHANGELOG.md', 'SHA256SUMS']) {
  const asset = files.find((item) => item.name === name)
  assert.equal(asset?.state, 'uploaded', name + ' is missing')
  assert.equal(asset.size, fs.statSync(output(name)).size)
  if (asset.digest)
    assert.equal(
      asset.digest,
      'sha256:' +
        createHash('sha256')
          .update(fs.readFileSync(output(name)))
          .digest('hex'),
    )
}
console.log('Verified optional release files.')
