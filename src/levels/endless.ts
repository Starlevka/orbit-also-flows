// Procedural endless level generator (50+)

import { loopEdges, ringCrystals } from "./helpers"
import type { LevelDef, PortalPairDef, RepulsorDef, StarDef, WellDef } from "./types"

export function generateEndlessLevel(stageNumber: number): LevelDef {
  let seed = (stageNumber * 2654435761) >>> 0
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  const binary = stageNumber % 2 === 0
  const stars: StarDef[] = binary
    ? [
        { x: -4.5, z: 0, mass: 0.95, radius: 1.02, color: [4.8, 2.5, 1.0] },
        { x: 4.5, z: 0, mass: 0.95, radius: 1.02, color: [1.4, 3.3, 4.9] },
      ]
    : [{ x: 0, z: 0, mass: 1.55, radius: 1.3 }]

  const crystalCount = 6 + (stageNumber % 3)
  const ringR = 7.6 + rand() * 2.0
  const orbitSpeed = stageNumber % 2 === 1 ? (rand() > 0.5 ? 0.26 : -0.26) : 0
  const crystals = ringCrystals(crystalCount, ringR, Math.floor(rand() * 360), 2, orbitSpeed)
  const edges = loopEdges(crystalCount)

  const portals: PortalPairDef[] =
    stageNumber % 2 === 0
      ? [{ ax: -7.2, az: -4.4 + rand() * 3, bx: 7.2, bz: 4.4 - rand() * 3, radius: 1.0 }]
      : []

  const repulsors: RepulsorDef[] =
    stageNumber % 3 === 1
      ? [
          { x: 0, z: 6.8, radius: 0.86 },
          { x: 0, z: -6.8, radius: 0.86 },
        ]
      : []

  const wells: WellDef[] =
    stageNumber % 3 === 2 ? [{ x: (rand() - 0.5) * 6, z: 7.4, mass: 0.72 }] : []

  return {
    number: stageNumber,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: stageNumber % 3,
    stars,
    crystals,
    edges,
    portals,
    repulsors,
    wells,
  }
}
