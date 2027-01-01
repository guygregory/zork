import * as T from 'three'
import { grain } from './grain'
import { fallTiming, strikeTime } from './effects'
import type { State } from './world'

type Track = (now: number) => boolean
const ease = (t: number, low = 0, high = 1) => T.MathUtils.smootherstep(t, low, high)

// Rotate about the hips during a fall. Interpolating the root alone would
// put the head through a wall and make the feet travel in a large arc.
export function stagger(root: T.Group, origin: T.Vector3, facing: number) {
  const end = root.quaternion.clone()
  const start = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), facing)
  const hip = new T.Vector3(0, 0.909 * root.scale.y, 0)
  const rest = hip.clone().applyQuaternion(end).add(root.position)
  const upright = hip.clone().add(origin)
  const delta = new T.Vector3()
  return (t: number, bounce: number) => {
    // Accelerate into contact. Easing to a stop in midair makes the
    // landing read as a slow roll and puts the thump after the motion.
    const amount = t * t * (1.6 - 0.6 * t)
    root.quaternion.slerpQuaternions(start, end, amount)
    root.position.lerpVectors(upright, rest, amount).sub(delta.copy(hip).applyQuaternion(root.quaternion))
    root.position.y = Math.max(origin.y, root.position.y) + 0.128 * bounce * (1 - bounce)
  }
}

// A story turn rebuilds both the opponent and any equipment released by
// that turn. Save only the last drawn transforms, never the old graph.
const poseOf = (n: T.Object3D) => ({
  at: n.position.clone(),
  turn: n.quaternion.clone(),
  size: n.scale.clone(),
})

export function beforeFall(scene: T.Scene, from: State, to: State) {
  const target = to.visible.find((o) =>
    o.id === 199
      ? to.sleeping && !from.sleeping
      : o.fallen && !from.visible.find((p) => p.id === o.id)?.fallen,
  )
  if (!target) return
  const root = scene.children.find((o) => o.userData.id === target.id)
  const rig: T.Object3D[] | undefined = root?.userData.fallJoints?.()
  if (!root || !rig) return
  let grip
  if (target.id === 150 && to.visible.some((o) => o.id === 36 && o.parent === to.here)) {
    const axe = root.getObjectByName('Axe grip')
    if (axe) {
      axe.updateWorldMatrix(true, false)
      grip = { ...poseOf(axe), frame: axe.matrixWorld.clone() }
      grip.frame.decompose(grip.at, grip.turn, grip.size)
      grip.turn.normalize()
    }
  }
  return { id: target.id, origin: root.position.clone(), yaw: root.rotation.y, joints: rig.map(poseOf), grip }
}

