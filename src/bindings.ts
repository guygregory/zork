import * as T from 'three'

// Each line follows one shelf of the two cases, bottom up. A vertical
// stroke is a line break in the binder's type. Width is limited to the die.
export const shelves = [
  'IRON,BRIDGES,OF|STONE,THE|WOOD|TURNER,PIERS,ON|ARCHES,LOADS,THE|OLD DAM,GRANITE,MILLS,THE|MASON,SAWS|& ADZES,TIMBER,MINES,NEW|ALLOYS,BY|STEAM,MAKING|GLASS,COMBS|& GEARS',
  'ATLAS,THE|WHITE|CLIFFS,ARAGAIN,TRAVELS,IN|CANYONS,LOST|ROADS,THE|NORTH|WOODS,FLATHEAD|LAKE,THE|GREAT|SEA,FORDS,SURVEY,CHARTS,EAST|OF HERE,THE|LOW|PASSES,MAPS,VALLEYS,PORTS,THE|DARK|CONTINENT,ISLES',
  'OF|FLASH|FLOODS,DIKES,WATER,CURRENTS,EDDY|& FLOW,LOCKS,THE|DEEP|CHANNEL,FOG,TIDES,SOUNDINGS,BUOYS,ESTUARIES,ON|RAIN,GLACIERS,RIVERS,WELLS,SALT,THE|HIDDEN|STREAM',
  'DAWN,THE|NIGHT|SKY,ECLIPSES,PLANETS,SKY|CHARTS,THE|SUN,REVOLU-|TIONS,NORTH|STAR,ORBIT,COMETS,WINTER,SUMMER,MORNING|STARS,ZENITH,THE|MOON,AZURE,HOURS,SHADOW,HEAT,OF|LIGHT,THE|SPHERE',
  'FLORA,OAK|& ASH,MOSS,THE|BEECH,ALPINE|BLOOMS,FERNS,APPLE|TREES,HERBS|& ROOTS,HEDGES,INDOOR|PLANTS,THE|MEADOW,WILD|ROSES,SEEDS,A|GARDEN|YEAR,VINES,IN|SPRING,LEAVES,WOODLAND|FUNGI',
  'THE|STAG,BATS,HOUNDS,OF|BIRDS,CROWS,WINGS,PLUMAGE,THE|CANARY,BEES,THE|NEST,INSECTS,SONG,OWLS,THE|HUNT,HAWKS,OF|HORSES,GAME,FOREST|KIND,DEEP|FISH',
  'THE|OLD|EMPIRE,THE|NEW|EMPIRE,THE|LAST|KING,FLATHEAD|DYNASTY,SEALS,ACTS,RECORDS,THE|HALLS,TREASURY,LOST|CITIES,LIFE|AT|COURT,LAW,G.U.E.,DECREES,HERALDS,ARMOUR',
  'BALLADS,SONNETS,SONGS|OF|DUSK,LYRICS,FOUR|CANTOS,SONGS|OF|DAWN,THE|TOWER,ODES,RIDDLES,POEMS,TALES,THE|THIEF,VERSE,EPICS,PLAYS,THE|STAGE,MASQUES,THE|BARD,HYMNS,MUSIC',
  'LETTERS,THE|POST,ON|INK,PAPER,TYPE,THE|PRINTER,ON|BINDING,SPINES,THE|PEN,WORDS,NAMES,SPEECH,SCRIPTS,SIGNS',
  'RECIPES,THE|GOOD|TABLE,DRIED|FRUIT,CAKES,THE|ETIQUETTE|OF TEA,GRAINS,SPRING|SALADS,THE|KITCHEN,STEWS,SOUP,THE|LARDER,PIES,OF|SUGAR,TEA,THE|BAKER,BREAD,OLIVES,HONEY,THE|CELLAR,WINES,AT|DINNER,SPICES',
  'THE|CLOCK,WHISTLES,THE|CABINET,LAMPS,THE|GOBLET,DIAMONDS,THE|JADE|SEAL,CRYSTAL,RARE|METALS,GEMS,PEARLS,WOOD|& IVORY,STONE|FIGURES,SWORDS,THE|RUG,LEATHER,THE|KEY,RELICS',
  'LEGENDS,OF|TROLLS,THE|CYCLOPS,ODYSSEUS,TALL|TALES,THE|WOODEN|HOUSE,UNSEEN|THINGS,BENEATH|THE|BARROW,WHISPERS,THE|OLD|MIRROR,A|LITTLE|MAGIC,MAZES,THE|WISH,THE|FATES,DREAMS,THE|SILENT|GROVE,SECRETS,MYTHS,THE|END',
].map((line) => line.split(','))

