// Sandbox mode presets

import { loopEdges, ringCrystals } from "./helpers"
import type { SandboxPreset } from "./types"

export const SANDBOX_PRESETS: SandboxPreset[] = [
  {
    id: "waltz",
    nameKey: "presetWaltz",
    scaleIdx: 0,
    arenaScale: 1,
    stars: [{ x: 0, z: 0, mass: 1.05, radius: 1.2 }],
    crystals: [
      { x: 4.8, z: 0, noteIdx: 2 },
      { x: 0, z: 4.8, noteIdx: 4 },
      { x: -4.8, z: 0, noteIdx: 5 },
      { x: 0, z: -4.8, noteIdx: 7 },
      { x: 7.8, z: 2.5, noteIdx: 8 },
      { x: -7.8, z: -2.5, noteIdx: 9 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [2, 5]],
    initialPlanets: [
      { x: 4.8, z: 0.1, vx: 0, vz: 2.8, colorIdx: 0 },
      { x: -6.6, z: 0, vx: 0, vz: -2.38, colorIdx: 1 },
      { x: 0, z: 8.2, vx: -2.14, vz: 0, colorIdx: 2 },
    ],
  },
  {
    id: "binary",
    nameKey: "presetBinary",
    scaleIdx: 1,
    arenaScale: 1,
    stars: [
      { x: -3.3, z: 0, mass: 0.8, radius: 0.96, color: [4.6, 2.5, 0.9] },
      { x: 3.3, z: 0, mass: 0.8, radius: 0.96, color: [1.3, 3.2, 4.8] },
    ],
    repulsors: [
      { x: 0, z: 5.6, radius: 0.72 },
      { x: 0, z: -5.6, radius: 0.72 },
    ],
    crystals: [
      { x: 0, z: 0, noteIdx: 3 },
      { x: -6.6, z: 2.2, noteIdx: 5 },
      { x: 6.6, z: -2.2, noteIdx: 6 },
      { x: 0, z: 3.2, noteIdx: 7 },
      { x: 0, z: -3.2, noteIdx: 8 },
    ],
    edges: [[1, 3], [3, 0], [0, 4], [4, 2]],
    initialPlanets: [
      { x: 0, z: 2.1, vx: 3.05, vz: 0.65, colorIdx: 0 },
      { x: 0, z: -2.1, vx: -3.05, vz: -0.65, colorIdx: 3 },
      { x: -7.2, z: 0, vx: 0, vz: 2.72, colorIdx: 4 },
    ],
  },
  {
    id: "wormhole-harp",
    nameKey: "presetWormhole",
    scaleIdx: 2,
    arenaScale: 1.25,
    stars: [{ x: 0, z: 0, mass: 1.38, radius: 1.24, color: [4.6, 1.8, 3.6] }],
    portals: [{ ax: -6.8, az: 0, bx: 6.8, bz: 0, radius: 0.96 }],
    crystals: ringCrystals(6, 6.8, 30, 2, 0.22),
    edges: loopEdges(6),
    initialPlanets: [
      { x: 0, z: 5.8, vx: 2.95, vz: 0, colorIdx: 1 },
      { x: 0, z: -5.8, vx: -2.95, vz: 0, colorIdx: 2 },
      { x: 9.0, z: 0, vx: 0, vz: 2.45, colorIdx: 0 },
    ],
  },
]