export function continueFall(
  scene: T.Scene,
  prior: NonNullable<ReturnType<typeof beforeFall>>,
  dropped?: T.Object3D,
  contact?: T.Material,
) {
  const root = scene.children.find((o) => o.userData.id === prior.id)
  const rig: T.Object3D[] | undefined = root?.userData.fallJoints?.()
  if (!(root instanceof T.Group) || !rig || rig.length !== prior.joints.length) return
  const [body, head] = rig
  const animate = body.userData.perform
  const fall = stagger(root, prior.origin, prior.yaw)
  const resting = rig.map(poseOf)
  const end = dropped && poseOf(dropped)
  const opacity = contact?.opacity ?? 1
  let weight = -1,
    flinch = 0
  // The fall and the idle breathing run on the same clock. Always blend
  // from the last live stance to this frame's resting pose. Blending from
  // the last blended frame would make the result depend on frame rate.
  body.userData.perform = (now: number, eye: T.Vector3) => {
    if (weight < 0) return animate(now, eye)
    for (const [i, joint] of rig.entries()) {
      const rest = resting[i]
      joint.position.copy(rest.at)
      joint.quaternion.copy(rest.turn)
      joint.scale.copy(rest.size)
    }
    head.userData.awake = 1 - ease(weight, 0, 0.32)
    animate(now, eye)
    if (weight === 1) {
      body.userData.perform = animate
      return
    }
    for (const [i, joint] of rig.entries()) {
      const old = prior.joints[i]
      joint.position.lerp(old.at, 1 - weight)
      joint.quaternion.slerp(old.turn, 1 - weight)
      joint.scale.lerp(old.size, 1 - weight)
    }
    // The head recoils first. Keep the shoulder and hand fixed until
    // the grip actually opens, then let the body twist under the blow.
    head.rotation.x -= 0.218 * flinch
    head.rotation.y += 0.173 * flinch
    head.rotation.z -= 0.056 * flinch
    body.rotation.x -= 0.114 * flinch * ease(weight, 0, 0.132)
  }
  root.userData.fall = (phase: number, rebound: number, ms: number, beats: ReturnType<typeof fallTiming>) => {
    fall(phase, rebound)
    weight = ease(phase, 0, 0.89)
    const since = ms - beats.strike
    flinch = beats.strike ? ease(since, 0, 96) - ease(since, 96, 336) : 0
    if (!(dropped && end && prior.grip)) return
    // The axe stays in the fist until after contact. It then breaks
    // free, pitches onto its side and bounces once on the rock.
    const flight = beats.clatter - beats.release
    const u = T.MathUtils.clamp((ms - beats.release) / flight, 0, 1)
    const seconds = flight * 0.001
    const bounce = T.MathUtils.clamp((ms - beats.clatter) / (beats.settle - beats.clatter), 0, 1)
    dropped.position.lerpVectors(prior.grip.at, end.at, u)
    dropped.position.y += 4.905 * seconds * seconds * u * (1 - u) + 0.09 * bounce * (1 - bounce)
    dropped.quaternion.slerpQuaternions(prior.grip.turn, end.turn, ease(u, 0, 0.95))
    dropped.scale.lerpVectors(prior.grip.size, end.size, u)
    // Breathing stretches the torso unevenly. A rotated hand inherits
    // shear that position, rotation and scale alone cannot reproduce.
    // Preserve the exact grip through contact, then ease just the three
    // basis columns into free flight without changing the falling path.
    dropped.matrixAutoUpdate = u >= 0.12
    if (!dropped.matrixAutoUpdate) {
      dropped.updateMatrix()
      const basis = dropped.matrix.elements
      const blend = ease(u, 0, 0.12)
      for (let i = 0; i < 12; i++) basis[i] = T.MathUtils.lerp(prior.grip.frame.elements[i], basis[i], blend)
    }
    if (contact) contact.opacity = opacity * ease(u, 0.74, 1)
  }
}

// A killing blow removes the opponent from the VM altogether. Carry
// just its already posed model across the rebuild until the fog closes.
// It no longer blocks the path or has a selection target.
export function inFog(scene: T.Scene, from: State, to: State, reply: string) {
  if (!/sinister black fog/i.test(reply)) return
  const lost = from.visible.find(
    (o) => (o.id === 150 || o.id === 164) && !to.visible.some((p) => p.id === o.id),
  )
  if (!lost) return
  const actor = scene.children.find((o) => o.userData.id === lost.id)
  if (!actor) return
  const rig: T.Object3D[] = actor.userData.fallJoints?.() ?? []
  const lights = rig.filter((o): o is T.PointLight => o instanceof T.PointLight)
  actor.removeFromParent()
  for (const light of lights) light.removeFromParent()
  delete actor.userData.id
  actor.userData.transient = true
  actor.name = 'Figure in the fog'
  return [actor, ...lights]
}