// The reading room has two runs of books. Set a spine over each sewn
// page block and shade all of the covers on one shelf in a single draw.
export type Volume = {
  x: number
  y: number
  z: number
  width: number
  height: number
  roll: number
  die: number
  label: number
  tint: number
  end: number
  tier: number
}

const colors = [0xb77949, 0xac5641, 0xbd4432, 0x526579, 0xebaa62, 0x527563, 0xc58545]

// A new passage behind the case changes the number of broken slats
// in the wall. Its random stream must not also reshuffle these shelves.
export function shelving(side: number) {
  let seed = side < 0 ? 75 : 269
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const first = side < 0 ? 0 : shelves.slice(0, 6).flat().length
  const books: Volume[] = []
  for (let tier = 0; tier < 6; tier++) {
    let offset = -0.991
    while (offset < 0.889) {
      const width = Math.min(1.002 - offset, random() * 0.083 + 0.045)
      const height = 0.232 + random() * 0.144
      const gap = random() < 0.074
      const x = offset + width * 0.5
      const z = 0.018 + random() * 0.051
      const roll = gap && offset + width + 0.099 < 1 ? -0.24 : 0
      const y = 0.187 + tier * 0.445 + Math.abs(Math.sin(roll)) * width * 0.5
      const tint = colors[Math.floor(random() * colors.length)]
      const die = Math.floor(random() * 32)
      const label = first + books.length
      const end = 0.147 - Math.min(0.032, width * 0.366)
      books.push({ x, y, z, width, height, roll, die, tint, end, tier, label })
      offset += width + 0.007 + (gap ? 0.134 : 0)
    }
  }
  return books
}

// Preserve large dies for the ornamental patterns. Titles only need a
// strip of the leather, so 222 individual stamps and all 12 sets of
// furniture fit on a single atlas smaller than 2048 on its longest side.
const titles = shelves.flat()
const width = 128,
  height = 448,
  cols = 12
const across = 16,
  plateWidth = 96,
  plateHeight = 112
const atlasHeight = height + Math.ceil(titles.length / across) * plateHeight
const hubs = [
  [0.12, 0.48, 0.756, 0.873],
  [0.089, 0.217, 0.743, 0.896],
  [0.157, 0.386, 0.786],
  [0.11, 0.464, 0.806, 0.903],
]

