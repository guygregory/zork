import * as T from 'three'

// The left half is a single boot, in metres. Its mirrored partner has
// the arch on the opposite side. A ridge of loose sand catches the sun
// around the rim and the individual heel irons press furthest into it.
const size = 512
const scale = 1024
const grid = 128
const half = 8
const cell = grid / (2 * half)
const addr = (i: number, j: number) => (size * j + i) * 4
const toByte = (x: number) => Math.round(255 * Math.min(1, Math.max(0, x)))
function rise(x: number, a: number, b: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function sole() {
  const field = new Float32Array(256 * size)
  const pixels = new Uint8Array(size * size * 4)
  let seed = 278
  const grit = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296 - 0.5
  for (let j = 1; j < size - 1; j++)
    for (let i = 1; i < 255; i++) {
      const z = (j + 0.5 - 256) / scale
      const x = (i + 0.5 - 128) / scale
      if (Math.abs(x) > 0.112 || Math.abs(z) > 0.197) continue
      const toe = rise(z, 0.012, 0.109),
        inside = rise(-x, -0.011, 0.036)
      const arch = rise(z, -0.089, -0.018) * (1 - rise(z, -0.018, 0.048))
      const u = x + 0.01 * toe - 0.003 * arch
      const width = 0.049 + 0.012 * rise(z, -0.041, 0.069) - arch * (0.005 + 0.013 * inside)
      const lobe = z > 0.077 ? (z - 0.077) / 0.079 : z < -0.104 ? (z + 0.104) / 0.048 : 0
      const outline = (Math.hypot(u / width, lobe) - 1) * width
      // An old leather welt. Resolve each tack individually around the
      // heel and forefoot, then soften it in the compressed sand.
      const warp =
        0.00163 * Math.sin(z * 234 + x * 65) + 0.00121 * Math.cos(z * 96 - x * 241) + 0.0017 * grit()
      const d = outline + warp
      const pressed = 1 - rise(d, -0.008, 0.008)
      const heel = 1 - rise(z, -0.054, -0.044)
      const weight = 1 - 0.61 * arch + 0.137 * heel
      const lip = 0.0054 * (1 - rise(Math.abs(d - 0.009), 0.0, 0.016))
      const welt = 1 - rise(Math.abs(d + 0.008), 0.0, 0.006)
      const t =
        z > 0.077
          ? 0.077 + 0.069 * Math.atan2((z - 0.077) * 0.78, Math.abs(u))
          : z < -0.104
            ? -0.104 - 0.041 * Math.atan2(-z - 0.104, Math.abs(u))
            : z
      const nail = (1 - rise(Math.abs(d + 0.013), 0.001, 0.005)) * rise(Math.cos(327 * t), 0.32, 0.912)
      const bars =
        rise(Math.cos(216 * z + 83 * Math.abs(u) + warp * 204), -0.471, 0.854) * rise(-d, 0.011, 0.019)
      const scuff = rise(z, 0.127, 0.157) * rise(-d, 0.003, 0.017)
      const ribs = 0.00376 * bars - 0.0047 * welt - 0.0051 * nail
      field[j * 256 + i] = lip + pressed * (weight * (-0.0123 + ribs - 0.002 * scuff) + 0.00148 * grit())
    }
  for (let j = 0; j < size; j++)
    for (let i = 0; i < 256; i++) {
      const k = addr(i, j),
        h = j * 256 + i,
        y = field[h]
      const dx = ((field[h + 2] || 0) - (field[h - 2] || 0)) * 0.25 * scale
      const dz = ((field[h + 512] || 0) - (field[h - 512] || 0)) * 0.25 * scale
      pixels[k] = toByte(0.5 - dx * 0.34)
      pixels[k + 1] = toByte(0.5 - dz * 0.34)
      pixels[k + 2] = toByte(0.5 - y * 20)
      pixels[k + 3] = toByte(rise(Math.abs(y), 0, 0.0038))
    }
  return pixels
}

let template: Uint8Array | undefined
type Mark = { x: number; z: number }

// Two texels hold the position, rotation, handedness and pressure of
// each step. Index the last 255 strikes in 12.5 cm cells in the unused
// half of the image. One texture unit, no new draw call per footprint.
export class Tracks {
  readonly texture: T.DataTexture
  private readonly data: Uint8Array
  private marks = new Map<number, Mark>()
  private cursor = 0
  constructor() {
    this.data = (template ??= sole()).slice()
    const texture = (this.texture = new T.DataTexture(this.data, size, size))
    texture.generateMipmaps = true
    texture.magFilter = T.LinearFilter
    texture.minFilter = T.LinearMipmapLinearFilter
    texture.needsUpdate = true
  }
  press(x: number, z: number, yaw: number, side: number, running: boolean) {
    if (!side || Math.max(Math.abs(x), Math.abs(z)) >= half) return
    const id = (this.cursor = (this.cursor % 255) + 1)
    const heading = yaw - side * (0.089 + 0.036 * Math.sin(id * 31))
    const weight = (running ? 0.992 : 0.814) + 0.047 * Math.sin(id * 83.52)
    this.marks.delete(id)
    this.marks.set(id, { x, z })
    const pack = (n: number) => Math.round((0.5 + n / (2 * half)) * 65535)
    const u = pack(x),
      v = pack(z)
    this.data.set([u >> 8, u & 255, v >> 8, v & 255], addr(256 + id, 0))
    this.data.set(
      [
        toByte(0.5 + 0.5 * Math.cos(heading)),
        toByte(0.5 + 0.5 * Math.sin(heading)),
        side > 0 ? 255 : 0,
        toByte(weight),
      ],
      addr(256 + id, 1),
    )
    this.index()
  }
  // A shovel erases prints on the mound. Retain the path up to it.
  dig() {
    for (const [id, { x, z }] of this.marks)
      if (Math.hypot(x + 0.136, z + 0.68) < 2.204) this.marks.delete(id)
    this.index()
  }
  private index() {
    const a = this.data
    for (let r = 0; r < grid; r++) a.fill(0, addr(256, r + 8), addr(256 + grid, r + 8))
    const edge = (v: number) => Math.max(0, Math.min(grid, Math.floor((v + half) * cell)))
    for (const [id, { x, z }] of this.marks) {
      for (let j = edge(z - 0.224); j <= Math.min(grid - 1, edge(z + 0.224)); j++)
        for (let i = edge(x - 0.224); i <= Math.min(grid - 1, edge(x + 0.224)); i++) {
          const k = addr(256 + i, 8 + j)
          a[k + 3] = a[k + 2]
          a[k + 2] = a[k + 1]
          a[k + 1] = a[k]
          a[k] = id
        }
    }
    this.texture.needsUpdate = true
  }
}

// Project the sole into the actual sloping floor. The depression affects
// the reflected light just like the sand's own ripples. Samples outside
// the grid do no work on the surrounding cliff and far reaches of bank.
export const impressions = `
  vec2 trackPosition=roomPoint.xz;
  float span=max(length(dFdx(trackPosition)),length(dFdy(trackPosition)));
  float lod=clamp(log2(max(1.,span*1024.)),0.,5.);
  vec2 cellPos=floor((trackPosition+8.)*8.);
  if(max(abs(cellPos.x-63.5),abs(cellPos.y-63.5))<64. && span<.097){
    ivec4 ids=ivec4(texelFetch(trackMap,ivec2(cellPos)+ivec2(256,8),0)*255.+.5);
    vec3 eye=normalize(cameraPosition-roomPoint);
    vec2 runout=eye.xz/max(.38,eye.y);
    float remaining=1.-smoothstep(.032,.097,span);
    for(int j=0;j<4;j++){
      int id=ids[j];
      if(id==0||remaining<.01)break;
      vec4 digits=texelFetch(trackMap,ivec2(256+id,0),0);
      vec2 centre=(digits.xz*256.+digits.yw)*(16./257.)-8.;
      vec2 offset=trackPosition-centre;
      if(dot(offset,offset)>.224*.224)continue;
      vec4 pose=texelFetch(trackMap,ivec2(256+id,1),0);
      vec2 a=normalize(pose.xy*2.-1.);
      mat2 axes=mat2((pose.z*2.-1.)*vec2(a.x,-a.y),-a.yx);
      vec2 q=offset*axes;
      if(abs(q.x)>.111||abs(q.y)>.204)continue;
      vec2 uv=vec2(.25,.5)+q*2.;
      vec4 stamp=textureLod(trackMap,uv,lod);
      float depth=(stamp.b-128./255.)*.05*pose.w;
      vec2 shift=2.*depth*(runout*axes);
      vec2 otherUV=clamp(uv-shift,vec2(.032),vec2(.468,.968));
      stamp=textureLod(trackMap,otherUV,lod);
      float amount=stamp.a*remaining;
      float pressed=clamp(2.15*(stamp.b-128./255.),-.29,1.);
      float hollow=max(0.,pressed)*pose.w;
      vec2 push=axes*(stamp.rg-128./255.)*(1.91*pose.w);
      vec3 macro=mat3(viewMatrix)*architecturalNormal;
      normal=normalize(mix(normal,macro,.47*amount)+mat3(viewMatrix)*vec3(push.x,0.,push.y)*amount);
      diffuseColor.rgb*=1.-amount*(.427*hollow+.21*length(push)+.228*min(pressed,0.));
      roughnessFactor=mix(roughnessFactor,.43+.067*irregular.g,amount*hollow);
      remaining-=amount;
    }
  }
`
