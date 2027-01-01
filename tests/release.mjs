// Isolated release rehearsal. There is no connection to a GitHub remote.
// The subprocess can see only the fixture CLI, Node and Git on its PATH.
import { test } from 'node:test'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  copyFileSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  existsSync,
} from 'node:fs'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
test(
  'a release needs pushed sources, preserves its notes after a failed upload and cannot be duplicated',
  { skip: process.platform === 'win32' },
  () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'zork-publish-test-'))
    const file = (...names) => path.join(root, ...names)
    const cwd = file('fixture')
    const put = (name, data) => writeFileSync(path.join(cwd, name), data)
    try {
      for (const folder of [
        'fixture',
        'bin',
        'fixture/docs',
        'fixture/docs/assets',
        'fixture/public',
        'fixture/src',
        'fixture/screenshots',
      ])
        mkdirSync(file(folder))
      const env = { PATH: file('bin'), HOME: root, TMPDIR: root }
      const gitPath = execFileSync('which', ['git'], { encoding: 'utf8' }).trim()
      symlinkSync(gitPath, file('bin', 'git'))
      symlinkSync(process.execPath, file('bin', 'node'))
      const git = (...argv) => execFileSync(gitPath, argv, { cwd, env, encoding: 'utf8' }).trim()
      const call = (...args) => {
        const r = spawnSync(process.execPath, ['release.mjs', ...args], { cwd, env, encoding: 'utf8' })
        return { code: r.status, text: r.stdout + r.stderr }
      }
      // This stub accepts only the operations made by tools/release.mjs and
      // deliberately fails asset upload after recording a published release.
      writeFileSync(
        file('bin', 'gh'),
        `#!/usr/bin/env node
const fs=require('node:fs'), path=require('node:path')
const a=process.argv.slice(2)
const log=process.env.HOME+'/published.json'
const read=()=>JSON.parse(fs.readFileSync(log,'utf8'))
const show=j=>console.log(JSON.stringify(j))
const state=()=>JSON.parse(fs.readFileSync(process.env.HOME+'/remote.json','utf8'))
const arg=key=>a[a.indexOf(key)+1]
if(a[0]==='api'){
 const key=a[1].replace('repos/guygregory/zork/','')
 if(key==='commits/main') console.log(state().sha)
 else if(key==='commits/v9.8.7')show({sha:read().target_commitish})
 else if(key.startsWith('git/trees/')) show({tree:state().tree})
 else if(key==='releases/tags/v9.8.7')show(read())
 else throw Error('Unexpected API call '+a.join(' '))
}else if(a[0]==='release'){
 if(a[1]==='list')show(fs.existsSync(log)?[{tagName:read().tag_name}]:[])
 else if(a[1]==='create') {
  if(a.some(s=>s.endsWith('.zip')))throw Error('Separate uploads must follow publication')
  const data={tag_name:a[2],name:arg('--title'),target_commitish:arg('--target'),draft:false,prerelease:false,html_url:'offline',body:fs.readFileSync(arg('--notes-file'),'utf8'),assets:[]}
  fs.writeFileSync(log,JSON.stringify(data),{flag:'wx'})
  console.log('offline')
 }else if(a[1]==='upload'){
  if(!fs.existsSync(log))throw Error('Missing release')
  fs.writeFileSync(process.env.HOME+'/attempt.txt',a.join(' '))
  console.error('Simulated upload service unavailable')
  process.exit(1)
 }else throw Error('Unexpected release command')
}else throw Error('Unexpected command')
`,
        { mode: 0o755 },
      )
      copyFileSync('tools/release.mjs', file('fixture/release.mjs'))
      const version = '9.8.7'
      put('package.json', JSON.stringify({ version }))
      put('package-lock.json', JSON.stringify({ version, packages: { '': { version } } }))
      put(
        'CHANGELOG.md',
        '# Changelog\n\n## 9.8.7 — 2026-12-31\n\nTest adventure.\n\n### Changes\n\n- New room\n\n## 9.8.6 — 2026-11-01\n\nOld notes\n',
      )
      put('docs/index.html', '<script src="./assets/index-test.js"></script>')
      put('docs/assets/index-test.js', version)
      put('docs/CNAME', 'zork.guygregory.com')
      put('src/main.ts', 'export {}')
      put('screenshots/mobile-landscape.jpg', 'fixture')
      for (const f of ['zork.z3', 'LICENSE.txt', 'ifvms.txt', 'notices.txt'])
        for (const dir of ['docs', 'public']) put(dir + '/' + f, 'fixture')
      git('init', '-q', '-b', 'main')
      git('config', 'user.email', 'test@example.invalid')
      git('config', 'user.name', 'Offline fixture')
      git('add', '.')
      git('commit', '-qm', 'Fixture')
      git('remote', 'add', 'origin', cwd)
      const commit = git('rev-parse', 'HEAD')
      const tree = ['docs', 'src', 'screenshots', 'CHANGELOG.md'].map((name) => ({
        path: name,
        sha: git('rev-parse', 'HEAD:' + name),
      }))
      const main = (sha) => writeFileSync(file('remote.json'), JSON.stringify({ sha, tree }))
      const published = file('published.json')
      const preview = call()
      assert.equal(preview.code, 0, preview.text)
      assert.match(preview.text, /New room/)
      assert.match(preview.text, /Play on mobile or desktop/)
      assert.match(preview.text, /v9\.8\.7\/screenshots\/mobile-landscape\.jpg/)
      assert.doesNotMatch(preview.text, /Old notes/)
      assert.equal(existsSync(published), false)
      main('unrelated')
      const refused = call('--publish')
      assert.notEqual(refused.code, 0)
      assert.match(refused.text, /Push the tested version/)
      assert.equal(existsSync(published), false)
      main(commit)
      const result = call('--publish')
      assert.equal(result.code, 0, result.text)
      assert.match(result.text, /Separate upload failed/)
      assert.ok(existsSync(file('attempt.txt')))
      const data = JSON.parse(readFileSync(published, 'utf8'))
      assert.equal(data.target_commitish, commit)
      assert.equal(data.tag_name, 'v9.8.7')
      assert.ok(
        data.body.includes('v9.8.7/CHANGELOG.md') &&
          data.body.includes('tags/v9.8.7.zip') &&
          data.body.includes('New room'),
      )
      const folder = result.text.match(/Prepared release files in ([^\n]+)/)[1]
      const bundle = 'zork-3d-v9.8.7-web.zip'
      const digest = createHash('sha256')
        .update(readFileSync(path.join(folder, bundle)))
        .digest('hex')
      assert.equal(readFileSync(path.join(folder, 'SHA256SUMS'), 'utf8'), digest + '  ' + bundle + '\n')
      assert.equal(call('--verify').code, 0)
      const again = call('--publish')
      assert.notEqual(again.code, 0)
      assert.match(again.text, /already has a release/)
      assert.deepEqual(JSON.parse(readFileSync(published, 'utf8')), data)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  },
)