// R = gold leaf, G = separate dyed label, B = blind tooling. The masks
// share a mip chain so thin lettering fades to the leather at a distance.
export function dies() {
  const paper = document.createElement('canvas')
  paper.width = width * cols
  paper.height = atlasHeight
  const c = paper.getContext('2d')!
  const gold = '#ff0000',
    label = '#00ff00',
    blind = '#0000ff'
  c.fillStyle = 'black'
  c.fillRect(0, 0, paper.width, paper.height)
  for (let die = 0; die < cols; die++) {
    c.save()
    c.translate(width * ((die % cols) + 0.5), height * Math.floor(die / cols) + 14)
    const style = die % 4
    const rules = (top: number, bold: number, tone: string) => {
      c.fillStyle = tone
      c.fillRect(-53, top - bold * 0.5, 106, bold)
    }
    for (const y of hubs[style]) {
      const at = (1 - y) * 420
      rules(at, 17, blind)
      rules(at, 12, 'black')
      if (style === 1) rules(at, 6, gold)
      if (style !== 2) for (const d of [-1, 1]) rules(at + 4 * d, 1.9, gold)
    }
    const center = 160,
      half = 43
    if ((die & 4) === 0) {
      c.fillStyle = label
      c.fillRect(-54, center - half, 108, half * 2)
      for (const d of [-1, 1]) rules(center + d * (half - 3), 2, gold)
    }
    c.fillStyle = gold
    c.lineWidth = 2
    c.strokeStyle = style === 1 ? blind : gold
    // Compass stars, wheat sprays and printer's ornaments.
    c.save()
    c.translate(0, style === 2 ? 296 : 282)
    if (die === 2 || die === 5 || die === 8) {
      const points = die === 2 ? 5 : die === 5 ? 8 : 4
      for (let i = 0; i < points; i++) {
        c.rotate((2 * Math.PI) / points)
        c.beginPath()
        c.ellipse(0, -17, 7, 15, 0, 0, Math.PI * 2)
        c.stroke()
      }
    } else if (die === 0 || die === 7) {
      c.rotate(Math.PI / 4)
      c.strokeRect(-18, -18, 36, 36)
      c.fillRect(-8, -8, 16, 16)
    } else if (die === 4 || die === 11) {
      for (const x of [-1, 1])
        for (let i = 0; i < 3; i++) {
          c.beginPath()
          c.moveTo(0, i * 11)
          c.lineTo(x * 24, i * 11 - 22)
          c.stroke()
        }
    } else if (die & 1) {
      for (const sign of [-1, 1]) {
        c.save()
        c.scale(sign, 1)
        c.beginPath()
        c.moveTo(-6, 32)
        c.quadraticCurveTo(28, 9, 17, -17)
        c.stroke()
        for (let i = 0; i < 5; i++) {
          c.beginPath()
          c.ellipse(15 - i * i * 0.72, 18 - 7 * i, 3.6, 9, -0.69, 0, Math.PI * 2)
          c.fill()
        }
        c.restore()
      }
    } else {
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4)
        c.beginPath()
        c.moveTo(-4, 0)
        c.lineTo(0, i % 2 ? 31 : 22)
        c.lineTo(4, 0)
        c.stroke()
      }
      c.beginPath()
      c.arc(0, 0, 14, 0, Math.PI * 2)
      c.stroke()
    }
    c.restore()
    if (die & 8)
      for (const y of [26, 389]) {
        for (let i = -3; i <= 3; i++) {
          c.beginPath()
          c.arc(i * 12, y, 2.45, 0, 2 * Math.PI)
          c.fill()
        }
      }
    c.restore()
  }
  c.fillStyle = gold
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  titles.forEach((title, i) => {
    const lines = title.split('|')
    const x = ((i % across) + 0.5) * plateWidth
    const y = height + (Math.floor(i / across) + 0.5) * plateHeight
    c.font = 'bold ' + (lines.length === 1 ? 28 : 23) + 'px Georgia, serif'
    lines.forEach((s, j) => c.fillText(s, x, y + (j - (lines.length - 1) * 0.5) * 23, 70))
  })
  const atlas = new T.CanvasTexture(paper)
  atlas.anisotropy = 4
  return atlas
}

