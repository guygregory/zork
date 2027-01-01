import { bearings } from './compass'
import type { State } from './world'

// A view is local to its room. The first four components are also the save
// format. Eye height is relative to the terrain and is never persisted.
type View = [x: number, z: number, pitch: number, yaw: number, height?: number]
const views: Partial<Record<number, View>> = {
  // White House and grounds
  64: [-3.78, 6.17, 0.118, -0.246], // West of House
  137: [-1.3, 5.4, 0.1, -0.15], // North of House
  209: [-1.3, 5.4, 0.1, -0.15], // South of House
  85: [1.987, 2.543, 0.016, -0.132, 1.588], // Behind House
  27: [1.867, 3.27, -0.129, 0.411, 1.57], // Kitchen
  75: [-1.314, 3.246, -0.16, -0.224], // Living Room
  187: [-0.941, 2.921, -0.119, -0.191, 1.59], // Attic
  33: [-0.412, 4.543, -0.071, 0.09, 1.59], // Cellar
  238: [0, 3.8, -0.095, 0], // Forest Path
  5: [0.316, 0.277, -0.254, 0.27], // Up a Tree
  87: [-2.273, 1.017, -0.005, -1.393, 1.57], // Forest
  32: [1.698, 2.423, -0.112, 0.53, 1.593], // Forest
  167: [-1.218, 1.126, 0.254, -1.513, 1.606], // Forest
  221: [-1.329, -2.087, -0.054, -2.401, 1.592], // Forest
  128: [-3.529, 0.059, -0.091, -1.776, 1.593], // Clearing
  160: [-0.73, 2.978, -0.254, -0.187, 1.606], // Clearing
  244: [4.433, 1.565, 0.091, 1.35, 1.617], // Stone Barrow

  // The Great Underground Empire
  127: [0.731, 2.963, -0.039, 0.176], // The Troll Room
  218: [0.654, 2.447, -0.487, 0.45, 1.6], // Maze
  216: [-0.936, 2.24, 0.459, -0.318, 1.568], // Grating Room
  78: [-0.71, 3.522, 0.078, -0.12], // Cyclops Room
  117: [-1.25, 0.579, -0.043, -1.432, 1.581], // Strange Passage
  82: [1.311, 2.837, -0.088, 0.23, 1.583], // Treasure Room
  122: [-2.768, -1.728, 0.073, -1.757, 1.583], // Gallery
  220: [1.712, 3.877, -0.096, 0.241, 1.582], // Studio
  130: [-0.656, 0.091, -0.403, -0.172, 1.576], // East-West Passage
  228: [-0.216, 3.572, -0.036, -0.086, 1.596], // Narrow Passage
  175: [-1.136, 2.552, 0.131, -0.437, 1.596], // North-South Passage
  145: [-0.744, 1.436, -0.044, -0.712, 1.596], // Winding Passage
  102: [-0.221, 2.403, -0.057, -0.633, 1.596], // Twisting Passage
  15: [0.261, 3.141, -0.143, 0.437, 1.59], // Round Room
  205: [-0.974, 3.627, -0.049, -0.098, 1.588], // Loud Room
  69: [0, 3.8, -0.095, 0], // Engravings Cave
  11: [0.301, 3.674, -0.902, 0.138, 1.6], // Dome Room
  18: [-0.517, 3.834, 0.193, -0.105, 1.576], // Torch Room
  2: [-1.174, 4.22, 0.059, -0.526], // Temple
  129: [0.431, -3.84, -0.074, 3.044, 1.581], // Altar
  241: [1.191, 2.825, -0.032, 0.34, 1.594], // Egyptian Room
  25: [-1.712, -1.048, -0.147, -2.311, 1.596], // Damp Cave
  176: [-0.46, 1.755, -0.18, -0.947, 1.591], // Cave
  38: [0.272, -2.363, 0.147, 3.124], // Entrance to Hades
  13: [-0.579, 2.641, -0.077, -0.319, 1.583], // Land of the Dead
  52: [0, -3.72, 0.119, 3.2125926535897933, 1.6], // Mirror Room
  110: [0, -3.72, 0.119, 3.2125926535897933, 1.6], // Mirror Room
  62: [-0.553, 0.247, -0.301, -1.507, 1.583], // Cave
  4: [-0.79, 3.386, -0.095, -0.059, 1.56], // Atlantis Room
  155: [0.714, 2.385, -0.413, 0.203], // Sandy Cave
  139: [0, 2.52, -0.192, 1.339], // Cold Passage

  // Chasms and canyon
  247: [2.503, 3.327, -0.17, 1.128, 1.59], // East of Chasm
  106: [-0.214, 2.857, -0.079, -0.214, 1.59], // Chasm
  162: [1.689, 2.724, -0.358, 0.169, 1.59], // Deep Canyon
  22: [2.253, -1.498, -0.15, -0.381, 1.591], // Canyon View
  21: [1.718, -1.157, -0.035, -0.428, 1.591], // Rocky Ledge
  74: [0.187, 3.347, 0.227, -0.132, 1.591], // Canyon Bottom
  125: [-1.837, 2.689, 0.103, -0.99, 1.591], // End of Rainbow
  202: [-0.621, 0.51, -0.288, 0.291, 1.591], // On the Rainbow
  47: [0.319, -2.403, 0.042, 1.666, 1.591], // Aragain Falls

  // Dam and waterways
  178: [-1.326, 3.26, 0.028, -0.284, 1.59], // Dam
  120: [1.622, 4.258, -0.061, 0.448, 1.586], // Dam Lobby
  224: [-1.617, 3.746, -0.066, -0.34, 1.57], // Maintenance Room
  123: [-1.573, 3.384, -0.142, -0.239, 1.59], // Reservoir South
  95: [-1.393, 4.296, -0.292, -0.499, 1.581], // Reservoir
  191: [0.894, -2.995, -0.163, 2.770592653589793, 1.581], // Reservoir North
  67: [-2.129, 2.921, -0.094, -0.979, 1.586], // Stream View
  111: [-1.681, 3.517, 0.104, -0.591, 1.581], // Dam Base
  184: [1.374, 1.363, -0.118, 1.187, 1.581], // White Cliffs Beach
  166: [-1.116, 3.119, -0.113, -0.624, 1.581], // White Cliffs Beach
  30: [1.726, 3.764, -0.173, 0.586, 1.581], // Sandy Beach
  40: [1.048, 3.581, -0.128, 0.184, 1.581], // Shore

  // Mines
  31: [0.489, -3.31, -0.197, 2.796, 1.581], // Slide Room
  188: [2.811, 1.564, 0.023, 1.349, 1.581], // Mine Entrance
  171: [-1.371, 2.673, 0.028, -0.608, 1.581], // Squeaky Room
  235: [0.757, 1.294, 0.095, 0.657, 1.581], // Bat Room
  245: [-2.155, 3.459, 0.026, -0.573, 1.581], // Shaft Room
  93: [-1.211, 2.438, -0.179, -0.258, 1.581], // Smelly Room
  46: [1.525, 2.286, -0.137, 0.501, 1.581], // Gas Room
  173: [-1.581, 2.74, -0.132, -0.59, 1.581], // Coal Mine
  90: [-0.941, -2.536, -0.083, -2.903, 1.581], // Coal Mine
  112: [-1.136, -2.867, -0.094, -3.104, 1.581], // Coal Mine
  3: [0.416, 2.587, -0.108, 0.106, 1.581], // Coal Mine
  16: [0.801, 2.015, -0.251, -0.137, 1.581], // Ladder Top
  72: [-0.481, 2.229, 0.109, -0.566, 1.581], // Ladder Bottom
  156: [1.961, -1.647, -0.298, 2.655, 1.581], // Dead End in the coal mine
  8: [2.458, 0.213, -0.08, 1.623, 1.581], // Timber Room
  249: [-1.471, 2.515, -0.128, -0.627, 1.581], // Drafty Room
  89: [0.569, 2.347, -0.087, 0.412, 1.581], // Machine Room
}

