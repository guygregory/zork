// Four successive foot strikes fit into the lifetime of a wave even at
// a sprint. Additional, fixed sources belong to the dripping caves.
const steps = 4

// Footprint and first water impulse share the same point on the ground.
export function footStrike(side: number, x: number, z: number, yaw: number) {
  const a = side * 0.123,
    b = 0.226
  return { u: x + a * Math.cos(yaw) - b * Math.sin(yaw), v: z - a * Math.sin(yaw) - b * Math.cos(yaw) }
}

export class Impacts {
  readonly waves: Float32Array
  readonly schedule: { height: number; fall: number; cycle: number; offset: number }[]
  private cursor = 0
  private previous: Float64Array
  constructor(sites: number[][] = [], random: () => number = Math.random) {
    this.waves = new Float32Array((steps + sites.length) * 4)
    this.previous = new Float64Array(sites.length).fill(NaN)
    this.schedule = sites.map(([x, height, z], i) => {
      const fall = Math.sqrt(height / 4.905)
      this.waves.set([x, z, -fall, 1], (steps + i) * 4)
      return { height, fall, cycle: fall + 1.23 + random() * 3.106, offset: random() * 4 }
    })
  }

  // Return the height and velocity of the visible droplet and record the
  // exact time since its impact in the floor's shader parameters.
  rain(i: number, time: number) {
    const { height, fall, cycle, offset } = this.schedule[i]
    const t = (time + offset) % cycle
    const dt = time - this.previous[i]
    this.previous[i] = time
    // Trigger only on crossing. A newly visited cave, a held frame or a
    // resumed animation must not replay an impact from the past.
    const age = t - fall
    const hit = dt > 0 && dt <= 0.14 && age >= 0 && age < dt
    this.waves[4 * (i + steps) + 2] = age
    const growth = Math.max(0, 1 - (cycle - t) / 0.784)
    return { y: Math.max(0, height - 4.905 * t * t), speed: 9.81 * t, growth, age, hit }
  }

  walk(dt: number, side: number, x: number, z: number, yaw: number, running: boolean, still: boolean) {
    const data = this.waves
    for (let i = 0; i < 4 * steps; i += 4) {
      data[i + 2] += dt
      if (still || data[i + 2] > 1.23) data[i + 3] = 0
    }
    if (side === 0) return
    const { u, v } = footStrike(side, x, z, yaw)
    if (!still) {
      data.set([u, v, 0, running ? -1.35 : -1], this.cursor)
      this.cursor = (this.cursor + 4) % (4 * steps)
    }
    let nearest = Infinity
    for (let i = steps * 4; i < data.length; i += 4)
      nearest = Math.min(nearest, Math.hypot(u - data[i], v - data[i + 1]))
    return { u, v, nearest }
  }
}

// Disperse a short train of waves behind a moving front. Integrate the
// fine waves away at grazing angles. The resulting slope steers the light,
// including torch reflections, without drawing lines on top of the water.
export const capillary = `
  uniform vec4 impacts[IMPACTS];
  vec2 capillarySlope(vec2 p,float noise,out float pool){
    vec2 pixel=fwidth(p);
    vec2 slope=vec2(0.);
    pool=0.;
    for(int j=0;j<IMPACTS;j++){
      vec4 site=impacts[j];
      if(site.w==0.)continue;
      vec2 delta=p-site.xy;
      float d2=dot(delta,delta);
      if(d2>.57)continue;
      float r=sqrt(max(d2,.000001));
      bool drip=site.w>0.;
      if(drip)pool=max(pool,1.-smoothstep(.23,.425,r+.213*noise));
      float age=site.z;
      if(age<0.||age>1.23)continue;
      vec2 dir=delta/r;
      float scale=drip?1.:1.73;
      float front=r/scale-(.023+.331*sqrt(age));
      float band=smoothstep(-.184,-.024,front)*(1.-smoothstep(.0,.037,front));
      float pixelSize=dot(abs(dir),pixel)/scale;
      float filterWeight=1.-smoothstep(.015,.052,pixelSize);
      float impulse=.165*abs(site.w)*exp(-1.72*age)*band;
      impulse*=smoothstep(.0,.037,r)*(1.-smoothstep(.743,1.23,age));
      float train=cos(front*(101.+142.*front));
      slope+=dir*(impulse*train*filterWeight);
    }
    return slope;
  }
`
