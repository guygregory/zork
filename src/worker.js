import { game } from './vm.js'
let vm, bytes, engine
let reading

async function read(base) {
  const [mod, res] = await Promise.all([import(/* @vite-ignore */ base + 'zvm.js'), fetch(base + 'zork.z3')])
  if (!res.ok) throw new Error('The story could not load. Please refresh and try again.')
  engine = self.ZVM
  const loaded = new Uint8Array(await res.arrayBuffer())
  if (loaded[0] !== 3 || loaded[3] !== 119 || loaded.length < 84000)
    throw new Error('This edition requires the Release 119 story.')
  bytes = loaded
}

onmessage = async ({ data }) => {
  try {
    // Start the story download alongside the graphics engine. Share an
    // in-flight request and create the machine only on the real first turn.
    if (!bytes) {
      reading ??= read(data.base).catch((error) => {
        reading = undefined
        throw error
      })
      await reading
    }
    if (data.prepare) return
    if (!vm || data.start) {
      vm = game(engine, bytes.slice())
      if (data.saved) {
        vm.send()
        vm.restore(data.saved)
      }
    }
    const message = vm.send(data.cmd)
    const state = vm.snapshot()
    postMessage({ message, state, save: state.quit ? null : vm.save() })
  } catch (e) {
    if (data.prepare) return
    postMessage({ error: String(e), stack: e.stack })
  }
}
