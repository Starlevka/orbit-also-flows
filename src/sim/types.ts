// Simulation state types, entity interfaces, and physics constants

import type { AchievementId } from "../core/achievements"
import type { Lang } from "../core/i18n"
import type { SandboxPreset, TipKey } from "../levels"

export type AppMode = "puzzle" | "sandbox"
export type ToolMode = "launch" | "well" | "repulsor" | "camera"
export type SpeedMode = "slow" | "normal" | "fast" | "paused"
export type GraphicsQuality = "low" | "medium" | "high"

export const G = 36.0
export const SOFTENING_SQ = 1.15
export const MAX_PLANETS = 12
export const MAX_CUSTOM_WELLS = 2
export const MAX_CUSTOM_REPULSORS = 2
export const MAX_LAUNCH_SPEED = 7.4
export const SLING_GAIN = 0.94
export const PREVIEW_STEPS = 22

export interface SimState {
  lang: Lang
  mode: AppMode
  endless: boolean
  endlessUnlocked: boolean
  endlessStage: number
  secretIndex: number | null
  tool: ToolMode
  speedMode: SpeedMode
  graphicsQuality: GraphicsQuality
  levelIndex: number
  maxUnlockedLevelIndex: number
  levelNumber: number
  levelPar: number
  arenaScale: number
  activeTipKey: TipKey | null
  presetIndex: number
  presetNameKey: SandboxPreset["nameKey"]
  scaleIdx: number
  litCrystals: number
  totalCrystals: number
  planetCount: number
  customWellsCount: number
  customRepulsorsCount: number
  launchesUsed: number
  notesPlayed: number
  recentNotes: string[]
  combo: number
  starsByLevel: Record<number, number>
  secretStars: Record<number, number>
  unlockedSecrets: boolean[]
  allSecretsCollected: boolean
  totalStarsEarned: number
  maxStarsTotal: number
  lastEarnedStars: number
  replayingMelody: boolean
  victoryVisible: boolean
  campaignFinale: boolean
  volume: number
  musicVolume: number
  muted: boolean
  gyroEnabled: boolean
  gyroAvailable: boolean
  unlockedAchievements: AchievementId[]
}

export interface StarBody {
  x: number
  z: number
  mass: number
  radius: number
  root: Node
  ringA: Node
  ringB: Node
  core: Mesh
  light: Light
  wind: Particles
  flare: number
  lastLightIntensity: number
}

export interface CrystalBody {
  x: number
  z: number
  noteIdx: number
  orbitSpeed: number
  orbitRadius: number
  orbitAngle: number
  orbitCx: number
  orbitCz: number
  lit: boolean
  previewTarget: boolean
  cooldown: number
  pulse: number
  phase: number
  root: Node
  mesh: Mesh
  halo: Mesh
}

export interface ConstellationEdge {
  a: number
  b: number
  lit: boolean
  pulse: number
  length: number
  midX: number
  midZ: number
  mesh: Mesh
}

export interface WellBody {
  x: number
  z: number
  mass: number
  fixed: boolean
  root: Node
  ringA: Node
  ringB: Node
}

export interface RepulsorBody {
  x: number
  z: number
  radius: number
  fixed: boolean
  pulse: number
  root: Node
  core: Mesh
  ring: Mesh
}

export interface PortalPairBody {
  ax: number
  az: number
  bx: number
  bz: number
  radius: number
  pulseA: number
  pulseB: number
  rootA: Node
  rootB: Node
  ringA1: Node
  ringA2: Node
  ringB1: Node
  ringB2: Node
}

export interface PlanetBody {
  x: number
  z: number
  vx: number
  vz: number
  radius: number
  age: number
  phase: number
  colorIdx: number
  starCooldown: number
  conjunctionCooldown: number
  portalCooldown: number
  resumeTrailFrames: number
  crystalsLitCount: number
  node: Node
  mesh: Mesh
  ring?: Mesh
  trail: Trail
}

export interface Shockwave {
  mesh: Mesh
  mat: Material
  rgb: [number, number, number]
  age: number
  duration: number
  maxScale: number
  active: boolean
}

export interface PatternStep {
  crystalIdx: number
  noteIdx: number
  atTime: number
}
