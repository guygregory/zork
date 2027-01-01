import * as T from 'three'
import { carriedLight, firelight } from './combustion'
import { fillDecay, beamDecay } from './falloff'
import type { State } from './world'
import type { Glazing } from './rose'
import { isCave, isMine } from './cavern'

export interface LightField {
  room: number
  glazing?: Glazing
  sun: T.DirectionalLight
  lamp: T.PointLight
  placedLamp?: T.PointLight
  beam: T.SpotLight
  haze: T.Color
  scatter: number
  airRange?: number
  sky: T.Color
  exposure: number
  wet: number
  bottom: number
  bound: T.Vector3
  outdoors: boolean
  carrying: boolean
}

// Source positions are in the local coordinate system of a single ZIL room.
// The sun projects the window bars, porch roof, trees and broken vaults into
// the same shadow field sampled by the scene and the suspended dust pass.
export function daylight(scene: T.Scene, s: State, outdoors: boolean, economy: boolean): LightField {
  const id = s.here
  const forest = /Forest|Clearing|Tree/.test(s.name),
    house = s.name.includes('House')
  const residential = [27, 75, 187].includes(id)
  const mine = isMine(s)
  const masonry = !outdoors && !isCave(s) && !mine
  const water = /Cold|Stream|Reservoir|Atlantis|Damp|Deep Canyon|Loud Room|Chasm|Mirror/.test(s.name)
  const fire = id === 13 || id === 38
  const source = carriedLight(s)
  const carrying = source !== undefined
  let sunColor = outdoors ? 0xffdea7 : residential ? 0xffdda6 : 0xb7dbfc
  let strength = outdoors ? (forest ? 6.95 : 6.8) : masonry ? 10 : 0
  let orientation = [-9, 6.18, -6.4]
  let scatter = outdoors ? 0.004 : masonry ? 0.089 : 0
  let ambient = outdoors ? 0.92 : residential ? 0.66 : 0.18
  let skyColor = outdoors ? 0xc5defe : fire ? 0xc898ac : water ? 0x97cbef : 0xb5d0f0
  let exposure = outdoors ? 0.87 : residential ? 1.38 : 1.12
  let wet = outdoors ? 0.09 : water ? 0.73 : mine ? 0.38 : residential ? 0.09 : 0.43
  let height = outdoors ? 9 : 7
  if (house) {
    orientation =
      id === 64
        ? [-9.32, 4.93, 4.873]
        : id === 85
          ? [9.32, 4.93, -4.873]
          : id === 137
            ? [4.873, 4.93, 9.32]
            : [-4.873, 4.93, -9.32]
    sunColor = 0xffc470
    strength = 7.562
    ambient = 1.126
    scatter = 0.0107
  } else if (forest) {
    orientation = [-6.7 + (id % 4), 6.6, -9.2]
    sunColor = 0xffd591
    scatter = 0.017
    if (id === 167) {
      orientation = [3.4, 7.92, 5.67]
      strength = 6.98
      ambient = 1.286
      scatter = 0.008
    }
    if (id === 87) {
      orientation = [8.63, 4.61, -2.096]
      strength = 7.714
      scatter = 0.021
    }
    if (id === 32 || id === 221) {
      strength = 5.794
      ambient = 0.543
      scatter = 0.035
    }
    if (id === 128) {
      strength = 6.391
      orientation = [-7.319, 7.746, -2.658]
      scatter = 0.024
    }
    if (id === 5) {
      const glint = new T.PointLight(0xffda9a, 1.419, 2.216, 1.613)
      glint.position.set(0.08, 1.512, -1.244)
      scene.add(glint)
    }
  } else if (outdoors) {
    orientation = id === 178 ? [-8.4, 6.3, -3.2] : [-4.6, 7.1, -7.95]
    if ([21, 22, 74, 202].includes(id)) orientation = [-5.4, 12, -6.3]
  } else if (residential) {
    strength = id === 187 ? 9.312 : 14.8
    orientation = id === 27 ? [-8.8, 2.93, -3.14] : id === 75 ? [8.9, 3.81, -5.32] : [-7.436, 8.3, 2.789]
    scatter = id === 187 ? 0.063 : 0.051
    if (id === 187) {
      sunColor = 0xe5eeff
      ambient = 0.236
    }
  } else if (mine) {
    orientation =
      id === 188
        ? [-4, 9, -3.949]
        : id === 89
          ? [-2.4, 12, -3.81]
          : [-2 + Math.sin(id) * 1.546, 8, -2.75 + Math.cos(id) * 1.264]
    strength =
      id === 89
        ? 9.612
        : id === 188
          ? 8.961
          : id === 245
            ? 11.617
            : id === 249
              ? 5.862
              : id === 46
                ? 3.989
                : 5.913
    if ([46, 93].includes(id)) sunColor = 0xb0c98c
    if (id === 249) orientation = [0.438, 12, -0.517]
    scatter = id === 249 ? 0.118 : 0.123
    ambient = 0.143
    wet = id === 89 ? 0.636 : 0.412
    if (id === 31) orientation = [-3.56, 9, 3.449]
    if (id === 16) orientation = [1.741, 8.47, -2.65]
    if (id === 72) orientation = [1.801, 14, -1.541]
    if (id === 46 || id === 93) strength *= 1.123
    else strength *= 1.542
    exposure = 1.433
  } else if (masonry) {
    const imperial = [241, 129, 18, 2, 11, 82].includes(id)
    orientation = imperial ? [-3, 9, -3.4] : [7.7, 5.14, -4.63]
    if ([52, 110].includes(id)) {
      orientation = [-4.8, 8.5, 3.6]
      scatter = 0.051
      ambient = 0.308
      strength = 9.53
    }
    if ([224, 120, 122].includes(id)) {
      sunColor = 0xffd895
      strength = 12
    }
    if (id === 120 || id === 224) {
      orientation = [id === 120 ? -8.483 : 8.645, 4.31, -4.862]
      strength = id === 120 ? 14.94 : 13.261
      sunColor = id === 120 ? 0xffd890 : 0xffd9a3
      ambient = 0.419
      scatter = id === 120 ? 0.073 : 0.086
      wet = id === 120 ? 0.472 : 0.617
      exposure = 1.242
    }
    if (id === 241) {
      orientation = [-1.08, 9, -3.4]
      sunColor = 0xffe7b3
      strength = 13.42
      ambient = 0.277
      scatter = 0.071
    }
    if (id === 129) {
      orientation = [-3.006, 9, 3.907]
      sunColor = 0xffedd1
      strength = 18.947
      ambient = 0.247
      scatter = 0.082
    }
    if (id === 2) {
      orientation = [-4.73, 8.513, -3.018]
      strength = 12.826
      ambient = 0.437
      scatter = 0.074
    }
    if (id === 122) {
      orientation = [-2.345, 7.117, -4.141]
      strength = 13.732
      scatter = 0.057
      ambient = 0.315
      sunColor = 0xffd78e
    }
    if (id === 220) {
      orientation = [6.333, 8.451, -4.2]
      strength = 12.596
      scatter = 0.057
      ambient = 0.503
      sunColor = 0xffe4aa
    }
    if (id === 117) {
      orientation = [7.58, 4.68, -0.974]
      strength = 14.223
      scatter = 0.069
    }
    if (id === 82) {
      strength = 13.568
      scatter = 0.087
      ambient = 0.257
      sunColor = 0xb2d9ff
    }
    wet = imperial ? 0.29 : 0.49
    height = 9
  } else {
    const fissure =
      ![33, 127, 78, 38, 13, 235, 171, 93, 46, 155].includes(id) && !/Maze|Dead End/.test(s.name)
    if (fissure) {
      orientation = [-2.42 + Math.sin(id * 4) * 2, 9.2, -2.3]
      strength = water ? 6.77 : 4.86
      scatter = water ? 0.141 : 0.103
      sunColor = water ? 0x95e2fe : 0xb0d3fd
    }
    if ([127, 78].includes(id)) {
      strength = id === 78 ? 7.931 : 8.29
      orientation = [-3.37, 10.33, -5.72]
      sunColor = 0xb1d6ff
      ambient = 0.372
      exposure = 1.333
      scatter = id === 127 ? 0.098 : 0.061
    }
    if (id === 33) {
      strength = 11.79
      orientation = [-7.714, 4.05, -2.487]
      scatter = 0.132
      wet = 0.63
      ambient = 0.149
      sunColor = 0xc9dfff
    }
    if (id === 216) {
      strength = s.roomLit ? 15.381 : 6.181
      orientation = [-1.379, 8, -1.814]
      sunColor = 0xffdeb1
      ambient = 0.317
      scatter = 0.143
      exposure = 1.472
      wet = 0.548
    }
    if (fire) {
      wet = 0.57
      ambient = 0.17
    }
    if (id === 176) {
      orientation = [2.18, 6.173, -4.71]
      ambient = 0.117
      scatter = 0.062
      strength = 3.138
      wet = 0.444
    }
    if (id === 62) {
      orientation = [4.276, 8.23, -1.63]
      ambient = 0.263
      scatter = 0.108
      strength = 7.842
      wet = 0.774
      sunColor = 0x9fffe4
    }
    if (id === 228) {
      orientation = [-4.89, 7.13, -1.76]
      sunColor = 0x9edbfc
      strength = 10.861
      scatter = 0.103
      wet = 0.619
      exposure = 1.285
    }
    if (id === 175) {
      orientation = [2.013, 10.46, -5.73]
      sunColor = 0xcbe2fc
      strength = 14.622
      scatter = 0.116
      wet = 0.337
      exposure = 1.369
    }
    if (id === 25) {
      orientation = [1.63, 6.78, 3.164]
      sunColor = 0x94e7e7
      strength = 9.612
      scatter = 0.104
      wet = 0.747
      exposure = 1.315
    }
    if (id === 139) {
      orientation = [-3.639, 8.435, -1.724]
      sunColor = 0x91d6ff
      strength = 9.241
      scatter = 0.121
      wet = 0.727
      exposure = 1.322
    }
    if (id === 145 || id === 102) {
      const north = id === 102
      orientation = north ? [3.545, 7.231, -1.437] : [-3.617, 7.871, -2.017]
      sunColor = north ? 0xace1ea : 0xffc682
      strength = 10.87
      scatter = 0.113
      wet = north ? 0.577 : 0.387
      exposure = 1.357
    }
    if (id === 130) {
      orientation = [1.021, 8.474, -2.267]
      sunColor = 0x98c8ff
      strength = 7.882
      scatter = 0.081
      wet = 0.576
      exposure = 1.323
    }
    if (id === 205) {
      orientation = [-0.923, 14.095, -2.641]
      strength = 9.618
      sunColor = 0xb4deff
      exposure = 1.326
      ambient = 0.203
      scatter = 0.079
      wet = 0.796
    }
    if (id === 4) {
      orientation = [-1.631, 11.743, -3.077]
      sunColor = 0xb1ffff
      wet = 0.827
      scatter = 0.069
      exposure = 1.258
    }
    if (/Maze|Dead End/.test(s.name)) {
      wet = 0.509
      ambient = 0.168
      exposure = 1.473
    }
    if (id === 155) {
      // A shallow ceiling. The old low sun hit a wall before the aperture.
      orientation = [-4.156, 8.75, -4.248]
      wet = 0.04
      ambient = 0.414
      sunColor = 0xfff2da
      strength = 8.935
      scatter = 0.048
      exposure = 1.187
    }
    height = 9
  }
  if (id === 67 || id === 86) {
    orientation = id === 86 ? [-2.41, 8.38, -2.21] : [-2.38, 8.16, -4.391]
    ambient = 0.332
    scatter = 0.096
    strength = 12.843
    sunColor = 0xcce7fe
    wet = 0.792
    exposure = 1.415
  }
  if (id === 178) {
    orientation = [-6.317, 7.841, 2.512]
    ambient = 1.021
    strength = 5.716
    scatter = 0.017
    sunColor = 0xffdda3
    wet = 0.576
    exposure = 0.944
  }
  if (s.epilogue) {
    orientation = [3.739, 11.932, -3.811]
    strength = 14.18
    scatter = 0.082
    sunColor = 0xffdda6
    skyColor = 0xaee2ff
    wet = 0.631
    ambient = 0.355
    exposure = 1.216
    height = 10
  } else if (id === 244) {
    orientation = [6.224, 5.431, 5.083]
    strength = 7.23
    scatter = 0.028
    sunColor = 0xffce82
    wet = 0.356
    ambient = 0.897
  }
  if ([247, 106, 162].includes(id)) {
    orientation =
      id === 247 ? [-3.586, 12.381, 4.12] : id === 106 ? [0.481, 12.41, -5.554] : [-5.392, 12.733, -3.586]
    strength = id === 247 ? 9.18 : 11.672
    ambient = 0.192
    wet = 0.694
    sunColor = id === 106 ? 0xc2d7ff : 0x9cd2ef
    skyColor = 0xa6d9f7
    height = 13.36
    exposure = 1.34
    scatter = 0.042
  }
  const river = [111, 37, 174, 45, 182, 53, 30, 166, 184, 40].includes(id)
  if (river) {
    orientation = [-4.772, 11.18, 5.317]
    if (id === 111 || id === 37) orientation = [5.14, 8.214, 6.612]
    if (id === 184 || id === 45) orientation = [4.167, 11.94, -5.174]
    ambient = 1.231
    scatter = 0.011
    strength = 7.019
    sunColor = 0xffdeb0
    skyColor = 0xafd5fe
    wet = 0.471
    exposure = 0.997
  }
  const canyon = [21, 22, 74, 47, 125, 202].includes(id)
  if (canyon) {
    orientation = [-4.681, 10.384, 2.461]
    strength = 6.431
    sunColor = 0xffdeb1
    skyColor = 0xb9dafa
    ambient = 1.24
    wet = [125, 74, 47, 202].includes(id) ? 0.571 : 0.213
    exposure = 0.948
    scatter = 0.004
  }
  const lake = [95, 123, 191].includes(id)
  if (lake) {
    orientation = [-5.684, 11.96, -3.391]
    ambient = 0.324
    scatter = 0.121
    strength = 9.521
    sunColor = 0xd3e6ff
    skyColor = 0xb4dddd
    height = 15.36
    wet = 0.714
    exposure = 1.333
  }
  const bottom = id === 11 ? -6.096 : lake ? -2.56 : 0
  if (id === 11 || id === 18) {
    orientation = [-1.75, 11.128, -1.163]
    ambient = 0.246
    scatter = 0.082
    strength = 14.09
    height = 13.21
    wet = 0.376
  }
  const span = s.epilogue
    ? 13.31
    : id === 11 || id === 18
      ? 19.74
      : id === 117
        ? 16.21
        : [162, 106, 247].includes(id)
          ? 26
          : canyon
            ? 31
            : river
              ? 24
              : lake
                ? 31
                : outdoors
                  ? id === 178
                    ? 18
                    : [21, 22, 74, 202].includes(id)
                      ? 27
                      : 15
                  : 9.2
  const sun = new T.DirectionalLight(sunColor, strength)
  sun.position.set(orientation[0], orientation[1], orientation[2]).normalize().multiplyScalar(46)
  sun.target.position.y = outdoors ? 1.1 : 1.6
  sun.position.y += sun.target.position.y
  sun.castShadow = strength > 0
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  const size = economy ? 1024 : outdoors ? 3072 : lake ? 2560 : 2048
  // Follow the long view through the house and into the Strange Passage.
  // In light space both doorways extend towards positive X. Preserve the
  // main room's vertical texel density while covering the far staircase.
  const right = id === 27 ? 26.47 : id === 75 ? 14.28 : span
  const width =
    right === span ? size : Math.min(2 * size, Math.ceil((size * (right + span)) / (2 * span) / 256) * 256)
  sun.shadow.mapSize.set(width, size)
  Object.assign(sun.shadow.camera, { left: -span, right, top: span, bottom: -span, near: 0.2, far: 90 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00008
  sun.shadow.normalBias = 0.014
  sun.shadow.radius = economy ? 1.55 : 2.45
  const hemi = new T.HemisphereLight(skyColor, outdoors ? 0x9a8271 : 0x695248, ambient)
  scene.add(sun, sun.target, hemi)

  // A real lantern is broad. The omnidirectional fill and shadowed near-field
  // lobe travel together slightly below the eye, on the hand holding the lamp.
  const flame = source === 17 ? 0xff873e : source === 12 ? 0xff9e55 : source === 26 ? 0xffb975 : 0xffc78a
  // In daylight the player's eyes have adapted to the sun. Preserve a
  // hint of the carried flame without washing out a nearby page or wall.
  const adaptation = outdoors
    ? 0.018
    : id === 155
      ? 0.497
      : residential && id !== 187
        ? 0.139
        : id === 120 || id === 224
          ? 0.687
          : 1
  // Keep both lobes dark without a source in hand. A dropped lamp
  // travels with the prop and casts shadows from the bulb instead.
  const power =
    source === 17
      ? outdoors
        ? 0.026
        : 1.211
      : outdoors || residential
        ? 5.1 * adaptation
        : 1.36 + (5.1 - 1.36) * adaptation
  const lamp = new T.PointLight(flame, carrying ? power : 0, 9, fillDecay)
  const beam = new T.SpotLight(
    flame,
    carrying ? (source === 17 ? 2.14 : 19) * adaptation : 0,
    14,
    1.202,
    0.61,
    beamDecay,
  )
  beam.castShadow = carrying && !outdoors
  beam.shadow.mapSize.setScalar(economy ? 512 : 1024)
  beam.shadow.camera.near = 0.12
  beam.shadow.normalBias = 0.015
  beam.shadow.bias = -0.00016
  beam.shadow.radius = 2.1
  beam.shadow.autoUpdate = false
  // Three generates a full lighting loop for a visible light, even at
  // zero power. A change of carried equipment rebuilds the field.
  // The broad lobe carries fluctuations while the bounce grid integrates
  // the steadier, time-averaged forward beam.
  if (source === 12 || source === 26 || source === 17)
    firelight(scene, lamp, source === 12 ? 1 : source === 17 ? 1.31 : 0.36)
  lamp.visible = lamp.intensity > 0
  beam.visible = beam.intensity > 0
  sun.visible = sun.intensity > 0
  lamp.userData.portable = beam.userData.portable = true
  scene.add(lamp, beam, beam.target)
  const fog = outdoors
    ? forest
      ? 0xadb9b4
      : 0xb6c4cb
    : fire
      ? 0x682415
      : residential
        ? 0x867463
        : water
          ? 0x51687d
          : mine
            ? 0x67594e
            : 0x45576b
  scene.fog = new T.FogExp2(
    canyon ? 0x9dbed1 : lake ? 0x385a68 : fog,
    canyon
      ? 0.00384
      : river
        ? 0.0111
        : id === 178
          ? 0.0094
          : lake
            ? 0.028
            : outdoors
              ? forest
                ? 0.044
                : 0.023
              : residential
                ? 0.029
                : fire
                  ? 0.082
                  : s.name === 'Mirror Room'
                    ? 0.036
                    : 0.052,
  )
  const sky = new T.Color(skyColor).multiplyScalar(
    outdoors ? 1.35 : residential ? 2.85 : masonry ? 0.7 : 0.36,
  )
  const range = s.epilogue ? 9.72 : lake ? 11 : outdoors ? 10 : 6.35
  return {
    room: s.epilogue ? 0 : id,
    sun,
    lamp,
    beam,
    haze: sun.color.clone(),
    scatter,
    sky,
    exposure,
    wet,
    bottom,
    bound: new T.Vector3(range, height, fire ? 10.86 : range),
    outdoors,
    carrying,
  }
}

const axis = new T.Vector3(),
  target = new T.Vector3()
export function placeLamp(field: LightField, eye: T.PerspectiveCamera) {
  const { lamp, beam } = field
  axis.set(0.21, -0.21, -0.13).applyQuaternion(eye.quaternion).add(eye.position)
  target.set(0.03, -0.095, -2).applyQuaternion(eye.quaternion).add(axis)
  if (
    beam.castShadow &&
    (axis.distanceToSquared(beam.position) > 0.00001 ||
      target.distanceToSquared(beam.target.position) > 0.00001)
  )
    beam.shadow.needsUpdate = true
  lamp.position.copy(axis)
  beam.position.copy(axis)
  beam.target.position.copy(target)
}
