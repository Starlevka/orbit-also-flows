// 49 основных уровней (расширенное поле с 29) и 5 секретных уровней (триггеры на 4, 11, 27, 30, 45)

import type { Strings } from "./i18n"

export interface StarDef {
  x: number
  z: number
  mass: number
  radius: number
  color?: [number, number, number]
}

export interface CrystalDef {
  x: number
  z: number
  noteIdx: number
  orbitSpeed?: number
  orbitCx?: number
  orbitCz?: number
}

export interface WellDef {
  x: number
  z: number
  mass: number
}

export interface RepulsorDef {
  x: number
  z: number
  radius: number
}

export interface PortalPairDef {
  ax: number
  az: number
  bx: number
  bz: number
  radius?: number
}

export interface InitialPlanetDef {
  x: number
  z: number
  vx: number
  vz: number
  colorIdx: number
}

export type TipKey =
  | "tipLaunch"
  | "tipBinary"
  | "tipRepulsor"
  | "tipWell"
  | "tipPortal"
  | "tipMoving"
  | "tipExpand"
  | "tipTriple"

export interface LevelDef {
  number: number // 1..49 (or 1..5 for secret levels, 50+ for endless)
  secretIndex?: number // 0..4 for the 5 unique Secret Star levels
  arenaScale: number // 1.0 for 1..28, 1.38 for 29..49+
  par: number
  scaleIdx: number
  tipKey?: TipKey
  stars: StarDef[]
  crystals: CrystalDef[]
  edges: [number, number][]
  wells?: WellDef[]
  repulsors?: RepulsorDef[]
  portals?: PortalPairDef[]
  initialPlanets?: InitialPlanetDef[]
}

export interface SandboxPreset {
  id: string
  nameKey: keyof Pick<Strings, "presetWaltz" | "presetBinary" | "presetWormhole">
  scaleIdx: number
  arenaScale: number
  stars: StarDef[]
  crystals: CrystalDef[]
  edges?: [number, number][]
  wells?: WellDef[]
  repulsors?: RepulsorDef[]
  portals?: PortalPairDef[]
  initialPlanets: InitialPlanetDef[]
}

function ringCrystals(
  count: number,
  radius: number,
  startDeg = 0,
  noteOffset = 2,
  orbitSpeed = 0,
): CrystalDef[] {
  const out: CrystalDef[] = []
  for (let i = 0; i < count; i++) {
    const a = ((startDeg + (i * 360) / count) * Math.PI) / 180
    out.push({
      x: Number((Math.cos(a) * radius).toFixed(2)),
      z: Number((Math.sin(a) * radius).toFixed(2)),
      noteIdx: noteOffset + i,
      orbitSpeed: orbitSpeed || undefined,
    })
  }
  return out
}

function loopEdges(count: number, offset = 0): [number, number][] {
  const e: [number, number][] = []
  for (let i = 0; i < count; i++) {
    e.push([offset + i, offset + ((i + 1) % count)])
  }
  return e
}

function starEdges(count: number, step = 2, offset = 0): [number, number][] {
  const e: [number, number][] = []
  for (let i = 0; i < count; i++) {
    e.push([offset + i, offset + ((i + step) % count)])
  }
  return e
}

