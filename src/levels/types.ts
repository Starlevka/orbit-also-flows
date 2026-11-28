// Level and sandbox data definitions

import type { Strings } from "../core/i18n"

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