function vanish(scene: T.Scene, x: number, z: number, low: boolean) {
  const actor = scene.getObjectByName('Figure in the fog')
  const rig: T.Object3D[] = actor?.userData.fallJoints?.() ?? []
  const lights = rig
    .filter((o): o is T.PointLight => o instanceof T.PointLight)
    .map((light) => ({ light, power: light.intensity }))
  const axe = actor?.getObjectByName('Axe grip') && scene.children.find((o) => o.userData.id === 36)
  if (axe) axe.visible = false
  const pos = [],
    data = []
  let seed = 861
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 296; i++) {
    const a = i * 2.4,
      r = Math.sqrt(random())
    pos.push(
      r * Math.sin(a) * (low ? 1.33 : 0.76),
      0.14 + (low ? 0.49 : 1.79) * random(),
      0.514 * r * Math.cos(a),
    )
    data.push(random(), random(), random(), random())
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('variation', new T.Float32BufferAttribute(data, 4))
  const m = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, height: { value: 720 }, wisps: { value: grain } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float t,height;
      attribute vec4 variation;
      varying vec2 st;
      varying float fade;
      void main(){
        vec3 p=position;
        float u=smoothstep(0.,1.,t);
        p.y+=(.281+1.26*variation.z)*u;
        p.xz=p.xz*(.63+u*1.33)+vec2(cos(variation.w*25.+u*2.2),sin(variation.w*25.+u*3.1))*(.18+u*.23);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((.336+.717*variation.y+.43*u)*height*.7/max(.1,-view.z),1.,234.);
        fade=smoothstep(0.,.146,t)*(1.-smoothstep(.113+.57*variation.x,1.,t))*smoothstep(.12,1.2,-view.z);
        st=variation.zw-.24*t;
      }`,
    fragmentShader: `
      uniform sampler2D wisps;
      varying vec2 st;
      varying float fade;
      void main(){
        vec2 q=gl_PointCoord-.5;
        vec4 smoke=texture2D(wisps,st+q*.243);
        float veil=1.-smoothstep(.06,.52,length(q)+.103*(smoke.g-.5));
        vec3 c=mix(vec3(.001,.002,.004),vec3(.032,.036,.056),smoke.g*smoke.g);
        gl_FragColor=vec4(c,veil*(.156+.365*smoke.a)*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const fog = new T.Points(geo, m)
  fog.userData.skipMirror = true
  fog.visible = false
  fog.frustumCulled = false
  fog.renderOrder = 8
  fog.position.set(x, 0, z)
  fog.onBeforeRender = (r) => {
    m.uniforms.height.value = r.domElement.height
  }
  scene.add(fog)
  return (t: number) => {
    m.uniforms.t.value = t
    fog.visible = t > 0 && t < 1
    if (actor) actor.visible = t < 0.32
    if (axe) axe.visible = t >= 0.32
    for (const { light, power } of lights) light.intensity = power * (1 - ease(t, 0, 0.41))
  }
}

// Animate only results already decided by Release 119. No damage roll,
// movement, timer or sound changes the interpreter's next turn.
export function encounter(
  scene: T.Scene,
  from: State | null,
  to: State,
  cmd: string,
  message: string,
  blade: T.Group | null,
  tracks: Track[],
  gesture?: (t: number) => void,
) {
  if (!from || from.here !== to.here || from.dark || to.dark) return
  const strike = strikeTime(cmd, to.swordGlow)
  const schedule = (ms: number, run: (t: number) => void, marks = [strike]) => {
    let start = -1,
      previous = -1,
      sample = 0
    tracks.push((now) => {
      if (start < 0) start = now
      // Compare integer cue times with the nearest millisecond of the
      // frame clock. For example, the 792 ms landing is 19 frames at 24 Hz.
      const elapsed = Math.min(Math.round(now - start), ms)
      // Always show the contact pose on the frame that plays the sound,
      // even when a slow frame straddles it. Keep that pose on resume.
      if (elapsed !== previous) {
        sample = marks.find((m) => previous < m && m <= elapsed) ?? elapsed
        previous = elapsed
      }
      run(sample / ms)
      return elapsed < ms
    })
  }
  if (gesture) {
    schedule(cmd.endsWith('with axe') ? 784 : 673, (t) => {
      if (blade) blade.visible = t < 0.027 || t >= 0.96
      gesture(t)
    })
  } else if (strike && blade && cmd.endsWith('with sword')) {
    schedule(666, (t) => {
      const ms = t * 666
      const cut = ease(ms, strike - 131, strike + 111) - ease(ms, strike + 145, 666)
      const back = ease(ms, 0, 131) - ease(ms, 125, strike)
      blade.userData.cut = cut
      blade.userData.returning = ms > strike + 145
      blade.userData.back = back
    })
  }
  for (const id of [150, 164, 199]) {
    const before = from.visible.find((o) => o.id === id)
    if (!before) continue
    const after = to.visible.find((o) => o.id === id)
    if (!after) {
      if (/sinister black fog/i.test(message)) {
        const mist = vanish(scene, id === 164 ? -0.58 : 0, -1.6, !!before.fallen)
        schedule(1814, (t) => mist(Math.max(0, (t * 1814 - strike) / (1814 - strike))))
      }
      continue
    }
    const root = scene.children.find((c) => c.userData.id === id)
    if (!root) continue
    if ((after.fallen && !before.fallen) || (id === 199 && to.sleeping && !from.sleeping)) {
      const fall = root.userData.fall
      if (!fall) continue
      const beats = fallTiming(id, strike)
      schedule(
        beats.settle,
        (t) => {
          const ms = t * beats.settle
          const phase = T.MathUtils.clamp((ms - beats.release) / (beats.land - beats.release), 0, 1)
          const rebound = T.MathUtils.clamp((ms - beats.land) / 125, 0, 1)
          fall(phase, rebound, ms, beats)
        },
        [strike, beats.land, beats.clatter],
      )
    } else if (strike && !after.fallen && after.fighting) {
      schedule(strike + 626, (t) => {
        const since = t * (strike + 626) - strike
        root.userData.recoil = Math.sin(Math.PI * ease(since, 0, 362))
        root.userData.counter = Math.sin(Math.PI * ease(since, 197, 626))
      })
    }
  }
}