export const LEVELS: LevelDef[] = [
  // 1 (launch)
  {
    number: 1,
    arenaScale: 1,
    par: 1,
    scaleIdx: 0,
    tipKey: "tipLaunch",
    stars: [{ x: 0, z: 0, mass: 1.0, radius: 1.15 }],
    crystals: ringCrystals(3, 5.2, 0, 2),
    edges: loopEdges(3),
  },
  // 2
  {
    number: 2,
    arenaScale: 1,
    par: 1,
    scaleIdx: 0,
    stars: [{ x: 0, z: 0, mass: 1.05, radius: 1.15 }],
    crystals: ringCrystals(4, 4.8, 45, 2),
    edges: loopEdges(4),
  },
  // 3
  {
    number: 3,
    arenaScale: 1,
    par: 2,
    scaleIdx: 1,
    stars: [{ x: 0, z: 0, mass: 1.12, radius: 1.15 }],
    crystals: [
      { x: 4.0, z: 0, noteIdx: 1 },
      { x: 0, z: 6.4, noteIdx: 3 },
      { x: -7.0, z: 0, noteIdx: 5 },
      { x: 0, z: -4.2, noteIdx: 7 },
    ],
    edges: loopEdges(4),
  },
  // 4 (hosts Secret 1 trigger: dive 2 planets into star)
  {
    number: 4,
    arenaScale: 1,
    par: 1,
    scaleIdx: 1,
    stars: [{ x: 0, z: 0, mass: 1.18, radius: 1.2 }],
    crystals: ringCrystals(5, 5.8, -90, 2),
    edges: starEdges(5, 2),
  },
  // 5
  {
    number: 5,
    arenaScale: 1,
    par: 2,
    scaleIdx: 2,
    stars: [{ x: 0, z: 0, mass: 1.1, radius: 1.12 }],
    crystals: [...ringCrystals(3, 3.8, -30, 1), ...ringCrystals(3, 7.0, 30, 5)],
    edges: [...loopEdges(3, 0), ...loopEdges(3, 3), [0, 3], [1, 4], [2, 5]],
  },
  // 6
  {
    number: 6,
    arenaScale: 1,
    par: 2,
    scaleIdx: 0,
    stars: [{ x: 0, z: 0, mass: 1.22, radius: 1.18 }],
    crystals: [
      { x: 3.4, z: 0, noteIdx: 1 },
      { x: 2.2, z: 3.9, noteIdx: 2 },
      { x: -2.9, z: 4.5, noteIdx: 4 },
      { x: -6.1, z: 0.8, noteIdx: 5 },
      { x: -4.2, z: -5.4, noteIdx: 7 },
      { x: 2.4, z: -6.8, noteIdx: 8 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
  },
  // 7 (binary stars)
  {
    number: 7,
    arenaScale: 1,
    par: 2,
    scaleIdx: 0,
    tipKey: "tipBinary",
    stars: [
      { x: -3.4, z: 0, mass: 0.78, radius: 0.95, color: [4.6, 2.5, 0.9] },
      { x: 3.4, z: 0, mass: 0.78, radius: 0.95, color: [1.4, 3.2, 4.8] },
    ],
    crystals: [
      { x: 0, z: 2.7, noteIdx: 2 },
      { x: 0, z: -2.7, noteIdx: 4 },
      { x: -6.8, z: 0, noteIdx: 5 },
      { x: 6.8, z: 0, noteIdx: 7 },
      { x: 0, z: 6.5, noteIdx: 8 },
    ],
    edges: [[2, 0], [0, 3], [3, 1], [1, 2], [0, 4], [2, 4], [3, 4]],
  },
  // 8
  {
    number: 8,
    arenaScale: 1,
    par: 2,
    scaleIdx: 1,
    stars: [
      { x: -3.8, z: 0, mass: 0.82, radius: 0.95, color: [4.8, 2.2, 1.1] },
      { x: 3.8, z: 0, mass: 0.82, radius: 0.95, color: [1.5, 3.4, 4.9] },
    ],
    crystals: [
      { x: 0, z: 0, noteIdx: 3 },
      { x: -3.8, z: 3.6, noteIdx: 4 },
      { x: 3.8, z: 3.6, noteIdx: 5 },
      { x: 3.8, z: -3.6, noteIdx: 6 },
      { x: -3.8, z: -3.6, noteIdx: 7 },
    ],
    edges: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [3, 4]],
  },
  // 9
  {
    number: 9,
    arenaScale: 1,
    par: 2,
    scaleIdx: 2,
    stars: [
      { x: 0, z: -3.5, mass: 0.85, radius: 0.96, color: [4.5, 1.7, 3.6] },
      { x: 0, z: 3.5, mass: 0.85, radius: 0.96, color: [1.3, 3.3, 4.6] },
    ],
    crystals: [
      { x: -3.2, z: -5.8, noteIdx: 1 },
      { x: 3.2, z: -5.8, noteIdx: 2 },
      { x: 0, z: 0, noteIdx: 4 },
      { x: -3.2, z: 5.8, noteIdx: 6 },
      { x: 3.2, z: 5.8, noteIdx: 7 },
    ],
    edges: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]],
  },
  // 10
  {
    number: 10,
    arenaScale: 1,
    par: 2,
    scaleIdx: 0,
    stars: [
      { x: -1.8, z: 0, mass: 1.2, radius: 1.18, color: [4.8, 2.8, 1.0] },
      { x: 4.5, z: 1.8, mass: 0.45, radius: 0.72, color: [1.5, 3.6, 4.8] },
    ],
    crystals: [
      { x: -6.2, z: 1.5, noteIdx: 1 },
      { x: -4.5, z: -4.2, noteIdx: 3 },
      { x: 1.2, z: -4.6, noteIdx: 4 },
      { x: 7.0, z: 3.4, noteIdx: 6 },
      { x: 3.8, z: 5.6, noteIdx: 8 },
    ],
    edges: loopEdges(5),
  },
  // 11 (hosts Secret 2 trigger: planet-planet conjunction)
  {
    number: 11,
    arenaScale: 1,
    par: 2,
    scaleIdx: 1,
    stars: [
      { x: -3.1, z: -1.5, mass: 0.76, radius: 0.9, color: [4.7, 2.6, 1.0] },
      { x: 3.1, z: 1.5, mass: 0.76, radius: 0.9, color: [1.4, 3.5, 4.9] },
    ],
    crystals: ringCrystals(5, 5.6, 18, 2),
    edges: loopEdges(5),
  },
  // 12
  {
    number: 12,
    arenaScale: 1,
    par: 2,
    scaleIdx: 2,
    stars: [
      { x: -4.2, z: 0, mass: 0.72, radius: 0.88, color: [4.4, 1.7, 4.0] },
      { x: 4.2, z: 0, mass: 0.72, radius: 0.88, color: [1.4, 3.2, 4.8] },
    ],
    crystals: [
      { x: 0, z: 4.8, noteIdx: 2 },
      { x: 0, z: -4.8, noteIdx: 4 },
      { x: -6.8, z: 3.2, noteIdx: 5 },
      { x: 6.8, z: -3.2, noteIdx: 7 },
      { x: -6.8, z: -3.2, noteIdx: 8 },
      { x: 6.8, z: 3.2, noteIdx: 9 },
    ],
    edges: [[0, 2], [2, 4], [4, 1], [1, 3], [3, 5], [5, 0]],
  },
  // 13 (repulsor shields)
  {
    number: 13,
    arenaScale: 1,
    par: 2,
    scaleIdx: 1,
    tipKey: "tipRepulsor",
    stars: [{ x: 0, z: 0, mass: 0.95, radius: 1.05 }],
    repulsors: [
      { x: 3.8, z: 3.8, radius: 0.78 },
      { x: -3.8, z: -3.8, radius: 0.78 },
    ],
    crystals: [
      { x: 6.2, z: 1.2, noteIdx: 2 },
      { x: 1.2, z: 6.2, noteIdx: 4 },
      { x: -6.2, z: -1.2, noteIdx: 5 },
      { x: -1.2, z: -6.2, noteIdx: 7 },
      { x: -4.6, z: 4.6, noteIdx: 8 },
    ],
    edges: loopEdges(5),
  },
  // 14
  {
    number: 14,
    arenaScale: 1,
    par: 2,
    scaleIdx: 0,
    stars: [{ x: 0, z: 0, mass: 0.85, radius: 1.0 }],
    repulsors: [
      { x: 4.6, z: 0, radius: 0.76 },
      { x: -4.6, z: 0, radius: 0.76 },
      { x: 0, z: 4.6, radius: 0.76 },
      { x: 0, z: -4.6, radius: 0.76 },
    ],
    crystals: ringCrystals(4, 5.1, 45, 2),
    edges: loopEdges(4),
  },
  // 15
  {
    number: 15,
    arenaScale: 1,
    par: 2,
    scaleIdx: 2,
    stars: [{ x: -2.4, z: 0, mass: 1.0, radius: 1.05 }],
    repulsors: [
      { x: 2.8, z: -3.4, radius: 0.78 },
      { x: 2.8, z: 3.4, radius: 0.78 },
    ],
    crystals: [
      { x: 6.4, z: -4.2, noteIdx: 1 },
      { x: 6.8, z: 0, noteIdx: 3 },
      { x: 6.4, z: 4.2, noteIdx: 5 },
      { x: -5.8, z: 3.2, noteIdx: 6 },
      { x: -5.8, z: -3.2, noteIdx: 8 },
    ],
    edges: loopEdges(5),
  },
  // 16 (gravity wells)
  {
    number: 16,
    arenaScale: 1,
    par: 3,
    scaleIdx: 2,
    tipKey: "tipWell",
    stars: [{ x: -1.8, z: 0, mass: 1.05, radius: 1.1 }],
    wells: [{ x: 4.6, z: 1.4, mass: 0.65 }],
    crystals: [
      { x: -6.2, z: 2.2, noteIdx: 1 },
      { x: -5.4, z: -3.6, noteIdx: 3 },
      { x: 1.2, z: 4.8, noteIdx: 4 },
      { x: 7.2, z: 2.8, noteIdx: 6 },
      { x: 5.4, z: -3.2, noteIdx: 7 },
      { x: 0.6, z: -5.8, noteIdx: 9 },
    ],
    edges: [[1, 0], [0, 2], [2, 3], [3, 4], [4, 5], [5, 1]],
  },
  // 17
  {
    number: 17,
    arenaScale: 1,
    par: 2,
    scaleIdx: 0,
    stars: [{ x: 0, z: 0, mass: 0.95, radius: 1.05 }],
    wells: [
      { x: -5.4, z: 0, mass: 0.55 },
      { x: 5.4, z: 0, mass: 0.55 },
    ],
    repulsors: [{ x: 0, z: 4.8, radius: 0.72 }],
    crystals: [
      { x: -7.0, z: -3.2, noteIdx: 2 },
      { x: -7.0, z: 3.2, noteIdx: 4 },
      { x: 7.0, z: 3.2, noteIdx: 5 },
      { x: 7.0, z: -3.2, noteIdx: 7 },
      { x: 0, z: -5.4, noteIdx: 8 },
    ],
    edges: [[0, 1], [1, 4], [4, 2], [2, 3], [3, 4], [4, 0]],
  },
  // 18
  {
    number: 18,
    arenaScale: 1,
    par: 3,
    scaleIdx: 1,
    stars: [
      { x: -3.0, z: -1.0, mass: 0.78, radius: 0.92, color: [4.8, 2.7, 1.0] },
      { x: 3.0, z: 1.0, mass: 0.78, radius: 0.92, color: [1.5, 3.2, 4.8] },
    ],
    repulsors: [
      { x: 0, z: 5.0, radius: 0.76 },
      { x: 0, z: -5.0, radius: 0.76 },
    ],
    crystals: [
      { x: 0, z: 0, noteIdx: 2 },
      { x: -6.6, z: -2.0, noteIdx: 3 },
      { x: 6.6, z: 2.0, noteIdx: 4 },
      { x: -4.2, z: 4.8, noteIdx: 6 },
      { x: 4.2, z: -4.8, noteIdx: 7 },
      { x: 3.6, z: 6.2, noteIdx: 9 },
    ],
    edges: [[0, 1], [0, 2], [1, 3], [3, 5], [5, 2], [2, 4], [4, 1]],
  },
  // 19 (portals)
  {
    number: 19,
    arenaScale: 1,
    par: 1,
    scaleIdx: 1,
    tipKey: "tipPortal",
    stars: [{ x: 0, z: 0, mass: 0.95, radius: 1.05 }],
    portals: [{ ax: -5.2, az: 0, bx: 5.2, bz: 0 }],
    crystals: [
      { x: -5.2, z: 3.4, noteIdx: 2 },
      { x: 5.2, z: -3.4, noteIdx: 4 },
      { x: 0, z: 5.6, noteIdx: 6 },
      { x: 0, z: -5.6, noteIdx: 8 },
    ],
    edges: [[0, 2], [2, 1], [1, 3], [3, 0]],
  },
  // 20
  {
    number: 20,
    arenaScale: 1,
    par: 2,
    scaleIdx: 0,
    stars: [{ x: 0, z: 0, mass: 1.05, radius: 1.1 }],
    portals: [{ ax: -4.8, az: -4.2, bx: 4.8, bz: 4.2 }],
    crystals: [
      { x: -6.8, z: -1.5, noteIdx: 1 },
      { x: -2.0, z: -6.2, noteIdx: 3 },
      { x: 6.8, z: 1.5, noteIdx: 5 },
      { x: 2.0, z: 6.2, noteIdx: 7 },
      { x: 4.6, z: -4.4, noteIdx: 8 },
    ],
    edges: [[0, 1], [1, 4], [4, 2], [2, 3], [3, 0]],
  },
  // 21
  {
    number: 21,
    arenaScale: 1,
    par: 2,
    scaleIdx: 2,
    stars: [{ x: 0, z: 0, mass: 0.9, radius: 1.02 }],
    portals: [
      { ax: -5.4, az: 2.8, bx: 5.4, bz: -2.8 },
      { ax: 0, az: 5.8, bx: 0, bz: -5.8 },
    ],
    crystals: [
      { x: -4.2, z: -4.0, noteIdx: 1 },
      { x: 4.2, z: 4.0, noteIdx: 3 },
      { x: -6.8, z: -0.4, noteIdx: 5 },
      { x: 6.8, z: 0.4, noteIdx: 6 },
      { x: 2.8, z: -5.8, noteIdx: 8 },
      { x: -2.8, z: 5.8, noteIdx: 9 },
    ],
    edges: [[0, 2], [2, 5], [5, 1], [1, 3], [3, 4], [4, 0]],
  },
  // 22
  {
    number: 22,
    arenaScale: 1,
    par: 2,
    scaleIdx: 1,
    stars: [{ x: 0, z: 0, mass: 0.98, radius: 1.05 }],
    portals: [{ ax: -5.6, az: -1.8, bx: 5.6, bz: 1.8 }],
    repulsors: [
      { x: 0, z: -4.8, radius: 0.76 },
      { x: 0, z: 4.8, radius: 0.76 },
    ],
    crystals: [
      { x: -3.6, z: -5.4, noteIdx: 2 },
      { x: 3.6, z: 5.4, noteIdx: 4 },
      { x: 6.6, z: -3.2, noteIdx: 5 },
      { x: -6.6, z: 3.2, noteIdx: 7 },
      { x: 3.8, z: -1.4, noteIdx: 8 },
    ],
    edges: [[0, 4], [4, 2], [2, 1], [1, 3], [3, 0]],
  },
  // 23
  {
    number: 23,
    arenaScale: 1,
    par: 3,
    scaleIdx: 0,
    stars: [
      { x: -3.5, z: 0, mass: 0.78, radius: 0.92, color: [4.8, 2.5, 1.0] },
      { x: 3.5, z: 0, mass: 0.78, radius: 0.92, color: [1.4, 3.4, 4.9] },
    ],
    portals: [{ ax: 0, az: -4.8, bx: 0, bz: 4.8 }],
    crystals: [
      { x: -6.8, z: -2.4, noteIdx: 1 },
      { x: -6.8, z: 2.4, noteIdx: 3 },
      { x: 6.8, z: 2.4, noteIdx: 5 },
      { x: 6.8, z: -2.4, noteIdx: 7 },
      { x: 0, z: 0, noteIdx: 8 },
      { x: -3.5, z: 5.6, noteIdx: 9 },
    ],
    edges: [[0, 1], [1, 5], [5, 2], [2, 3], [3, 4], [4, 0], [4, 2]],
  },
  // 24
  {
    number: 24,
    arenaScale: 1,
    par: 3,
    scaleIdx: 2,
    stars: [{ x: 0, z: 0, mass: 1.05, radius: 1.08, color: [4.5, 1.7, 4.2] }],
    wells: [
      { x: -5.2, z: -3.2, mass: 0.55 },
      { x: 5.2, z: 3.2, mass: 0.55 },
    ],
    portals: [{ ax: 5.0, az: -3.6, bx: -5.0, bz: 3.6 }],
    crystals: [
      { x: 0, z: -5.6, noteIdx: 1 },
      { x: 6.8, z: 0, noteIdx: 3 },
      { x: 0, z: 5.6, noteIdx: 5 },
      { x: -6.8, z: 0, noteIdx: 6 },
      { x: -3.2, z: -5.8, noteIdx: 8 },
      { x: 3.2, z: 5.8, noteIdx: 9 },
    ],
    edges: [[0, 1], [1, 5], [5, 2], [2, 3], [3, 4], [4, 0]],
  },
  // 25 (moving crystals)
  {
    number: 25,
    arenaScale: 1,
    par: 2,
    scaleIdx: 0,
    tipKey: "tipMoving",
    stars: [{ x: 0, z: 0, mass: 1.05, radius: 1.12 }],
    crystals: ringCrystals(4, 5.4, 0, 2, 0.34),
    edges: loopEdges(4),
  },
  // 26
  {
    number: 26,
    arenaScale: 1,
    par: 2,
    scaleIdx: 1,
    stars: [{ x: 0, z: 0, mass: 1.1, radius: 1.12 }],
    crystals: [...ringCrystals(3, 4.0, 0, 2, 0.44), ...ringCrystals(3, 6.9, 60, 6, -0.3)],
    edges: [...loopEdges(3, 0), ...loopEdges(3, 3), [0, 3], [1, 4], [2, 5]],
  },
  // 27 (hosts Secret 3 trigger: place both a magnet well and a repulsor shield)
  {
    number: 27,
    arenaScale: 1,
    par: 2,
    scaleIdx: 2,
    stars: [
      { x: -3.2, z: 0, mass: 0.78, radius: 0.92, color: [4.8, 2.5, 1.0] },
      { x: 3.2, z: 0, mass: 0.78, radius: 0.92, color: [1.4, 3.3, 4.9] },
    ],
    crystals: [{ x: 0, z: 0, noteIdx: 2 }, ...ringCrystals(4, 6.2, 45, 4, 0.28)],
    edges: [[0, 1], [0, 2], [0, 3], [0, 4], ...loopEdges(4, 1)],
  },
  // 28
  {
    number: 28,
    arenaScale: 1,
    par: 3,
    scaleIdx: 1,
    stars: [{ x: 0, z: 0, mass: 0.96, radius: 1.04 }],
    repulsors: [
      { x: 5.8, z: 0, radius: 0.76 },
      { x: -5.8, z: 0, radius: 0.76 },
      { x: 0, z: 5.8, radius: 0.76 },
      { x: 0, z: -5.8, radius: 0.76 },
    ],
    crystals: ringCrystals(5, 4.2, 18, 2, -0.36),
    edges: loopEdges(5),
  },

  // 29 (expanded field, arenaScale = 1.38)
  {
    number: 29,
    arenaScale: 1.38,
    par: 2,
    scaleIdx: 0,
    tipKey: "tipExpand",
    stars: [{ x: 0, z: 0, mass: 1.55, radius: 1.35 }],
    crystals: ringCrystals(5, 8.8, 0, 2),
    edges: loopEdges(5),
  },
  // 30 (hosts Secret 4 trigger: chain 4 notes combo)
  {
    number: 30,
    arenaScale: 1.38,
    par: 2,
    scaleIdx: 0,
    stars: [{ x: 0, z: 0, mass: 1.6, radius: 1.32 }],
    crystals: ringCrystals(6, 8.6, 30, 1, 0.2),
    edges: [...loopEdges(6), ...starEdges(6, 2)],
  },
  // 31
  {
    number: 31,
    arenaScale: 1.38,
    par: 2,
    scaleIdx: 1,
    stars: [{ x: 0, z: 0, mass: 1.6, radius: 1.32 }],
    crystals: [...ringCrystals(3, 5.2, 0, 1), ...ringCrystals(4, 9.6, 45, 5)],
    edges: [...loopEdges(3, 0), ...loopEdges(4, 3), [0, 3], [1, 4], [2, 6]],
  },
  // 32
  {
    number: 32,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 2,
    stars: [
      { x: -4.8, z: 0, mass: 1.05, radius: 1.08, color: [4.8, 2.5, 1.0] },
      { x: 4.8, z: 0, mass: 1.05, radius: 1.08, color: [1.4, 3.4, 4.9] },
    ],
    crystals: [
      { x: 0, z: 0, noteIdx: 2 },
      { x: -9.8, z: 0, noteIdx: 3 },
      { x: 9.8, z: 0, noteIdx: 4 },
      { x: 0, z: 7.6, noteIdx: 6 },
      { x: 0, z: -7.6, noteIdx: 8 },
    ],
    edges: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 3], [3, 2], [2, 4], [4, 1]],
  },
  // 33
  {
    number: 33,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 1,
    stars: [{ x: 0, z: 0, mass: 1.5, radius: 1.3 }],
    repulsors: [
      { x: 6.4, z: 6.4, radius: 0.9 },
      { x: -6.4, z: 6.4, radius: 0.9 },
      { x: -6.4, z: -6.4, radius: 0.9 },
      { x: 6.4, z: -6.4, radius: 0.9 },
    ],
    crystals: ringCrystals(6, 9.2, 0, 2),
    edges: loopEdges(6),
  },
  // 34
  {
    number: 34,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 0,
    stars: [{ x: -2.8, z: 0, mass: 1.45, radius: 1.25 }],
    wells: [
      { x: 6.8, z: 3.4, mass: 0.85 },
      { x: 6.8, z: -3.4, mass: 0.85 },
    ],
    crystals: [
      { x: -9.2, z: 3.2, noteIdx: 1 },
      { x: -9.2, z: -3.2, noteIdx: 3 },
      { x: 1.2, z: 7.8, noteIdx: 4 },
      { x: 1.2, z: -7.8, noteIdx: 5 },
      { x: 10.4, z: 0, noteIdx: 7 },
      { x: 3.2, z: 0, noteIdx: 9 },
    ],
    edges: [[0, 2], [2, 4], [4, 3], [3, 1], [1, 0], [5, 4]],
  },
  // 35
  {
    number: 35,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 2,
    stars: [{ x: 0, z: 0, mass: 1.52, radius: 1.28 }],
    portals: [
      { ax: -8.6, az: -3.6, bx: 8.6, bz: 3.6, radius: 1.0 },
      { ax: -8.6, az: 3.6, bx: 8.6, bz: -3.6, radius: 1.0 },
    ],
    crystals: [
      { x: 0, z: 8.6, noteIdx: 2 },
      { x: 0, z: -8.6, noteIdx: 4 },
      { x: -5.4, z: 0, noteIdx: 5 },
      { x: 5.4, z: 0, noteIdx: 7 },
      { x: -4.2, z: 6.8, noteIdx: 8 },
      { x: 4.2, z: -6.8, noteIdx: 9 },
    ],
    edges: [[0, 4], [4, 2], [2, 1], [1, 5], [5, 3], [3, 0]],
  },
  // 36 (triple stars)
  {
    number: 36,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 1,
    tipKey: "tipTriple",
    stars: [
      { x: 0, z: -5.2, mass: 0.85, radius: 0.98, color: [4.7, 2.7, 1.0] },
      { x: -4.8, z: 3.8, mass: 0.85, radius: 0.98, color: [1.4, 3.3, 4.9] },
      { x: 4.8, z: 3.8, mass: 0.85, radius: 0.98, color: [4.4, 1.6, 4.4] },
    ],
    crystals: [
      { x: 0, z: 0.6, noteIdx: 2 },
      { x: 0, z: -9.8, noteIdx: 4 },
      { x: -9.2, z: 6.2, noteIdx: 5 },
      { x: 9.2, z: 6.2, noteIdx: 7 },
      { x: -5.6, z: -3.4, noteIdx: 8 },
      { x: 5.6, z: -3.4, noteIdx: 9 },
    ],
    edges: [[0, 1], [0, 2], [0, 3], [1, 4], [4, 2], [2, 3], [3, 5], [5, 1]],
  },
  // 37
  {
    number: 37,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 0,
    stars: [
      { x: -6.0, z: -1.6, mass: 0.78, radius: 0.92, color: [1.5, 3.1, 4.9] },
      { x: 0, z: 0, mass: 0.98, radius: 1.04, color: [4.8, 2.8, 1.1] },
      { x: 6.0, z: 1.6, mass: 0.78, radius: 0.92, color: [4.4, 1.6, 3.8] },
    ],
    crystals: ringCrystals(6, 9.2, 20, 2, 0.24),
    edges: loopEdges(6),
  },
  // 38
  {
    number: 38,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 2,
    stars: [{ x: 0, z: 0, mass: 1.55, radius: 1.3 }],
    portals: [{ ax: -8.2, az: 0, bx: 8.2, bz: 0, radius: 1.0 }],
    repulsors: [
      { x: 0, z: 6.8, radius: 0.88 },
      { x: 0, z: -6.8, radius: 0.88 },
    ],
    crystals: [...ringCrystals(4, 5.2, 45, 2, 0.36), ...ringCrystals(4, 9.8, 0, 6, -0.22)],
    edges: [...loopEdges(4, 0), ...loopEdges(4, 4)],
  },
  // 39
  {
    number: 39,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 1,
    stars: [
      { x: -4.6, z: -2.4, mass: 0.98, radius: 1.05, color: [4.8, 2.6, 1.0] },
      { x: 4.6, z: 2.4, mass: 0.98, radius: 1.05, color: [1.3, 3.4, 4.9] },
    ],
    wells: [
      { x: 4.6, z: -5.8, mass: 0.7 },
      { x: -4.6, z: 5.8, mass: 0.7 },
    ],
    crystals: ringCrystals(6, 8.8, 0, 1),
    edges: starEdges(6, 2),
  },
  // 40
  {
    number: 40,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 0,
    stars: [{ x: 0, z: 0, mass: 1.62, radius: 1.32 }],
    portals: [
      { ax: -6.2, az: -6.2, bx: 6.2, bz: 6.2, radius: 1.0 },
      { ax: 6.2, az: -6.2, bx: -6.2, bz: 6.2, radius: 1.0 },
    ],
    crystals: [
      { x: 0, z: 9.4, noteIdx: 2 },
      { x: 9.4, z: 0, noteIdx: 4 },
      { x: 0, z: -9.4, noteIdx: 6 },
      { x: -9.4, z: 0, noteIdx: 8 },
      ...ringCrystals(3, 4.6, 30, 3, 0.35),
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 4]],
  },
  // 41
  {
    number: 41,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 2,
    stars: [
      { x: 0, z: -4.8, mass: 1.02, radius: 1.05, color: [4.6, 1.7, 3.8] },
      { x: 0, z: 4.8, mass: 1.02, radius: 1.05, color: [1.4, 3.4, 4.8] },
    ],
    repulsors: [
      { x: -6.6, z: 0, radius: 0.88 },
      { x: 6.6, z: 0, radius: 0.88 },
    ],
    crystals: [{ x: 0, z: 0, noteIdx: 2 }, ...ringCrystals(6, 9.2, 30, 3, -0.26)],
    edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], ...loopEdges(6, 1)],
  },
  // 42
  {
    number: 42,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 1,
    stars: [{ x: 0, z: 0, mass: 1.5, radius: 1.25 }],
    wells: [
      { x: -7.2, z: 0, mass: 0.72 },
      { x: 7.2, z: 0, mass: 0.72 },
      { x: 0, z: 7.2, mass: 0.72 },
    ],
    crystals: [
      { x: -10.2, z: -3.2, noteIdx: 1 },
      { x: 10.2, z: -3.2, noteIdx: 3 },
      { x: 0, z: -9.6, noteIdx: 5 },
      { x: -5.4, z: 8.6, noteIdx: 6 },
      { x: 5.4, z: 8.6, noteIdx: 8 },
      { x: 0, z: 3.8, noteIdx: 9 },
    ],
    edges: [[0, 2], [2, 1], [1, 4], [4, 5], [5, 3], [3, 0]],
  },
  // 43
  {
    number: 43,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 0,
    stars: [
      { x: -4.4, z: 0, mass: 0.96, radius: 1.02, color: [4.8, 2.7, 1.0] },
      { x: 4.4, z: 0, mass: 0.96, radius: 1.02, color: [1.4, 3.4, 4.9] },
    ],
    portals: [{ ax: 0, az: -7.6, bx: 0, bz: 7.6, radius: 1.0 }],
    crystals: [
      ...ringCrystals(4, 5.0, 45, 2, 0.34),
      { x: -9.8, z: 0, noteIdx: 6 },
      { x: 9.8, z: 0, noteIdx: 8 },
    ],
    edges: [...loopEdges(4, 0), [4, 1], [4, 2], [5, 0], [5, 3]],
  },
  // 44
  {
    number: 44,
    arenaScale: 1.38,
    par: 4,
    scaleIdx: 2,
    stars: [
      { x: 0, z: -5.4, mass: 0.84, radius: 0.96, color: [4.8, 2.6, 1.0] },
      { x: -4.9, z: 3.9, mass: 0.84, radius: 0.96, color: [1.4, 3.3, 4.9] },
      { x: 4.9, z: 3.9, mass: 0.84, radius: 0.96, color: [4.2, 1.5, 4.6] },
    ],
    repulsors: [{ x: 0, z: 0.6, radius: 0.85 }],
    crystals: ringCrystals(7, 9.5, -90, 2, 0.22),
    edges: [...loopEdges(7), ...starEdges(7, 2)],
  },
  // 45 (hosts Secret 5 trigger: pass a portal and bounce off a shield)
  {
    number: 45,
    arenaScale: 1.38,
    par: 3,
    scaleIdx: 1,
    stars: [{ x: 0, z: 0, mass: 1.56, radius: 1.28 }],
    portals: [{ ax: -8.2, az: 3.8, bx: 8.2, bz: -3.8, radius: 1.0 }],
    repulsors: [
      { x: 4.6, z: 6.4, radius: 0.86 },
      { x: -4.6, z: -6.4, radius: 0.86 },
    ],
    crystals: ringCrystals(6, 9.2, 15, 2, 0.2),
    edges: loopEdges(6),
  },
  // 46
  {
    number: 46,
    arenaScale: 1.38,
    par: 4,
    scaleIdx: 0,
    stars: [{ x: 0, z: 0, mass: 1.68, radius: 1.34 }],
    wells: [
      { x: -7.4, z: -4.2, mass: 0.72 },
      { x: 7.4, z: 4.2, mass: 0.72 },
    ],
    portals: [{ ax: 7.4, az: -4.8, bx: -7.4, bz: 4.8, radius: 1.0 }],
    crystals: [...ringCrystals(4, 5.4, 0, 2, -0.35), ...ringCrystals(4, 9.8, 45, 6, 0.22)],
    edges: [...loopEdges(4, 0), ...loopEdges(4, 4), [0, 4], [1, 5], [2, 6], [3, 7]],
  },
  // 47
  {
    number: 47,
    arenaScale: 1.38,
    par: 4,
    scaleIdx: 2,
    stars: [
      { x: -4.8, z: -2.0, mass: 0.95, radius: 1.02, color: [4.6, 1.8, 4.2] },
      { x: 4.8, z: 2.0, mass: 0.95, radius: 1.02, color: [1.4, 3.5, 4.9] },
    ],
    repulsors: [
      { x: 0, z: 7.6, radius: 0.88 },
      { x: 0, z: -7.6, radius: 0.88 },
      { x: -8.6, z: 3.4, radius: 0.82 },
      { x: 8.6, z: -3.4, radius: 0.82 },
    ],
    crystals: [{ x: 0, z: 0, noteIdx: 2 }, ...ringCrystals(6, 8.8, 15, 3, 0.28)],
    edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], ...loopEdges(6, 1)],
  },
  // 48
  {
    number: 48,
    arenaScale: 1.38,
    par: 4,
    scaleIdx: 1,
    stars: [
      { x: 0, z: -5.4, mass: 0.86, radius: 0.96, color: [4.8, 2.7, 1.0] },
      { x: -5.0, z: 3.8, mass: 0.86, radius: 0.96, color: [1.4, 3.4, 4.9] },
      { x: 5.0, z: 3.8, mass: 0.86, radius: 0.96, color: [4.4, 1.6, 4.2] },
    ],
    portals: [{ ax: -8.2, az: -4.2, bx: 8.2, bz: -4.2, radius: 1.0 }],
    wells: [{ x: 0, z: 8.4, mass: 0.72 }],
    crystals: [{ x: 0, z: 0.5, noteIdx: 2 }, ...ringCrystals(6, 9.6, 0, 3, -0.24)],
    edges: [...loopEdges(6, 1), [0, 1], [0, 3], [0, 5]],
  },
  // 49
  {
    number: 49,
    arenaScale: 1.38,
    par: 4,
    scaleIdx: 0,
    stars: [
      { x: -4.5, z: -1.6, mass: 0.95, radius: 1.05, color: [5.0, 2.8, 1.1] },
      { x: 4.5, z: 1.6, mass: 0.95, radius: 1.05, color: [1.5, 3.6, 5.0] },
    ],
    portals: [{ ax: -8.4, az: 5.6, bx: 8.4, bz: -5.6, radius: 1.04 }],
    wells: [{ x: 0, z: -8.2, mass: 0.72 }],
    repulsors: [{ x: 0, z: 8.0, radius: 0.9 }],
    crystals: [{ x: 0, z: 0, noteIdx: 2 }, ...ringCrystals(7, 9.4, 10, 2, 0.24)],
    edges: [...loopEdges(7, 1), [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7]],
  },
]

// Секретные уровни S1..S5
export const SECRET_LEVELS: LevelDef[] = [
  // S1 (открывается с уровня 4)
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
  // S2 (открывается с уровня 11)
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
  // S3 (открывается с уровня 27)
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
  // S4 (открывается с уровня 30)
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
  // S5 (открывается с уровня 45)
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
