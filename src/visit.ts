import type * as T from 'three'

type Resource = T.BufferGeometry | T.Texture

// Keep deterministic artwork while the player handles props in this room.
// Ownership is separate from the global, size-limited library of downloads.
// The baking pass and inventory viewer use one-shot resources as before.
export function stockroom() {
  const entries = new Map<string, Resource>()
  const owned = new Set<Resource>()
  function keep<T extends Resource>(key: string, build: () => T): T {
    if (!entries.has(key)) {
      const item = build()
      entries.set(key, item)
      owned.add(item)
    }
    return entries.get(key) as T
  }
  function release() {
    owned.forEach((item) => item.dispose())
  }
  function clear() {
    release()
    entries.clear()
    owned.clear()
  }
  return { keep, has: (item: Resource) => owned.has(item), clear, release }
}

export type Stock = ReturnType<typeof stockroom>
export function reuse<T extends Resource>(k: { stock?: Stock }, key: string, build: () => T) {
  return k.stock ? k.stock.keep(key, build) : build()
}
