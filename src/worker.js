import { game } from './vm.js'
let vm, bytes, engine
onmessage = async ({ data }) => {
  try {
    if (!bytes) {
      const base = data.base
      const [mod, res] = await Promise.all([
        import(/* @vite-ignore */ base + 'zvm.js'),
        fetch(base + 'zork.z3'),
      ])
      engine = self.ZVM
      bytes = new Uint8Array(await res.arrayBuffer())
    }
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
    postMessage({ error: String(e), stack: e.stack })
  }
}