export function bindings(books: Volume[]) {
  const positions: number[] = [],
    normals: number[] = [],
    skin: number[] = [],
    marks: number[] = [],
    color: number[] = [],
    indices: number[] = []
  for (const b of books) {
    const d = b.die
    const cx = Math.cos(b.roll),
      sy = Math.sin(b.roll)
    const u = (d * 0.477) % 1,
      v = (d * 0.243) % 1
    const hub = hubs[d % hubs.length]
    const tint = new T.Color(b.tint)
    const widthRadius = b.width * 0.5,
      depthRadius = 0.147 - b.end
    const core = b.end
    const steps = 8
    function vertex(
      x: number,
      y: number,
      z: number,
      nx: number,
      ny: number,
      nz: number,
      t: number,
      shade: number,
    ) {
      positions.push(b.x + cx * x - sy * y, b.y + sy * x + cx * y, b.z + z)
      const length = Math.hypot(nx, ny, nz)
      normals.push((cx * nx - sy * ny) / length, (sy * nx + cx * ny) / length, nz / length)
      skin.push(u + t * (b.width + 0.049) * 1.88, v + y * 1.88)
      marks.push(
        ((d % cols) + (8 + 112 * t) / width) / cols,
        1 - (14 + 420 * (1 - y / b.height)) / atlasHeight,
        ((b.label % across) + 0.5 + 0.94 * (t - 0.5)) / across,
        1 - (height + (Math.floor(b.label / across) + 0.5) * plateHeight) / atlasHeight,
      )
      color.push(tint.r * shade, tint.g * shade, tint.b * shade)
      return positions.length / 3 - 1
    }
    const profile = [
      [0, -0.0023, 1.1, 0.63],
      [0.002, 0.001, 0.37, 1.2],
      [0.006, 0, -0.12, 1],
    ]
    for (const y of hub) {
      const lift = b.height * y
      profile.push(
        [lift - 0.007, 0, 0, 0.71],
        [lift - 0.003, 0.0029, 0.72, 1],
        [lift + 0.003, 0.0029, -0.72, 1],
        [lift + 0.007, 0, 0, 0.71],
      )
    }
    profile.push(
      [b.height - 0.006, 0, 0.12, 1],
      [b.height - 0.002, 0.001, -0.37, 1.2],
      [b.height, -0.0023, -1.1, 0.63],
    )
    for (const [y, raise, slope, shade] of profile) {
      const cap = y === 0 || y === b.height
      const center = cap ? vertex(0, y, core, 0, y === 0 ? -1 : 1, 0, 0.5, 1) : -1
      for (let i = 0; i <= steps; i++) {
        const t = i / steps,
          theta = Math.PI * (t - 0.5)
        const s = Math.sin(theta),
          c = Math.cos(theta)
        const nx = s * depthRadius,
          nz = c * widthRadius
        const x = widthRadius * s,
          z = core + (depthRadius + raise) * c
        const a = vertex(x, y, z, nx, -nz * slope, nz, t, shade)
        if (i > 0 && y > 0) {
          const below = a - (steps + 1) - (cap ? 1 : 0)
          indices.push(below - 1, below, a, a, a - 1, below - 1)
        }
      }
      if (cap)
        for (let i = 1; i <= steps; i++) {
          const a = center + i
          indices.push(center, y === 0 ? a + 1 : a, y === 0 ? a : a + 1)
        }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(skin, 2))
  g.setAttribute('tooling', new T.Float32BufferAttribute(marks, 4))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setIndex(indices)
  return g
}

export const emboss = `
  #include <metalnessmap_fragment>
  vec3 printMask=texture2D(goldLeaf,pressUV.xy).rgb;
  float offset=clamp((1.-pressUV.y)*${atlasHeight}.0-174.,-46.,46.);
  vec2 lettering=vec2(pressUV.z,pressUV.w-offset/${atlasHeight}.0);
  printMask.r=max(printMask.r,texture2D(goldLeaf,lettering).r);
  // Small breaks in the leaf follow the pores in the actual leather.
  float intact=smoothstep(.066,.212,texture2D(map,vMapUv).g);
  float gilt=printMask.r*(.42+.54*intact);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.104,.019,.009),.76*printMask.g);
  diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.52*printMask.b),vec3(.963,.575,.211),gilt);
  metalnessFactor=mix(.018,.59,gilt);
  roughnessFactor=mix(roughnessFactor,.367,gilt);
`