export function arrival(s: State): View {
  if (s.here === 75 && s.visible.some((o) => o.id === 240 && o.open))
    return [-1.631, 2.649, -0.278, -0.283, 1.578]
  const view = views[s.here]
  if (view) return view
  // Offset the player from the centreline so the passages have visible
  // depth. The first compass exit is different in each twisty passage.
  if (/Maze|Dead End/.test(s.name)) {
    const main = s.exits.find((e) => bearings.includes(e.dir))
    if (main) {
      const angle = (bearings.indexOf(main.dir) * Math.PI) / 4
      const shift = Math.sin(s.here * 3.528) * 0.507
      return [
        -1.321 * Math.sin(angle) + shift * Math.cos(angle),
        1.321 * Math.cos(angle) + shift * Math.sin(angle),
        -0.158,
        -angle + 0.229 + 0.134 * shift,
        1.596,
      ]
    }
  }
  // The boat itself supplies the view when afloat.
  return [0, 3.8, -0.095, 0]
}

// Legacy saves can place the player inside new furniture, an outcrop,
// or in the water beside the boat. Try a small correction near their feet
// before returning to the authored entry point. Preserve their heading.
export function footing(
  can: (x: number, z: number) => boolean,
  x: number,
  z: number,
  entryX: number,
  entryZ: number,
): [number, number] {
  if (can(x, z)) return [x, z]
  if (!Number.isFinite(x) || !Number.isFinite(z)) return [entryX, entryZ]
  const angle = Math.atan2(entryZ - z, entryX - x)
  for (let ring = 1; ring <= 16; ring++) {
    const count = Math.max(12, 6 * ring)
    for (let j = 0; j < count; j++) {
      const offset = (2 * Math.PI * (j % 2 === 0 ? j / 2 : -(j + 1) / 2)) / count
      const u = x + ring * 0.08 * Math.cos(angle + offset)
      const v = z + ring * 0.08 * Math.sin(angle + offset)
      if (can(u, v) && can(u + 0.043, v) && can(u - 0.043, v) && can(u, v + 0.043) && can(u, v - 0.043))
        return [u, v]
    }
  }
  return [entryX, entryZ]
}
