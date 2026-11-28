// 5 secret star levels unlocked from levels 4, 11, 27, 30, 45

import { loopEdges, ringCrystals, starEdges } from "./helpers"
import type { LevelDef } from "./types"

export const SECRET_LEVELS: LevelDef[] = [
  // S1 (from level 4)
  {
    number: 1,
    secretIndex: 0,
    arenaScale: 1,
    par: 2,
    scaleIdx: 1,
    stars: [{ x: 0, z: 0, mass: 1.38, radius: 1.42, color: [5.0, 3.2, 1.1] }],
    crystals: [...ringCrystals(4, 3.4, 0, 2, 0.32), ...ringCrystals(4, 6.6, 45, 6, -0.25)],
    edges: [...loopEdges(4, 0), ...loopEdges(4, 4), [0, 4], [1, 5], [2, 6], [3, 7]],
  },
  // S2 (from level 11)
  {
    number: 2,
    secretIndex: 1,
    arenaScale: 1,
    par: 2,
    scaleIdx: 2,
    stars: [
      { x: -3.0, z: -3.0, mass: 0.75, radius: 0.9, color: [4.6, 1.4, 4.6] },
      { x: 3.0, z: 3.0, mass: 0.75, radius: 0.9, color: [1.2, 4.0, 4.8] },
    ],
    crystals: ringCrystals(6, 5.8, 15, 2),
    edges: [...starEdges(6, 2), [0, 3], [1, 4], [2, 5]],
    initialPlanets: [{ x: 0, z: -2.2, vx: 2.8, vz: 0.6, colorIdx: 0 }],
  },
  // S3 (from level 27)
  {
    number: 3,
    secretIndex: 2,
    arenaScale: 1,
    par: 2,
    scaleIdx: 1,
    stars: [],
    wells: [
      { x: -4.2, z: 0, mass: 0.48 },
      { x: 4.2, z: 0, mass: 0.48 },
    ],
    repulsors: [
      { x: 0, z: 5.4, radius: 0.82 },
      { x: 0, z: -5.4, radius: 0.82 },
      { x: -6.8, z: 0, radius: 0.82 },
      { x: 6.8, z: 0, radius: 0.82 },
    ],
    portals: [{ ax: 0, az: 0, bx: 0, bz: 3.1 }],
    crystals: ringCrystals(6, 4.4, 30, 2, 0.26),
    edges: loopEdges(6),
  },
  // S4 (from level 30)
  {
    number: 4,
    secretIndex: 3,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 0,
    stars: [{ x: 0, z: 0, mass: 1.65, radius: 1.4, color: [5.0, 2.9, 1.2] }],
    portals: [
      { ax: -7.8, az: 0, bx: 7.8, bz: 0, radius: 1.02 },
      { ax: 0, az: -7.8, bx: 0, bz: 7.8, radius: 1.02 },
    ],
    crystals: ringCrystals(8, 9.4, 22, 1, 0.22),
    edges: [...loopEdges(8), ...starEdges(8, 3)],
  },
  // S5 (from level 45)
  {
    number: 5,
    secretIndex: 4,
    arenaScale: 1.38,
    par: 4,
    scaleIdx: 1,
    stars: [
      { x: -4.0, z: -2.2, mass: 0.88, radius: 0.98, color: [5.0, 2.8, 1.1] },
      { x: 4.0, z: 2.2, mass: 0.88, radius: 0.98, color: [1.3, 3.8, 5.0] },
    ],
    portals: [
      { ax: -8.8, az: 4.4, bx: 8.8, bz: -4.4, radius: 1.05 },
      { ax: 0, az: -8.6, bx: 0, bz: 8.6, radius: 1.05 },
    ],
    repulsors: [
      { x: -5.2, z: -6.2, radius: 0.84 },
      { x: 5.2, z: 6.2, radius: 0.84 },
    ],
    crystals: [{ x: 0, z: 0, noteIdx: 2 }, ...ringCrystals(8, 9.6, 0, 2, 0.2)],
    edges: [...loopEdges(8, 1), [0, 1], [0, 3], [0, 5], [0, 7]],
  },
]
