// These paths are checked against a clean West of House visit in
// test:landscape. Include only assets the room uses in every quality mode.
export function openingAssets() {
  const models = ['tree_small_02', 'dead_tree_trunk_02', 'rock_moss_set_01', 'shrub_02', 'fern_02']
  const packed = [
    'forest_leaves_02',
    'jolcham_oak_bark_01',
    'castle_wall_slates',
    'bark_brown_02',
    'mossy_rock',
    'brick_wall_005',
    'rust_coarse_01',
    'grey_roof_tiles_02',
    'weathered_planks',
    'dark_wood',
    'distressed_painted_planks',
    'green_metal_rust',
  ]
  const flat = ['forest_ground_04', 'grass_path_2', 'worn_planks']
  const maps = [
    ...packed.flatMap((m) => [m, m + '.nr']),
    ...flat.flatMap((m) => [m, m + '.n']),
    'marble_cliff_04',
    'tree1',
    'beech',
    'spruce',
    'tree0',
    'tree2',
    'table_mountain_2_puresky',
  ]
  return [
    ...models.map((m) => 'models/' + m + '.glb'),
    ...maps.map((m) => 'materials/' + m + '.webp'),
    // These data textures are fetched even on the direct rendering path.
    // Start them before the room starts constructing its meshes.
    'lighting/r64.webp',
    'skylight/s64.webp',
    'gloss/g64.webp',
    'shadows/l64.webp',
  ]
}

// The first visit can require dozens of compressed maps and models.
// Use the actual pending scene work. Keep fast turns and cache hits silent.
export function travelIndicator(world: HTMLElement) {
  const section = document.createElement('div')
  section.id = 'loading'
  const emblem = document.createElement('img')
  emblem.src = './star.svg'
  emblem.alt = ''
  const label = document.createElement('span')
  label.setAttribute('role', 'status')
  const bar = document.createElement('progress')
  bar.setAttribute('aria-label', 'Scene preparation')
  section.append(emblem, label, bar)
  // Only after New Game. These large files are always used at the west
  // door. Match the CORS mode of the real image and glTF requests so the
  // engine can reuse them as soon as its modules finish loading.
  const hints: HTMLLinkElement[] = []
  function openingScenery() {
    const preload = (href: string, as: string) => {
      const link = document.createElement('link')
      link.rel = 'preload'
      link.as = as
      link.crossOrigin = 'anonymous'
      link.fetchPriority = 'low'
      link.href = href
      document.head.append(link)
      hints.push(link)
    }
    for (const file of openingAssets()) preload('./' + file, file.endsWith('.glb') ? 'fetch' : 'image')
  }
  let timer = 0
  function end() {
    window.clearTimeout(timer)
    section.remove()
    for (const link of hints.splice(0)) link.remove()
    world.removeAttribute('aria-busy')
  }
  function begin(panel?: HTMLElement) {
    end()
    world.setAttribute('aria-busy', 'true')
    bar.removeAttribute('value')
    label.textContent = 'Preparing the world…'
    if (panel) panel.append(section)
    else timer = window.setTimeout(() => document.body.append(section), 475)
  }
  function progress(ready: number, total: number) {
    if (!total || ready === total) {
      label.textContent = 'Lighting the scene…'
      bar.removeAttribute('value')
    } else {
      if (ready === 0) label.textContent = 'Preparing the scene…'
      bar.max = total
      bar.value = ready
    }
  }
  return { begin, end, progress, openingScenery }
}
