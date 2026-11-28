// 3D-сцена, гравитационная симуляция, управление камерой и повтор мелодии

import {
  AchievementTracker,
  type AchievementDef,
  type AchievementId,
} from "./achievements"
import { AudioEngine } from "./audioEngine"
import { createCompassCrossGeometry, createCrystalGeometry, createTorusGeometry } from "./geometry"
import { DICT, loadSavedLang, saveLang, type Lang, type Strings } from "./i18n"
import {
  LEVELS,
  SANDBOX_PRESETS,
  SECRET_LEVELS,
  generateEndlessLevel,
  type LevelDef,
  type SandboxPreset,
  type TipKey,
} from "./levels"

export type AppMode = "puzzle" | "sandbox"
export type ToolMode = "launch" | "well" | "repulsor" | "camera"
export type SpeedMode = "slow" | "normal" | "fast" | "paused"

export interface SimState {
  lang: Lang
  mode: AppMode
  endless: boolean
  endlessUnlocked: boolean
  endlessStage: number
  secretIndex: number | null
  tool: ToolMode
  speedMode: SpeedMode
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
  muted: boolean
  gyroEnabled: boolean
  gyroAvailable: boolean
  unlockedAchievements: AchievementId[]
}

interface StarBody {
  x: number
  z: number
  mass: number
  radius: number
  root: Node
  ringA: Node
  ringB: Node
  core: Mesh
  light: Light
  flare: number
}

interface CrystalBody {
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

interface ConstellationEdge {
  a: number
  b: number
  lit: boolean
  pulse: number
  length: number
  midX: number
  midZ: number
  mesh: Mesh
}

interface WellBody {
  x: number
  z: number
  mass: number
  fixed: boolean
  root: Node
  ringA: Node
  ringB: Node
}

interface RepulsorBody {
  x: number
  z: number
  radius: number
  fixed: boolean
  pulse: number
  root: Node
  core: Mesh
  ring: Mesh
}

interface PortalPairBody {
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

interface PlanetBody {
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
  node: Node
  mesh: Mesh
  ring?: Mesh
  trail: Trail
}

interface Shockwave {
  mesh: Mesh
  mat: Material
  rgb: [number, number, number]
  age: number
  duration: number
  maxScale: number
  active: boolean
}

interface PatternStep {
  crystalIdx: number
  noteIdx: number
  atTime: number
}

interface CosmicTheme {
  skybox: string
  nebulaA: [number, number, number, number]
  nebulaB: [number, number, number, number]
  nebulaC: [number, number, number, number]
}

const COSMIC_THEMES: CosmicTheme[] = [
  // 0: Midnight Sapphire & Indigo (Levels 1..10)
  {
    skybox: "#040717",
    nebulaA: [0.16, 0.34, 0.85, 0.42],
    nebulaB: [0.44, 0.18, 0.76, 0.34],
    nebulaC: [0.1, 0.56, 0.74, 0.24],
  },
  // 1: Amethyst Nebula (Levels 11..20)
  {
    skybox: "#09051a",
    nebulaA: [0.58, 0.18, 0.86, 0.42],
    nebulaB: [0.22, 0.28, 0.82, 0.34],
    nebulaC: [0.82, 0.26, 0.58, 0.26],
  },
  // 2: Aurora Teal (Levels 21..28)
  {
    skybox: "#030f18",
    nebulaA: [0.08, 0.64, 0.68, 0.4],
    nebulaB: [0.14, 0.32, 0.78, 0.34],
    nebulaC: [0.24, 0.74, 0.54, 0.24],
  },
  // 3: Rose-Plum Deep Space (Levels 29..39, Expanded Field)
  {
    skybox: "#110516",
    nebulaA: [0.76, 0.2, 0.52, 0.4],
    nebulaB: [0.34, 0.14, 0.68, 0.36],
    nebulaC: [0.9, 0.48, 0.24, 0.24],
  },
  // 4: Golden Supernova (Levels 40..49 & Secrets)
  {
    skybox: "#090818",
    nebulaA: [0.86, 0.54, 0.18, 0.38],
    nebulaB: [0.2, 0.34, 0.82, 0.34],
    nebulaC: [0.64, 0.24, 0.84, 0.28],
  },
]

const G = 36.0
const SOFTENING_SQ = 1.15
const MAX_PLANETS = 12
const MAX_CUSTOM_WELLS = 2
const MAX_CUSTOM_REPULSORS = 2
const MAX_LAUNCH_SPEED = 7.4
const SLING_GAIN = 0.94
const PREVIEW_STEPS = 22
const STORAGE_STARS = "orbit_flows_stars_v3"
const STORAGE_SECRETS = "orbit_flows_sec_stars_v3"
const STORAGE_TIPS = "orbit_flows_tips_v1"

export class OrbitalSimulation {
  readonly scene: Scene
  readonly audio: AudioEngine
  readonly achievements: AchievementTracker

  private lang: Lang
  private mode: AppMode = "puzzle"
  private endless = false
  private endlessStage = 50
  private secretIndex: number | null = null
  private tool: ToolMode = "launch"
  private speedMode: SpeedMode = "normal"
  private levelIndex = 0
  private currentLevel: LevelDef = LEVELS[0]
  private presetIndex = 0
  private launchesUsed = 0
  private notesPlayed = 0
  private recentNotes: string[] = []
  private combo = 0
  private lastNoteTime = -10
  private levelComplete = false
  private victoryVisible = false
  private campaignFinale = false
  private lastEarnedStars = 0
  private starsByLevel: Record<number, number> = {}
  private secretStars: Record<number, number> = {}
  private seenTips = new Set<string>()
  private activeTipKey: TipKey | null = null
  private gyroEnabled = false

  // Per-level secret triggers
  private starDivesInLevel = 0
  private placedWellInLevel = false
  private placedRepulsorInLevel = false
  private passedPortalInLevel = false
  private bouncedShieldInLevel = false

  // End-of-level musical pattern replay
  private recordedPattern: PatternStep[] = []
  private replayingMelody = false
  private replayTimers: number[] = []

  // Backdrop & animated cosmic nebula layers
  private backdropRingRoot: Node
  private nebulaRoot: Node
  private nebulaMats: Material[] = []
  private nebulaPlanes: Mesh[] = []
  private currentThemeIdx = -1
  private currentArenaScale = 1.0
  private targetArenaScale = 1.0

  // Общие геометрии и переиспользуемые материалы
  private worldRoot: Node
  private crystalGeo: Geometry
  private crystalHaloGeo: Geometry
  private shockwaveGeo: Geometry
  private wellRingGeo: Geometry
  private repulsorRingGeo: Geometry
  private starRingGeo: Geometry
  private planetRingGeo: Geometry
  private portalRingGeo: Geometry
  private beamGeo: Geometry

  private sharedCrystalDormant: Material
  private sharedCrystalLit: Material
  private sharedHaloDormant: Material
  private sharedHaloLit: Material
  private sharedEdgeDormant: Material
  private sharedEdgeLit: Material

  // Dynamic entities
  private stars: StarBody[] = []
  private crystals: CrystalBody[] = []
  private edges: ConstellationEdge[] = []
  private wells: WellBody[] = []
  private repulsors: RepulsorBody[] = []
  private portals: PortalPairBody[] = []
  private planets: PlanetBody[] = []
  private shockwaves: Shockwave[] = []
  private burstGold: Particles
  private burstCyan: Particles
  private burstViolet: Particles

  // Slingshot aim preview
  private aimAnchor: Mesh
  private aimLine: Mesh
  private aimAnchorMatCyan: Material
  private aimAnchorMatGold: Material
  private previewDots: Mesh[] = []
  private previewMatsCyan: Material[] = []
  private previewMatsGold: Material[] = []
  private aiming = false
  private aimHitsCrystal = false
  private aimTimeScale = 1.0
  private aimStart = { x: 0, z: 0 }
  private aimCurrent = { x: 0, z: 0 }

  // Camera spherical coordinates
  private camYaw = 0.45
  private camPitch = 0.92
  private camDist = 29.5
  private targetYaw = 0.45
  private targetPitch = 0.92
  private targetDist = 29.5
  private userInteracted = false
  private elapsed = 0
  private nextColorIdx = 0

  // Pointer tracking
  private activePointers = new Map<number, { x: number; y: number }>()
  private pinchPrevDist = 0
  private pinchPrevCenter = { x: 0, y: 0 }

  private loopId = 0
  private listeners: Array<(state: SimState) => void> = []
  private bannerListeners: Array<(title: string, subtitle: string) => void> = []

  constructor(audioEngine: AudioEngine) {
    this.audio = audioEngine
    this.achievements = new AchievementTracker()
    this.lang = loadSavedLang()
    this.loadProgress()

    const isMobile = device.platform === "android" || device.platform === "ios"
    this.scene = new Scene({
      skybox: COSMIC_THEMES[0].skybox,
      environmentIntensity: 14000,
      exposureCompensation: 0.75,
      antialias: isMobile ? 2 : 4,
      postProcessing: {
        toneMapping: "aces",
        contrast: 1.08,
        vibrance: 1.18,
        saturation: 1.06,
        bloom: {
          intensity: 0.36,
          threshold: true,
          levels: isMobile ? 5 : 7,
          quality: isMobile ? "low" : "medium",
          lensFlare: true,
        },
        vignette: {
          midPoint: 0.42,
          roundness: 0.52,
          feather: 0.68,
          color: "#02030a",
        },
      },
    })

    const keySun = Light.sun({
      direction: [-0.35, -0.85, -0.4],
      intensity: 42000,
      color: "#b8d0ff",
      shadowsQuality: 0,
    })
    this.scene.add(keySun)

    this.scene.camera.fov = 52
    this.scene.camera.near = 0.2
    this.scene.camera.far = 220
    this.updateCameraTransform(1)

    // Pre-build shared geometries
    this.crystalGeo = createCrystalGeometry(0.44, 0.92, 6)
    this.crystalHaloGeo = createTorusGeometry(0.72, 0.026, 32, 8)
    this.shockwaveGeo = createTorusGeometry(1.0, 0.045, 36, 8)
    this.wellRingGeo = createTorusGeometry(1.05, 0.032, 32, 8)
    this.repulsorRingGeo = createTorusGeometry(0.88, 0.045, 30, 8)
    this.starRingGeo = createTorusGeometry(1.48, 0.03, 40, 8)
    this.planetRingGeo = createTorusGeometry(0.56, 0.026, 26, 6)
    this.portalRingGeo = createTorusGeometry(0.9, 0.055, 32, 8)
    this.beamGeo = Geometry.box([1, 1, 1])

    // Общие материалы для кристаллов, колец и рёбер созвездий
    this.sharedCrystalDormant = Material.lit({
      color: "#3f9cff",
      roughness: 0.14,
      metallic: 0.38,
      emissive: [0.35, 0.95, 2.25],
    })
    this.sharedCrystalLit = Material.lit({
      color: "#fff5d1",
      roughness: 0.1,
      metallic: 0.25,
      emissive: [3.8, 2.85, 1.15],
    })
    this.sharedHaloDormant = Material.lit({
      color: "#6ec8ff",
      roughness: 0.2,
      metallic: 0.5,
      emissive: [0.45, 1.35, 2.6],
    })
    this.sharedHaloLit = Material.lit({
      color: "#ffe69e",
      roughness: 0.16,
      metallic: 0.4,
      emissive: [3.6, 2.7, 1.0],
    })
    this.sharedEdgeDormant = Material.lit({
      color: "#15254d",
      roughness: 0.5,
      metallic: 0.2,
      emissive: [0.1, 0.24, 0.58],
    })
    this.sharedEdgeLit = Material.lit({
      color: "#fff4cc",
      roughness: 0.12,
      metallic: 0.2,
      emissive: [3.5, 2.65, 0.92],
    })

    this.nebulaRoot = new Node()
    this.scene.add(this.nebulaRoot)
    this.backdropRingRoot = new Node()
    this.scene.add(this.backdropRingRoot)
    this.buildCosmicBackdrop()
    this.applyCosmicTheme(0)

    this.worldRoot = new Node()
    this.scene.add(this.worldRoot)

    this.burstGold = this.createBurstEmitter("#ffd86b", 3.6)
    this.burstCyan = this.createBurstEmitter("#5ae6ff", 3.4)
    this.burstViolet = this.createBurstEmitter("#c07bff", 3.2)
    this.scene.add(this.burstGold, this.burstCyan, this.burstViolet)

    for (let i = 0; i < 6; i++) {
      const mat = Material.unlit({
        color: [1, 0.88, 0.55, 0.9],
        transparent: true,
        depthWrite: false,
      })
      const mesh = Mesh.from(this.shockwaveGeo, { material: mat })
      mesh.visible = false
      this.scene.add(mesh)
      this.shockwaves.push({
        mesh,
        mat,
        rgb: [1, 0.88, 0.55],
        age: 0,
        duration: 0.58,
        maxScale: 3.1,
        active: false,
      })
    }

    const ambientDust = new Particles({
      maxParticles: 110,
      rate: 12,
      space: "world",
      blend: "add",
      emissive: 1.9,
      soft: true,
      shape: { type: "box", min: [-14, -2.5, -14], max: [14, 3.0, 14] },
      startVelocity: { speed: { min: 0.05, max: 0.25 } },
      lifetime: { min: 4.0, max: 7.5 },
      size: curve(0.14).from(0).via(0.5, 1).to(0),
      opacity: curve(0.55).fade(0.25, 0.35),
      color: colorCurve("#7ec8ff").from("#b088ff").to("#ffe194"),
    })
    this.scene.add(ambientDust)

    this.aimAnchorMatCyan = Material.lit({
      color: "#ffffff",
      roughness: 0.2,
      metallic: 0.2,
      emissive: [1.4, 3.4, 4.4],
    })
    this.aimAnchorMatGold = Material.lit({
      color: "#fff8d6",
      roughness: 0.15,
      metallic: 0.2,
      emissive: [4.2, 3.1, 0.95],
    })
    this.aimAnchor = Mesh.sphere({ radius: 0.28, material: this.aimAnchorMatCyan })
    this.aimAnchor.visible = false
    this.scene.add(this.aimAnchor)

    this.aimLine = Mesh.box({ size: [0.09, 0.04, 1.0], material: this.aimAnchorMatCyan })
    this.aimLine.visible = false
    this.scene.add(this.aimLine)

    const dotGeo = Geometry.sphere({ radius: 0.15, widthSegments: 8, heightSegments: 6 })
    for (let i = 0; i < PREVIEW_STEPS; i++) {
      const fade = 1 - i / (PREVIEW_STEPS + 2)
      const matC = Material.lit({
        color: "#a8ecff",
        roughness: 0.2,
        metallic: 0.1,
        emissive: [0.9 * fade + 0.4, 2.5 * fade + 0.5, 3.8 * fade + 0.6],
      })
      const matG = Material.lit({
        color: "#fff2bd",
        roughness: 0.15,
        metallic: 0.1,
        emissive: [3.6 * fade + 0.9, 2.7 * fade + 0.6, 0.8 * fade + 0.25],
      })
      this.previewMatsCyan.push(matC)
      this.previewMatsGold.push(matG)
      const dot = Mesh.from(dotGeo, { material: matC })
      dot.scale = 0.45 + fade * 0.78
      dot.visible = false
      this.scene.add(dot)
      this.previewDots.push(dot)
    }

    this.bindTouchControls()
    device.addEventListener("resize", () => {
      if (!this.userInteracted) {
        this.targetDist = this.idealCamDist(this.mode === "puzzle" ? 21.5 : 22.5)
      }
    })
  }

  get strings(): Strings {
    return DICT[this.lang]
  }

  get maxUnlockedLevelIndex(): number {
    let highest = -1
    for (const k of Object.keys(this.starsByLevel)) {
      const idx = Number(k)
      if ((this.starsByLevel[idx] ?? 0) > 0 && idx > highest) {
        highest = idx
      }
    }
    return Math.min(LEVELS.length - 1, highest + 1)
  }

  start(): void {
    this.loadLevel(this.maxUnlockedLevelIndex, true)
    this.loopId = setLoop((dt) => this.step(dt))
  }

  destroy(): void {
    this.clearReplayTimers()
    if (this.loopId) {
      clearLoop(this.loopId)
      this.loopId = 0
    }
    if (this.gyroEnabled) {
      device.motion.stop()
      this.gyroEnabled = false
    }
  }

  onStateChange(cb: (state: SimState) => void): () => void {
    this.listeners.push(cb)
    cb(this.getState())
    return () => {
      const i = this.listeners.indexOf(cb)
      if (i >= 0) this.listeners.splice(i, 1)
    }
  }

  onBanner(cb: (title: string, subtitle: string) => void): void {
    this.bannerListeners.push(cb)
  }

  private pushBanner(title: string, subtitle: string): void {
    for (const cb of this.bannerListeners) cb(title, subtitle)
  }

  private grantAchievement(id: AchievementId): void {
    const def: AchievementDef | null = this.achievements.unlock(id)
    if (!def) return
    const s = this.strings
    const title = this.achievements.getTitle(def, this.lang)
    const kicker = def.secretIndex !== undefined ? s.secretUnlockedBanner : s.achievementUnlocked
    this.pushBanner(kicker, title)
    this.audio.playBell(8, [0, 0, 0], 0.5)
    device.vibrate("success")
    this.emitState()
  }

  getState(): SimState {
    const level = this.currentLevel
    const preset = SANDBOX_PRESETS[this.presetIndex]
    const litCrystals = this.crystals.reduce((acc, c) => acc + (c.lit ? 1 : 0), 0)
    let totalStarsEarned = 0
    for (const k of Object.keys(this.starsByLevel)) {
      totalStarsEarned += this.starsByLevel[Number(k)] || 0
    }
    const unlockedSecrets = [0, 1, 2, 3, 4].map((i) => this.achievements.isSecretUnlocked(i))
    const allSecretsCollected = [0, 1, 2, 3, 4].every((i) => (this.secretStars[i] ?? 0) > 0)
    const maxUnlocked = this.maxUnlockedLevelIndex
    const endlessUnlocked = (this.starsByLevel[LEVELS.length - 1] ?? 0) > 0

    return {
      lang: this.lang,
      mode: this.mode,
      endless: this.endless,
      endlessUnlocked,
      endlessStage: this.endlessStage,
      secretIndex: this.secretIndex,
      tool: this.tool,
      speedMode: this.speedMode,
      levelIndex: this.levelIndex,
      maxUnlockedLevelIndex: maxUnlocked,
      levelNumber: level.number,
      levelPar: level.par,
      arenaScale: this.targetArenaScale,
      activeTipKey: this.activeTipKey,
      presetIndex: this.presetIndex,
      presetNameKey: preset.nameKey,
      scaleIdx: this.audio.scaleIdx,
      litCrystals,
      totalCrystals: this.crystals.length,
      planetCount: this.planets.length,
      customWellsCount: this.wells.filter((w) => !w.fixed).length,
      customRepulsorsCount: this.repulsors.filter((r) => !r.fixed).length,
      launchesUsed: this.launchesUsed,
      notesPlayed: this.notesPlayed,
      recentNotes: [...this.recentNotes],
      combo: this.combo,
      starsByLevel: { ...this.starsByLevel },
      secretStars: { ...this.secretStars },
      unlockedSecrets,
      allSecretsCollected,
      totalStarsEarned,
      maxStarsTotal: LEVELS.length * 3,
      lastEarnedStars: this.lastEarnedStars,
      replayingMelody: this.replayingMelody,
      victoryVisible: this.victoryVisible,
      campaignFinale: this.campaignFinale,
      muted: this.audio.muted,
      gyroEnabled: this.gyroEnabled,
      gyroAvailable: device.motion.available,
      unlockedAchievements: this.achievements.getAllUnlocked(),
    }
  }

  private emitState(): void {
    const s = this.getState()
    for (const cb of this.listeners) cb(s)
  }

  private recordNote(label: string): void {
    this.notesPlayed++
    if (this.elapsed - this.lastNoteTime < 1.9) {
      this.combo = Math.min(99, this.combo + 1)
    } else {
      this.combo = 1
    }
    this.lastNoteTime = this.elapsed
    this.recentNotes.push(label)
    if (this.recentNotes.length > 3) {
      this.recentNotes.shift()
    }

    if (
      this.mode === "puzzle" &&
      !this.endless &&
      this.secretIndex === null &&
      this.currentLevel.number === 30 &&
      this.combo >= 4
    ) {
      this.grantAchievement("secret_30")
    }
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_STARS)
      if (raw) {
        const obj = JSON.parse(raw)
        if (obj && typeof obj === "object") {
          for (const [k, v] of Object.entries(obj)) {
            const idx = Number(k)
            const stars = Number(v)
            if (Number.isInteger(idx) && stars >= 1 && stars <= 3) {
              this.starsByLevel[idx] = stars
            }
          }
        }
      }
      const rawSec = localStorage.getItem(STORAGE_SECRETS)
      if (rawSec) {
        const obj = JSON.parse(rawSec)
        if (obj && typeof obj === "object") {
          for (const [k, v] of Object.entries(obj)) {
            const idx = Number(k)
            const stars = Number(v)
            if (Number.isInteger(idx) && stars >= 1 && stars <= 3) {
              this.secretStars[idx] = stars
            }
          }
        }
      }
      const rawTips = localStorage.getItem(STORAGE_TIPS)
      if (rawTips) {
        const arr = JSON.parse(rawTips)
        if (Array.isArray(arr)) {
          for (const t of arr) if (typeof t === "string") this.seenTips.add(t)
        }
      }
    } catch {
      // ignore
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(STORAGE_STARS, JSON.stringify(this.starsByLevel))
      localStorage.setItem(STORAGE_SECRETS, JSON.stringify(this.secretStars))
      localStorage.setItem(STORAGE_TIPS, JSON.stringify(Array.from(this.seenTips)))
    } catch {
      // ignore
    }
  }

  // Фон космоса и смена палитр

  private buildCosmicBackdrop(): void {
    // 1. Procedural radial-gradient Canvas texture for layered cosmic nebula clouds
    const nebCanvas = new Canvas(256, 256)
    const grad = nebCanvas.createRadialGradient(128, 128, 6, 128, 128, 124)
    grad.addColorStop(0.0, "rgba(255, 255, 255, 1.0)")
    grad.addColorStop(0.32, "rgba(255, 255, 255, 0.52)")
    grad.addColorStop(0.68, "rgba(255, 255, 255, 0.14)")
    grad.addColorStop(1.0, "rgba(255, 255, 255, 0.0)")
    nebCanvas.fillStyle = grad
    nebCanvas.fillRect(0, 0, 256, 256)

    const planeGeo = Geometry.plane({ normal: [0, 1, 0] })
    const nebulaLayouts: Array<{ pos: [number, number, number]; scale: [number, number, number] }> = [
      { pos: [-7, -14, -6], scale: [46, 1, 38] },
      { pos: [9, -18, 7], scale: [44, 1, 40] },
      { pos: [0, -23, 0], scale: [64, 1, 56] },
    ]
    for (const nl of nebulaLayouts) {
      const mat = Material.unlit({
        color: [0.2, 0.4, 0.85, 0.35],
        map: nebCanvas,
        transparent: true,
        depthWrite: false,
        doubleSided: true,
      })
      const m = Mesh.from(planeGeo, { material: mat, position: nl.pos, scale: nl.scale })
      this.nebulaRoot.add(m)
      this.nebulaMats.push(mat)
      this.nebulaPlanes.push(m)
    }

    // 2. Astrolabe rings
    const ringConfigs = [
      { r: 4.0, tube: 0.022, emissive: [0.22, 0.42, 0.95] as [number, number, number] },
      { r: 7.4, tube: 0.024, emissive: [0.25, 0.34, 0.82] as [number, number, number] },
      { r: 10.8, tube: 0.02, emissive: [0.18, 0.24, 0.62] as [number, number, number] },
    ]
    for (const rc of ringConfigs) {
      const geo = createTorusGeometry(rc.r, rc.tube, 72, 6)
      const mat = Material.lit({
        color: "#1b2852",
        roughness: 0.4,
        metallic: 0.3,
        emissive: rc.emissive,
      })
      const ring = Mesh.from(geo, { material: mat, position: [0, -0.22, 0] })
      this.backdropRingRoot.add(ring)
    }

    const compassMat = Material.lit({
      color: "#1a2548",
      roughness: 0.5,
      metallic: 0.2,
      emissive: [0.14, 0.22, 0.52],
      doubleSided: true,
    })
    const compass = Mesh.from(createCompassCrossGeometry(2.1, 11.2, 0.024), {
      material: compassMat,
      position: [0, -0.24, 0],
    })
    this.backdropRingRoot.add(compass)

    // 160 фоновых звёзд в 4 InstancedMesh-батчах
    const starGeo = Geometry.sphere({ radius: 0.11, widthSegments: 6, heightSegments: 5 })
    const starMats = [
      Material.lit({ color: "#ffffff", emissive: [1.9, 2.1, 2.8] }),
      Material.lit({ color: "#ffe7c2", emissive: [2.4, 1.8, 1.1] }),
      Material.lit({ color: "#b5dcff", emissive: [1.2, 2.0, 3.0] }),
      Material.lit({ color: "#e5c2ff", emissive: [2.0, 1.2, 2.8] }),
    ]

    let seed = 1337
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }

    const perBatch = 40
    for (let b = 0; b < starMats.length; b++) {
      const inst = new InstancedMesh(starGeo, perBatch, { material: starMats[b] })
      inst.setShadows(false, false)
      for (let i = 0; i < perBatch; i++) {
        const theta = rand() * Math.PI * 2
        const phi = Math.acos(2 * rand() - 1)
        const dist = 36 + rand() * 44
        const sx = dist * Math.sin(phi) * Math.cos(theta)
        const sy = dist * Math.cos(phi) - 6
        const sz = dist * Math.sin(phi) * Math.sin(theta)
        const sc = 0.5 + rand() * 1.45
        inst.setAt(i, { position: [sx, sy, sz], scale: sc })
      }
      inst.commit()
      this.scene.add(inst)
    }
  }

  private themeIndexForLevel(levelNumber: number, secretIdx: number | null): number {
    if (secretIdx !== null) return 4
    if (levelNumber <= 10) return 0
    if (levelNumber <= 20) return 1
    if (levelNumber <= 28) return 2
    if (levelNumber <= 39) return 3
    return 4
  }

  private applyCosmicTheme(themeIdx: number): void {
    const safeIdx = ((themeIdx % COSMIC_THEMES.length) + COSMIC_THEMES.length) % COSMIC_THEMES.length
    if (this.currentThemeIdx === safeIdx) return
    this.currentThemeIdx = safeIdx
    const th = COSMIC_THEMES[safeIdx]
    this.scene.skybox = th.skybox
    if (this.nebulaMats.length >= 3) {
      this.nebulaMats[0].color = th.nebulaA
      this.nebulaMats[1].color = th.nebulaB
      this.nebulaMats[2].color = th.nebulaC
    }
  }

  // Команды из интерфейса

  setLang(lang: Lang): void {
    if (this.lang === lang) return
    this.lang = lang
    saveLang(lang)
    device.vibrate("selection")
    this.emitState()
  }

  setMode(mode: AppMode): void {
    if (this.mode === mode) return
    this.audio.stopSfx(0.1)
    this.mode = mode
    this.tool = "launch"
    this.speedMode = "normal"
    if (mode === "puzzle") {
      if (this.secretIndex !== null) {
        this.loadSecretLevel(this.secretIndex)
      } else if (this.endless) {
        this.startEndless(this.endlessStage)
      } else {
        this.loadLevel(this.levelIndex)
      }
    } else {
      this.loadSandboxPreset(this.presetIndex)
    }
  }

  setTool(tool: ToolMode): void {
    this.tool = tool
    this.cancelAim()
    device.vibrate("selection")
    this.emitState()
  }

  setSpeedMode(mode: SpeedMode): void {
    this.speedMode = mode
    device.vibrate("selection")
    this.emitState()
  }

  cycleQuickPauseOrSpeed(): void {
    if (this.speedMode === "normal") {
      this.speedMode = "fast"
    } else if (this.speedMode === "fast") {
      this.speedMode = "paused"
    } else {
      this.speedMode = "normal"
    }
    device.vibrate("selection")
    this.emitState()
  }

  dismissTip(): void {
    if (!this.activeTipKey) return
    this.seenTips.add(this.activeTipKey)
    this.activeTipKey = null
    this.saveProgress()
    this.emitState()
  }

  /** Strict progression: players cannot skip ahead to locked levels. */
  loadLevel(index: number, withDemoPlanet = false): boolean {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index))
    if (clamped > this.maxUnlockedLevelIndex) {
      device.vibrate("tick")
      return false
    }
    this.audio.stopSfx(0.12)
    this.mode = "puzzle"
    this.endless = false
    this.secretIndex = null
    this.speedMode = "normal"
    this.levelIndex = clamped
    const def = LEVELS[this.levelIndex]
    this.applyCosmicTheme(this.themeIndexForLevel(def.number, null))
    this.applyLevelDef(def, withDemoPlanet)
    if (def.number >= 29) {
      this.grantAchievement("deep_space")
    }
    return true
  }

  loadSecretLevel(secretIdx: number): void {
    if (!this.achievements.isSecretUnlocked(secretIdx)) return
    const def = SECRET_LEVELS[secretIdx]
    if (!def) return
    this.audio.stopSfx(0.12)
    this.mode = "puzzle"
    this.endless = false
    this.secretIndex = secretIdx
    this.speedMode = "normal"
    this.applyCosmicTheme(4)
    this.applyLevelDef(def, false)
  }

  startEndless(stageNumber = 50): boolean {
    if ((this.starsByLevel[LEVELS.length - 1] ?? 0) <= 0) {
      device.vibrate("tick")
      return false
    }
    this.audio.stopSfx(0.12)
    this.mode = "puzzle"
    this.endless = true
    this.secretIndex = null
    this.endlessStage = Math.max(50, stageNumber)
    this.speedMode = "normal"
    this.applyCosmicTheme(this.endlessStage % COSMIC_THEMES.length)
    this.applyLevelDef(generateEndlessLevel(this.endlessStage), false)
    return true
  }

  nextLevel(): void {
    if (this.secretIndex !== null) {
      this.loadLevel(this.levelIndex)
      return
    }
    if (this.endless) {
      this.startEndless(this.endlessStage + 1)
      return
    }
    if (this.levelIndex + 1 < LEVELS.length) {
      this.loadLevel(this.levelIndex + 1)
    } else {
      this.startEndless(50)
    }
  }

  private applyLevelDef(level: LevelDef, withDemoPlanet: boolean): void {
    this.clearReplayTimers()
    this.replayingMelody = false
    this.currentLevel = level
    this.targetArenaScale = level.arenaScale
    this.audio.setScale(level.scaleIdx)
    this.clearDynamicWorld()

    for (const s of level.stars) this.spawnStar(s.x, s.z, s.mass, s.radius, s.color)
    for (const c of level.crystals) {
      this.spawnCrystal(c.x, c.z, c.noteIdx, c.orbitSpeed ?? 0, c.orbitCx ?? 0, c.orbitCz ?? 0)
    }
    for (const [a, b] of level.edges) this.spawnConstellationEdge(a, b)
    if (level.wells) {
      for (const w of level.wells) this.spawnWell(w.x, w.z, w.mass, true)
    }
    if (level.repulsors) {
      for (const r of level.repulsors) this.spawnRepulsor(r.x, r.z, r.radius, true)
    }
    if (level.portals) {
      for (const pt of level.portals)
        this.spawnPortalPair(pt.ax, pt.az, pt.bx, pt.bz, pt.radius ?? 0.9)
    }
    if (level.initialPlanets) {
      for (const p of level.initialPlanets)
        this.spawnPlanet(p.x, p.z, p.vx, p.vz, p.colorIdx, false)
    }
    if (withDemoPlanet) {
      this.spawnPlanet(0, -8.8, 2.02, 0.15, 0, false)
    }

    this.launchesUsed = 0
    this.levelComplete = false
    this.victoryVisible = false
    this.campaignFinale = false
    this.lastEarnedStars = 0
    this.recordedPattern = []
    this.starDivesInLevel = 0
    this.placedWellInLevel = false
    this.placedRepulsorInLevel = false
    this.passedPortalInLevel = false
    this.bouncedShieldInLevel = false

    if (level.tipKey && !this.seenTips.has(level.tipKey)) {
      this.activeTipKey = level.tipKey
    } else {
      this.activeTipKey = null
    }

    this.targetPitch = 0.92
    this.targetDist = this.idealCamDist(21.5)
    this.emitState()
  }

  loadSandboxPreset(index: number): void {
    this.clearReplayTimers()
    this.audio.stopSfx(0.12)
    this.replayingMelody = false
    this.mode = "sandbox"
    this.speedMode = "normal"
    this.presetIndex =
      ((index % SANDBOX_PRESETS.length) + SANDBOX_PRESETS.length) % SANDBOX_PRESETS.length
    const preset: SandboxPreset = SANDBOX_PRESETS[this.presetIndex]
    this.targetArenaScale = preset.arenaScale
    this.applyCosmicTheme(this.presetIndex === 0 ? 0 : this.presetIndex === 1 ? 2 : 1)
    this.audio.setScale(preset.scaleIdx)
    this.clearDynamicWorld()

    for (const s of preset.stars) this.spawnStar(s.x, s.z, s.mass, s.radius, s.color)
    for (const c of preset.crystals) {
      this.spawnCrystal(c.x, c.z, c.noteIdx, c.orbitSpeed ?? 0, c.orbitCx ?? 0, c.orbitCz ?? 0)
    }
    if (preset.edges) {
      for (const [a, b] of preset.edges) this.spawnConstellationEdge(a, b)
    }
    if (preset.wells) {
      for (const w of preset.wells) this.spawnWell(w.x, w.z, w.mass, false)
    }
    if (preset.repulsors) {
      for (const r of preset.repulsors) this.spawnRepulsor(r.x, r.z, r.radius, false)
    }
    if (preset.portals) {
      for (const pt of preset.portals)
        this.spawnPortalPair(pt.ax, pt.az, pt.bx, pt.bz, pt.radius ?? 0.9)
    }
    for (const p of preset.initialPlanets) {
      this.spawnPlanet(p.x, p.z, p.vx, p.vz, p.colorIdx, false)
    }

    this.launchesUsed = 0
    this.levelComplete = false
    this.victoryVisible = false
    this.campaignFinale = false
    this.activeTipKey = null
    this.targetPitch = 0.88
    this.targetDist = this.idealCamDist(22.5)
    this.emitState()
  }

  nextSandboxPreset(): void {
    this.loadSandboxPreset(this.presetIndex + 1)
    device.vibrate("light")
  }

  launchHarmonicChord(): void {
    const s = this.targetArenaScale
    const radii = [4.5 * s, 6.2 * s, 7.8 * s]
    const baseAngle = this.elapsed * 0.7
    for (let i = 0; i < 3; i++) {
      const a = baseAngle + (i * Math.PI * 2) / 3
      const r = radii[i]
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      const v = this.computeCircularVelocity(x, z)
      this.spawnPlanet(x, z, v.vx, v.vz, this.nextColorIdx++, true)
    }
    this.launchesUsed += 3
    const n1 = this.audio.playHarp(2, [radii[0], 0, 0], 0.52)
    this.recordNote(n1)
    setTimeout(() => {
      const n2 = this.audio.playHarp(4, [0, 0, radii[1]], 0.48)
      this.recordNote(n2)
      this.emitState()
    }, 115)
    setTimeout(() => {
      const n3 = this.audio.playBell(6, [-radii[2], 0, 0], 0.5)
      this.recordNote(n3)
      this.emitState()
    }, 230)
    device.vibrate("medium")
    this.emitState()
  }

  nextScale(): void {
    this.audio.nextScale()
    device.vibrate("selection")
    const note = this.audio.playBell(4, [0, 0, 0], 0.46)
    this.recordNote(note)
    this.emitState()
  }

  resetCurrent(): void {
    this.audio.stopSfx(0.1)
    device.vibrate("light")
    if (this.mode === "puzzle") {
      if (this.secretIndex !== null) {
        this.loadSecretLevel(this.secretIndex)
      } else if (this.endless) {
        this.startEndless(this.endlessStage)
      } else {
        this.loadLevel(this.levelIndex)
      }
    } else {
      this.loadSandboxPreset(this.presetIndex)
    }
  }

  toggleMute(): void {
    this.audio.toggleMute()
    device.vibrate("selection")
    this.emitState()
  }

  async toggleGyro(): Promise<void> {
    const str = this.strings
    if (this.gyroEnabled) {
      device.motion.stop()
      this.gyroEnabled = false
      toast(str.gyroOff)
      this.emitState()
      return
    }
    if (!device.motion.available) {
      toast(str.gyroMobileOnly)
      return
    }
    const ok = await device.motion.start({ interval: 1 / 60, frame: "world" })
    this.gyroEnabled = ok
    if (ok) {
      device.vibrate("success")
      toast(str.gyroOn)
    } else {
      toast(str.gyroDenied)
    }
    this.emitState()
  }

  replayRecordedPattern(onFinished?: () => void): void {
    this.clearReplayTimers()
    this.audio.stopSfx(0.1)
    const seq = this.recordedPattern.slice(0, 12)
    if (seq.length === 0) {
      if (onFinished) onFinished()
      return
    }

    this.replayingMelody = true
    this.emitState()

    let accumMs = 190
    for (let i = 0; i < seq.length; i++) {
      const step = seq[i]
      if (i > 0) {
        const rawGap = (step.atTime - seq[i - 1].atTime) * 1000
        const clampedGap = Math.max(210, Math.min(400, rawGap * 0.55))
        accumMs += clampedGap
      }
      const fireAt = Math.round(accumMs)
      const tid = setTimeout(() => {
        const c = this.crystals[step.crystalIdx]
        if (!c) return
        c.pulse = 1.25
        this.triggerBurst(this.burstGold, c.x, 0.25, c.z, 24)
        this.triggerShockwave(c.x, c.z, [4.2, 3.1, 1.2], 3.8)
        const label = this.audio.playCrystal(step.noteIdx, [c.x, 0, c.z], true)
        this.recordNote(label)
        device.vibrate("light")
        this.emitState()
      }, fireAt)
      this.replayTimers.push(tid)
    }

    const endTid = setTimeout(() => {
      this.replayingMelody = false
      if (onFinished) onFinished()
      this.emitState()
    }, Math.round(accumMs + 480))
    this.replayTimers.push(endTid)
  }

  private clearReplayTimers(): void {
    for (const id of this.replayTimers) clearTimeout(id)
    this.replayTimers = []
  }

  private idealCamDist(baseDist: number): number {
    const [w, h] = this.scene.camera.displaySize
    const sw = w || device.width || 390
    const sh = h || device.height || 844
    const aspect = sw / Math.max(1, sh)
    let dist = baseDist * this.targetArenaScale
    if (aspect < 0.72) {
      const factor = Math.min(1.55, 0.72 / Math.max(0.42, aspect))
      dist *= factor
    } else if (aspect > 1.35) {
      dist *= 0.92
    }
    return dist
  }

  // Спавн объектов сцены

  private createBurstEmitter(colorHex: string, emissive: number): Particles {
    return new Particles({
      maxParticles: 360,
      rate: 0,
      space: "world",
      blend: "add",
      emissive,
      soft: true,
      shape: { type: "sphere", radius: 0.22 },
      startVelocity: { speed: { min: 1.8, max: 6.0 } },
      drag: 2.1,
      lifetime: { min: 0.42, max: 1.05 },
      size: curve(0.32).to(0.02),
      opacity: curve(1).to(0),
      color: colorCurve(colorHex).from("#ffffff").to(colorHex),
    })
  }

  private clearDynamicWorld(): void {
    this.cancelAim()
    for (const p of this.planets) p.trail.emitting = false
    this.worldRoot.destroy()
    this.worldRoot = new Node()
    this.scene.add(this.worldRoot)

    this.stars = []
    this.crystals = []
    this.edges = []
    this.wells = []
    this.repulsors = []
    this.portals = []
    this.planets = []
    for (const sw of this.shockwaves) {
      sw.active = false
      sw.mesh.visible = false
    }
  }

  private spawnStar(
    x: number,
    z: number,
    mass: number,
    radius: number,
    color?: [number, number, number],
  ): void {
    const root = new Node()
    root.position = [x, 0, z]
    this.worldRoot.add(root)

    const em = color ?? [4.8, 2.7, 1.05]
    const isBlue = Boolean(color && color[2] > color[0])
    const coreMat = Material.lit({
      color: "#fff4d6",
      roughness: 0.15,
      metallic: 0.1,
      emissive: em,
    })
    const core = Mesh.sphere({ radius, widthSegments: 22, heightSegments: 14, material: coreMat })
    root.add(core)

    const ringMatA = Material.lit({
      color: "#ffdf9e",
      roughness: 0.2,
      metallic: 0.6,
      emissive: [em[0] * 0.55, em[1] * 0.55, em[2] * 0.55],
    })
    const ringA = Mesh.from(this.starRingGeo, { material: ringMatA, scale: radius / 1.15 })
    ringA.eulerAngles = [24, 0, 12]
    root.add(ringA)

    const ringMatB = Material.lit({
      color: "#9fd8ff",
      roughness: 0.2,
      metallic: 0.6,
      emissive: [em[0] * 0.35, em[1] * 0.45, em[2] * 0.7],
    })
    const ringB = Mesh.from(this.starRingGeo, {
      material: ringMatB,
      scale: (radius / 1.15) * 1.24,
    })
    ringB.eulerAngles = [-34, 40, -18]
    root.add(ringB)

    const wind = new Particles({
      maxParticles: 48,
      rate: 8,
      space: "world",
      blend: "add",
      emissive: 2.3,
      soft: true,
      shape: { type: "sphere", radius: radius * 1.12, thickness: 0.25 },
      startVelocity: { speed: { min: 0.22, max: 0.65 } },
      drag: 0.4,
      lifetime: { min: 1.4, max: 2.5 },
      size: curve(0.2).to(0.01),
      opacity: curve(0.65).fade(0.15, 0.55),
      color: colorCurve(isBlue ? "#7fd8ff" : "#ffd685")
        .from("#ffffff")
        .to(isBlue ? "#5895ff" : "#ff8c42"),
    })
    root.add(wind)

    const light = Light.point({
      intensity: 58000,
      range: 42,
      color: isBlue ? "#9ad4ff" : "#ffd8a4",
    })
    light.position = [0, 1.2, 0]
    root.add(light)

    this.stars.push({ x, z, mass, radius, root, ringA, ringB, core, light, flare: 0 })
  }

  private spawnCrystal(
    x: number,
    z: number,
    noteIdx: number,
    orbitSpeed = 0,
    orbitCx = 0,
    orbitCz = 0,
  ): void {
    const root = new Node()
    root.position = [x, 0, z]
    this.worldRoot.add(root)

    const mesh = Mesh.from(this.crystalGeo, { material: this.sharedCrystalDormant })
    const halo = Mesh.from(this.crystalHaloGeo, { material: this.sharedHaloDormant })
    halo.eulerAngles = [18, 0, 0]
    root.add(mesh, halo)

    const dx = x - orbitCx
    const dz = z - orbitCz
    this.crystals.push({
      x,
      z,
      noteIdx,
      orbitSpeed,
      orbitRadius: Math.hypot(dx, dz),
      orbitAngle: Math.atan2(dz, dx),
      orbitCx,
      orbitCz,
      lit: false,
      previewTarget: false,
      cooldown: 0,
      pulse: 0,
      phase: noteIdx * 0.9,
      root,
      mesh,
      halo,
    })
  }

  private spawnConstellationEdge(a: number, b: number): void {
    const ca = this.crystals[a]
    const cb = this.crystals[b]
    if (!ca || !cb) return

    const dx = cb.x - ca.x
    const dz = cb.z - ca.z
    const length = Math.hypot(dx, dz)
    if (length < 0.1) return

    const midX = (ca.x + cb.x) * 0.5
    const midZ = (ca.z + cb.z) * 0.5
    const yawDeg = (Math.atan2(dx, dz) * 180) / Math.PI

    const mesh = Mesh.from(this.beamGeo, {
      material: this.sharedEdgeDormant,
      position: [midX, -0.05, midZ],
      eulerAngles: [0, yawDeg, 0],
      scale: [0.032, 0.02, length],
    })
    this.worldRoot.add(mesh)

    this.edges.push({
      a,
      b,
      lit: false,
      pulse: 0,
      length,
      midX,
      midZ,
      mesh,
    })
  }

  private spawnPortalPair(
    ax: number,
    az: number,
    bx: number,
    bz: number,
    radius: number,
  ): void {
    const buildEnd = (
      x: number,
      z: number,
      primaryEm: [number, number, number],
      secondaryEm: [number, number, number],
      coreHex: string,
    ) => {
      const root = new Node()
      root.position = [x, 0, z]
      this.worldRoot.add(root)

      const mat1 = Material.lit({
        color: coreHex,
        roughness: 0.14,
        metallic: 0.45,
        emissive: primaryEm,
      })
      const mat2 = Material.lit({
        color: "#ffffff",
        roughness: 0.15,
        metallic: 0.35,
        emissive: secondaryEm,
      })
      const coreMat = Material.lit({
        color: "#09081a",
        roughness: 0.08,
        metallic: 0.9,
        emissive: [primaryEm[0] * 0.3, primaryEm[1] * 0.3, primaryEm[2] * 0.3],
      })

      const sc = radius / 0.9
      const ring1 = Mesh.from(this.portalRingGeo, { material: mat1, scale: sc })
      const ring2 = Mesh.from(this.portalRingGeo, { material: mat2, scale: sc * 0.68 })
      ring2.eulerAngles = [38, 0, 22]
      const core = Mesh.sphere({
        radius: radius * 0.34,
        widthSegments: 14,
        heightSegments: 10,
        material: coreMat,
      })
      root.add(ring1, ring2, core)
      return { root, ring1, ring2 }
    }

    const endA = buildEnd(ax, az, [0.4, 3.6, 4.2], [1.2, 4.2, 4.5], "#45f0ff")
    const endB = buildEnd(bx, bz, [3.8, 0.7, 4.2], [4.2, 1.5, 4.5], "#f066ff")

    this.portals.push({
      ax,
      az,
      bx,
      bz,
      radius,
      pulseA: 0,
      pulseB: 0,
      rootA: endA.root,
      rootB: endB.root,
      ringA1: endA.ring1,
      ringA2: endA.ring2,
      ringB1: endB.ring1,
      ringB2: endB.ring2,
    })
  }

  private spawnWell(x: number, z: number, mass: number, fixed: boolean): void {
    const root = new Node()
    root.position = [x, 0, z]
    this.worldRoot.add(root)

    const coreMat = Material.lit({
      color: "#12082b",
      roughness: 0.08,
      metallic: 0.9,
      emissive: [0.75, 0.28, 2.4],
    })
    const core = Mesh.sphere({
      radius: 0.52,
      widthSegments: 16,
      heightSegments: 12,
      material: coreMat,
    })

    const ringMatA = Material.lit({
      color: "#b784ff",
      roughness: 0.18,
      metallic: 0.5,
      emissive: [1.6, 0.72, 3.8],
    })
    const ringA = Mesh.from(this.wellRingGeo, { material: ringMatA })
    ringA.eulerAngles = [28, 0, 0]

    const ringMatB = Material.lit({
      color: "#6ea4ff",
      roughness: 0.18,
      metallic: 0.5,
      emissive: [0.75, 1.15, 3.2],
    })
    const ringB = Mesh.from(this.wellRingGeo, { material: ringMatB, scale: 0.72 })
    ringB.eulerAngles = [-42, 30, 0]

    root.add(core, ringA, ringB)
    this.wells.push({ x, z, mass, fixed, root, ringA, ringB })
  }

  private spawnRepulsor(x: number, z: number, radius: number, fixed: boolean): void {
    const root = new Node()
    root.position = [x, 0, z]
    this.worldRoot.add(root)

    const coreMat = Material.lit({
      color: "#4bf5b8",
      roughness: 0.15,
      metallic: 0.55,
      emissive: [0.45, 2.6, 1.85],
    })
    const core = Mesh.sphere({
      radius: radius * 0.62,
      widthSegments: 16,
      heightSegments: 12,
      material: coreMat,
    })

    const ringMat = Material.lit({
      color: "#b3ffe0",
      roughness: 0.15,
      metallic: 0.4,
      emissive: [0.9, 3.3, 2.3],
    })
    const ring = Mesh.from(this.repulsorRingGeo, { material: ringMat, scale: radius / 0.85 })
    root.add(core, ring)

    this.repulsors.push({ x, z, radius, fixed, pulse: 0, root, core, ring })
  }

  private spawnPlanet(
    x: number,
    z: number,
    vx: number,
    vz: number,
    colorIdx: number,
    notifyBurst: boolean,
  ): void {
    while (this.planets.length >= MAX_PLANETS) {
      const oldest = this.planets.shift()!
      oldest.trail.emitting = false
      oldest.node.destroy()
    }

    const scale = this.audio.scale
    const ci = ((colorIdx % scale.palette.length) + scale.palette.length) % scale.palette.length
    const rgb = scale.palette[ci]
    const hex = scale.hexColors[ci]

    const node = new Node()
    node.position = [x, 0, z]
    this.worldRoot.add(node)

    const mat = Material.lit({
      color: hex,
      roughness: 0.16,
      metallic: 0.62,
      emissive: [rgb[0] * 2.4, rgb[1] * 2.4, rgb[2] * 2.4],
    })
    const radius = 0.31 + (ci % 3) * 0.035
    const mesh = Mesh.sphere({ radius, widthSegments: 16, heightSegments: 12, material: mat })
    node.add(mesh)

    let ring: Mesh | undefined
    if (ci % 2 === 1) {
      const rMat = Material.lit({
        color: "#ffffff",
        roughness: 0.2,
        metallic: 0.4,
        emissive: [rgb[0] * 2.0, rgb[1] * 2.0, rgb[2] * 2.0],
      })
      ring = Mesh.from(this.planetRingGeo, { material: rMat, scale: radius / 0.33 })
      ring.eulerAngles = [26, 0, -18]
      node.add(ring)
    }

    const trail = new Trail({
      time: 2.4,
      width: curve(0.24).to(0.01),
      minDistance: 0.09,
      maxPoints: 148,
      smooth: true,
      blend: "add",
      emissive: 2.35,
      color: colorCurve(hex).from("#ffffff").to(hex),
      opacity: curve(0.92).to(0),
    })
    node.add(trail)

    this.planets.push({
      x,
      z,
      vx,
      vz,
      radius,
      age: 0,
      phase: ci * 1.3 + x * 0.25,
      colorIdx: ci,
      starCooldown: 0.6,
      conjunctionCooldown: 0.5,
      portalCooldown: 0.25,
      resumeTrailFrames: 0,
      node,
      mesh,
      ring,
      trail,
    })

    if (notifyBurst) {
      this.triggerBurst(this.burstCyan, x, 0, z, 16)
      this.triggerShockwave(x, z, [rgb[0] * 2.8, rgb[1] * 2.8, rgb[2] * 2.8], 2.2)
    }
  }

  private triggerBurst(emitter: Particles, x: number, y: number, z: number, count: number): void {
    emitter.position = [x, y, z]
    emitter.spawn(count)
  }

  private triggerShockwave(
    x: number,
    z: number,
    emissive: [number, number, number],
    maxScale = 3.2,
  ): void {
    const sw = this.shockwaves.find((s) => !s.active) ?? this.shockwaves[0]
    const peak = Math.max(1, emissive[0], emissive[1], emissive[2])
    sw.rgb = [
      Math.min(1, emissive[0] / peak + 0.12),
      Math.min(1, emissive[1] / peak + 0.12),
      Math.min(1, emissive[2] / peak + 0.12),
    ]
    sw.active = true
    sw.age = 0
    sw.duration = 0.58
    sw.maxScale = maxScale
    sw.mesh.position = [x, 0.02, z]
    sw.mesh.scale = 0.35
    sw.mesh.visible = true
    sw.mat.color = [sw.rgb[0], sw.rgb[1], sw.rgb[2], 0.9]
  }

  // Физика орбит и расчёт предпросмотра траектории

  private computeAcceleration(x: number, z: number): { ax: number; az: number } {
    let ax = 0
    let az = 0

    for (const s of this.stars) {
      const dx = s.x - x
      const dz = s.z - z
      const d2 = dx * dx + dz * dz + SOFTENING_SQ
      const invD = 1 / Math.sqrt(d2)
      const f = (G * s.mass * invD) / d2
      ax += dx * f
      az += dz * f
    }

    for (const w of this.wells) {
      const dx = w.x - x
      const dz = w.z - z
      const d2 = dx * dx + dz * dz + SOFTENING_SQ * 1.25
      const invD = 1 / Math.sqrt(d2)
      const f = (G * w.mass * invD) / d2
      ax += dx * f
      az += dz * f
    }

    if (this.gyroEnabled && device.motion.enabled) {
      const g = device.motion.gravity
      ax += g.x * 1.6
      az += g.y * 1.6
    }

    return { ax, az }
  }

  private computeCircularVelocity(x: number, z: number): { vx: number; vz: number } {
    let bestStar = this.stars[0]
    let bestPull = -1
    for (const s of this.stars) {
      const d2 = (x - s.x) * (x - s.x) + (z - s.z) * (z - s.z) + 0.5
      const pull = s.mass / d2
      if (pull > bestPull) {
        bestPull = pull
        bestStar = s
      }
    }
    if (!bestStar) return { vx: 2.4, vz: 0 }
    const rx = x - bestStar.x
    const rz = z - bestStar.z
    const r = Math.max(1.5, Math.hypot(rx, rz))
    const speed = Math.min(MAX_LAUNCH_SPEED * 0.85, Math.sqrt((G * bestStar.mass) / r))
    return {
      vx: (-rz / r) * speed,
      vz: (rx / r) * speed,
    }
  }

  private computeSlingshotVelocity(): { vx: number; vz: number; powerNorm: number } {
    const dx = this.aimStart.x - this.aimCurrent.x
    const dz = this.aimStart.z - this.aimCurrent.z
    const dragDist = Math.hypot(dx, dz)
    if (dragDist < 0.45) {
      const circ = this.computeCircularVelocity(this.aimStart.x, this.aimStart.z)
      return { vx: circ.vx, vz: circ.vz, powerNorm: 0.45 }
    }
    let vx = dx * SLING_GAIN
    let vz = dz * SLING_GAIN
    const spd = Math.hypot(vx, vz)
    if (spd > MAX_LAUNCH_SPEED) {
      const k = MAX_LAUNCH_SPEED / spd
      vx *= k
      vz *= k
    }
    return { vx, vz, powerNorm: Math.min(1, spd / MAX_LAUNCH_SPEED) }
  }

  private updateTrajectoryPreview(): void {
    if (!this.aiming) return
    this.aimAnchor.position = [this.aimStart.x, 0, this.aimStart.z]
    this.aimAnchor.visible = true

    const dxPull = this.aimCurrent.x - this.aimStart.x
    const dzPull = this.aimCurrent.z - this.aimStart.z
    const pullLen = Math.hypot(dxPull, dzPull)
    if (pullLen > 0.35) {
      this.aimLine.position = [
        (this.aimStart.x + this.aimCurrent.x) * 0.5,
        0.04,
        (this.aimStart.z + this.aimCurrent.z) * 0.5,
      ]
      this.aimLine.scale = [1, 1, Math.min(9.0, pullLen)]
      this.aimLine.eulerAngles = [0, (Math.atan2(dxPull, dzPull) * 180) / Math.PI, 0]
      this.aimLine.visible = true
    } else {
      this.aimLine.visible = false
    }

    for (const c of this.crystals) c.previewTarget = false
    let willHitCrystal = false

    const { vx: initVx, vz: initVz } = this.computeSlingshotVelocity()
    let px = this.aimStart.x
    let pz = this.aimStart.z
    let vx = initVx
    let vz = initVz
    let portalCd = 0
    const subDt = 0.062

    for (let i = 0; i < PREVIEW_STEPS; i++) {
      for (let sub = 0; sub < 2; sub++) {
        if (portalCd > 0) portalCd -= subDt
        const a1 = this.computeAcceleration(px, pz)
        const mx = px + vx * subDt * 0.5
        const mz = pz + vz * subDt * 0.5
        const a2 = this.computeAcceleration(mx, mz)
        vx += a2.ax * subDt
        vz += a2.az * subDt
        px += vx * subDt + 0.5 * a1.ax * subDt * subDt * 0.25
        pz += vz * subDt + 0.5 * a1.az * subDt * subDt * 0.25

        if (portalCd <= 0) {
          for (const pt of this.portals) {
            const dA = Math.hypot(px - pt.ax, pz - pt.az)
            const dB = Math.hypot(px - pt.bx, pz - pt.bz)
            if (dA < pt.radius) {
              const spd = Math.hypot(vx, vz) || 1
              px = pt.bx + (vx / spd) * (pt.radius + 0.35)
              pz = pt.bz + (vz / spd) * (pt.radius + 0.35)
              portalCd = 0.55
              break
            } else if (dB < pt.radius) {
              const spd = Math.hypot(vx, vz) || 1
              px = pt.ax + (vx / spd) * (pt.radius + 0.35)
              pz = pt.az + (vz / spd) * (pt.radius + 0.35)
              portalCd = 0.55
              break
            }
          }
        }

        for (const r of this.repulsors) {
          const rx = px - r.x
          const rz = pz - r.z
          const dist = Math.hypot(rx, rz)
          if (dist < r.radius + 0.32 && dist > 1e-4) {
            const nx = rx / dist
            const nz = rz / dist
            const vn = vx * nx + vz * nz
            if (vn < 0) {
              vx -= 2.06 * vn * nx
              vz -= 2.06 * vn * nz
            }
            px = r.x + nx * (r.radius + 0.34)
            pz = r.z + nz * (r.radius + 0.34)
          }
        }

        for (const c of this.crystals) {
          if (Math.hypot(px - c.x, pz - c.z) < 1.12) {
            willHitCrystal = true
            c.previewTarget = true
          }
        }
      }

      const dot = this.previewDots[i]
      dot.position = [px, 0.05, pz]
      dot.visible = true
    }

    if (willHitCrystal !== this.aimHitsCrystal) {
      this.aimHitsCrystal = willHitCrystal
      const anchorMat = willHitCrystal ? this.aimAnchorMatGold : this.aimAnchorMatCyan
      this.aimAnchor.material = anchorMat
      this.aimLine.material = anchorMat
      for (let i = 0; i < PREVIEW_STEPS; i++) {
        this.previewDots[i].material = willHitCrystal
          ? this.previewMatsGold[i]
          : this.previewMatsCyan[i]
      }
      if (willHitCrystal) device.vibrate("tick")
    }
  }

  private cancelAim(): void {
    this.aiming = false
    this.aimHitsCrystal = false
    this.aimAnchor.visible = false
    this.aimAnchor.material = this.aimAnchorMatCyan
    this.aimLine.visible = false
    this.aimLine.material = this.aimAnchorMatCyan
    for (let i = 0; i < PREVIEW_STEPS; i++) {
      this.previewDots[i].visible = false
      this.previewDots[i].material = this.previewMatsCyan[i]
    }
    for (const c of this.crystals) c.previewTarget = false
  }

  // Основной цикл кадра

  private step(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0.001), 0.045)
    this.elapsed += dt

    // Smoothly drift cosmic nebula layers & scale astrolabe rings
    this.currentArenaScale += (this.targetArenaScale - this.currentArenaScale) * Math.min(1, dt * 5)
    this.backdropRingRoot.scale = [this.currentArenaScale, 1, this.currentArenaScale]
    this.nebulaRoot.scale = [this.currentArenaScale, 1, this.currentArenaScale]
    if (this.nebulaPlanes.length >= 3) {
      this.nebulaPlanes[0].eulerAngles = [0, this.elapsed * 1.4, 0]
      this.nebulaPlanes[1].eulerAngles = [0, -this.elapsed * 1.1, 0]
      this.nebulaPlanes[2].eulerAngles = [0, this.elapsed * 0.6, 0]
    }

    const targetAimScale = this.replayingMelody ? 0.16 : this.aiming ? 0.28 : 1.0
    this.aimTimeScale += (targetAimScale - this.aimTimeScale) * Math.min(1, dt * 10)
    const userSpeed =
      this.speedMode === "paused"
        ? 0
        : this.speedMode === "slow"
          ? 0.7
          : this.speedMode === "fast"
            ? 1.5
            : 1.0
    const simDt = dt * userSpeed * this.aimTimeScale

    if (!this.userInteracted) {
      this.targetYaw += dt * 0.042
    }
    this.updateCameraTransform(Math.min(1, dt * 8))

    for (const s of this.stars) {
      s.ringA.eulerAngles = [24 + Math.sin(this.elapsed * 0.7) * 6, this.elapsed * 22, 12]
      s.ringB.eulerAngles = [-34, -this.elapsed * 16 + 40, -18 + Math.cos(this.elapsed * 0.6) * 5]
      if (s.flare > 0) s.flare = Math.max(0, s.flare - dt * 2.4)
      s.core.scale = 1 + Math.sin(this.elapsed * 2.6) * 0.03 + s.flare * 0.16
      s.light.intensity = 58000 + s.flare * 45000
    }

    let anyCrystalMoved = false
    for (const c of this.crystals) {
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - simDt)
      if (c.pulse > 0) c.pulse = Math.max(0, c.pulse - dt * 2.2)
      if (c.orbitSpeed !== 0 && simDt > 0) {
        c.orbitAngle += c.orbitSpeed * simDt
        c.x = c.orbitCx + Math.cos(c.orbitAngle) * c.orbitRadius
        c.z = c.orbitCz + Math.sin(c.orbitAngle) * c.orbitRadius
        c.root.x = c.x
        c.root.z = c.z
        anyCrystalMoved = true
      }
      const spinSpeed = c.lit ? 68 : c.previewTarget ? 95 : 28
      c.mesh.eulerAngles = [0, this.elapsed * spinSpeed + c.phase * 40, 0]
      c.root.y = Math.sin(this.elapsed * 2.0 + c.phase) * 0.16
      const targetBoost = c.previewTarget ? 0.22 + Math.sin(this.elapsed * 12) * 0.08 : 0
      c.mesh.scale = (c.lit ? 1.08 : 0.94) + c.pulse * 0.44 + targetBoost
      c.halo.eulerAngles = [18 + Math.sin(this.elapsed * 1.4 + c.phase) * 14, -this.elapsed * 45, 0]
      c.halo.scale = (c.lit ? 1.15 : 0.95) + c.pulse * 0.58 + targetBoost * 1.3
    }

    for (const e of this.edges) {
      if (e.pulse > 0) e.pulse = Math.max(0, e.pulse - dt * 1.8)
      if (anyCrystalMoved) {
        const ca = this.crystals[e.a]
        const cb = this.crystals[e.b]
        if (ca && cb) {
          const dx = cb.x - ca.x
          const dz = cb.z - ca.z
          e.length = Math.hypot(dx, dz)
          e.midX = (ca.x + cb.x) * 0.5
          e.midZ = (ca.z + cb.z) * 0.5
          e.mesh.position = [e.midX, -0.05, e.midZ]
          e.mesh.eulerAngles = [0, (Math.atan2(dx, dz) * 180) / Math.PI, 0]
        }
      }
      const thick = e.lit ? 0.068 + e.pulse * 0.095 : 0.028
      e.mesh.scale = [thick, thick * 0.72, e.length]
    }

    for (const pt of this.portals) {
      if (pt.pulseA > 0) pt.pulseA = Math.max(0, pt.pulseA - dt * 2.5)
      if (pt.pulseB > 0) pt.pulseB = Math.max(0, pt.pulseB - dt * 2.5)
      pt.ringA1.eulerAngles = [14, this.elapsed * 78, 0]
      pt.ringA2.eulerAngles = [38, -this.elapsed * 115, 22]
      pt.ringB1.eulerAngles = [-14, -this.elapsed * 78, 0]
      pt.ringB2.eulerAngles = [-38, this.elapsed * 115, -22]
      pt.rootA.scale = 1 + pt.pulseA * 0.35
      pt.rootB.scale = 1 + pt.pulseB * 0.35
    }

    for (const w of this.wells) {
      w.ringA.eulerAngles = [28, this.elapsed * 55, 0]
      w.ringB.eulerAngles = [-42, -this.elapsed * 72 + 30, 0]
    }

    for (const r of this.repulsors) {
      if (r.pulse > 0) r.pulse = Math.max(0, r.pulse - dt * 2.8)
      r.ring.eulerAngles = [0, this.elapsed * 40, 0]
      r.core.scale = 1 + r.pulse * 0.36
      r.ring.scale = (r.radius / 0.85) * (1 + r.pulse * 0.45)
    }

    let stateChanged = false
    const escapeDist = 25 * this.targetArenaScale

    if (simDt > 0) {
      const subSteps = 4
      const subDt = simDt / subSteps
      const toRemove: PlanetBody[] = []

      for (const p of this.planets) {
        p.age += simDt
        if (p.starCooldown > 0) p.starCooldown = Math.max(0, p.starCooldown - simDt)
        if (p.conjunctionCooldown > 0)
          p.conjunctionCooldown = Math.max(0, p.conjunctionCooldown - simDt)
        if (p.portalCooldown > 0) p.portalCooldown = Math.max(0, p.portalCooldown - simDt)
        if (p.resumeTrailFrames > 0) {
          p.resumeTrailFrames--
          if (p.resumeTrailFrames === 0) p.trail.emitting = true
        }
        if (p.ring) {
          p.ring.eulerAngles = [26, this.elapsed * 75 + p.phase * 30, -18]
        }

        let absorbed = false
        for (let stepIdx = 0; stepIdx < subSteps; stepIdx++) {
          const a1 = this.computeAcceleration(p.x, p.z)
          const hx = p.x + p.vx * subDt * 0.5
          const hz = p.z + p.vz * subDt * 0.5
          const a2 = this.computeAcceleration(hx, hz)

          p.vx += a2.ax * subDt
          p.vz += a2.az * subDt
          p.x += p.vx * subDt + 0.5 * a1.ax * subDt * subDt * 0.25
          p.z += p.vz * subDt + 0.5 * a1.az * subDt * subDt * 0.25

          if (p.portalCooldown <= 0) {
            for (const pt of this.portals) {
              const dA = Math.hypot(p.x - pt.ax, p.z - pt.az)
              const dB = Math.hypot(p.x - pt.bx, p.z - pt.bz)
              if (dA < pt.radius || dB < pt.radius) {
                const toB = dA < pt.radius
                const destX = toB ? pt.bx : pt.ax
                const destZ = toB ? pt.bz : pt.az
                const spd = Math.hypot(p.vx, p.vz) || 1
                p.trail.emitting = false
                p.resumeTrailFrames = 2
                p.x = destX + (p.vx / spd) * (pt.radius + 0.36)
                p.z = destZ + (p.vz / spd) * (pt.radius + 0.36)
                p.portalCooldown = 0.55
                pt.pulseA = 1
                pt.pulseB = 1
                this.triggerBurst(this.burstCyan, pt.ax, 0.1, pt.az, 18)
                this.triggerBurst(this.burstViolet, pt.bx, 0.1, pt.bz, 18)
                this.triggerShockwave(pt.ax, pt.az, [0.5, 3.6, 4.2], 2.5)
                this.triggerShockwave(pt.bx, pt.bz, [3.8, 0.8, 4.2], 2.5)
                const label = this.audio.playHarp(7 + (p.colorIdx % 4), [destX, 0, destZ], 0.58)
                this.recordNote(label)
                stateChanged = true
                device.vibrate("medium")

                this.passedPortalInLevel = true
                this.checkLevel45Secret()
                break
              }
            }
          }

          for (const r of this.repulsors) {
            const rx = p.x - r.x
            const rz = p.z - r.z
            const dist = Math.hypot(rx, rz)
            if (dist < r.radius + p.radius && dist > 1e-4) {
              const nx = rx / dist
              const nz = rz / dist
              const vn = p.vx * nx + p.vz * nz
              if (vn < 0) {
                p.vx -= 2.06 * vn * nx
                p.vz -= 2.06 * vn * nz
                const spd = Math.hypot(p.vx, p.vz)
                if (spd > MAX_LAUNCH_SPEED * 1.18) {
                  const k = (MAX_LAUNCH_SPEED * 1.18) / spd
                  p.vx *= k
                  p.vz *= k
                }
                r.pulse = 1
                const noteIdx = 3 + Math.floor(Math.min(6, spd))
                const label = this.audio.playHarp(noteIdx, [r.x, 0, r.z], 0.56)
                this.recordNote(label)
                stateChanged = true
                this.triggerBurst(this.burstCyan, r.x + nx * r.radius, 0.1, r.z + nz * r.radius, 16)
                this.triggerShockwave(r.x, r.z, [0.8, 3.4, 2.2], 2.5)
                device.vibrate("light")

                this.bouncedShieldInLevel = true
                this.checkLevel45Secret()
              }
              p.x = r.x + nx * (r.radius + p.radius + 0.03)
              p.z = r.z + nz * (r.radius + p.radius + 0.03)
            }
          }

          for (const s of this.stars) {
            const dx = p.x - s.x
            const dz = p.z - s.z
            const dist = Math.hypot(dx, dz)
            if (dist < s.radius * 0.88) {
              absorbed = true
              s.flare = 1
              const label = this.audio.playBell(0 + (p.colorIdx % 3), [s.x, 0, s.z], 0.46)
              this.recordNote(label)
              stateChanged = true
              this.triggerBurst(this.burstGold, p.x, 0, p.z, 22)
              this.triggerShockwave(s.x, s.z, [4.2, 2.5, 0.9], 2.8)
              device.vibrate("soft")

              if (
                this.mode === "puzzle" &&
                !this.endless &&
                this.secretIndex === null &&
                this.currentLevel.number === 4
              ) {
                this.starDivesInLevel++
                if (this.starDivesInLevel >= 2) {
                  this.grantAchievement("secret_4")
                }
              }
              break
            } else if (dist < s.radius + 1.05 && p.starCooldown <= 0) {
              p.starCooldown = 1.25
              s.flare = Math.max(s.flare, 0.65)
              const label = this.audio.playBell(1 + (p.colorIdx % 4), [p.x, 0, p.z], 0.38)
              this.recordNote(label)
              stateChanged = true
            }
          }
          if (absorbed) break
        }

        if (absorbed || Math.hypot(p.x, p.z) > escapeDist) {
          toRemove.push(p)
          continue
        }

        const py = Math.sin(p.age * 2.1 + p.phase) * 0.28
        p.node.position = [p.x, py, p.z]

        for (let ci = 0; ci < this.crystals.length; ci++) {
          const c = this.crystals[ci]
          if (c.cooldown > 0) continue
          const dist = Math.hypot(p.x - c.x, p.z - c.z)
          if (dist < 1.04) {
            const wasLit = c.lit
            c.cooldown = 0.55
            c.pulse = 1

            if (!wasLit) {
              c.lit = true
              c.mesh.material = this.sharedCrystalLit
              c.halo.material = this.sharedHaloLit
              this.igniteConnectedEdges()
              this.grantAchievement("first_note")
            }

            if (!this.levelComplete) {
              this.recordedPattern.push({
                crystalIdx: ci,
                noteIdx: c.noteIdx,
                atTime: this.elapsed,
              })
              if (this.recordedPattern.length > 16) this.recordedPattern.shift()
            }

            const label = this.audio.playCrystal(c.noteIdx, [c.x, 0, c.z], !wasLit)
            this.recordNote(label)
            stateChanged = true

            this.triggerBurst(this.burstGold, c.x, 0.15, c.z, wasLit ? 14 : 30)
            this.triggerShockwave(c.x, c.z, [3.8, 2.8, 1.1], wasLit ? 2.4 : 3.8)
            device.vibrate(wasLit ? "light" : "medium")

            if (this.mode === "puzzle" && !this.levelComplete) {
              if (this.crystals.every((cr) => cr.lit)) {
                this.onConstellationComplete()
              }
            }
          }
        }
      }

      for (let i = 0; i < this.planets.length; i++) {
        const a = this.planets[i]
        if (a.conjunctionCooldown > 0) continue
        for (let j = i + 1; j < this.planets.length; j++) {
          const b = this.planets[j]
          if (b.conjunctionCooldown > 0) continue
          const dist = Math.hypot(a.x - b.x, a.z - b.z)
          if (dist < 1.18) {
            a.conjunctionCooldown = 0.85
            b.conjunctionCooldown = 0.85
            const mx = (a.x + b.x) * 0.5
            const mz = (a.z + b.z) * 0.5
            const label = this.audio.playBell(5 + ((a.colorIdx + b.colorIdx) % 5), [mx, 0, mz], 0.4)
            this.recordNote(label)
            stateChanged = true
            this.triggerBurst(this.burstViolet, mx, 0.1, mz, 14)

            if (
              this.mode === "puzzle" &&
              !this.endless &&
              this.secretIndex === null &&
              this.currentLevel.number === 11
            ) {
              this.grantAchievement("secret_11")
            }
          }
        }
      }

      if (toRemove.length > 0) {
        for (const p of toRemove) {
          const idx = this.planets.indexOf(p)
          if (idx >= 0) this.planets.splice(idx, 1)
          p.trail.emitting = false
          p.node.destroy()
        }
        stateChanged = true
      }
    }

    for (const sw of this.shockwaves) {
      if (!sw.active) continue
      sw.age += dt
      const t = sw.age / sw.duration
      if (t >= 1) {
        sw.active = false
        sw.mesh.visible = false
      } else {
        const ease = 1 - Math.pow(1 - t, 3)
        const s = 0.35 + ease * sw.maxScale
        const thinY = Math.max(0.06, 1 - t * 0.85)
        sw.mesh.scale = [s, thinY, s]
        const alpha = Math.pow(Math.max(0, 1 - t), 1.8) * 0.88
        sw.mesh.y = 0.02 + ease * 0.12
        sw.mat.color = [sw.rgb[0], sw.rgb[1], sw.rgb[2], alpha]
      }
    }

    if (this.aiming) {
      this.aimAnchor.scale = 1 + Math.sin(this.elapsed * 9) * 0.16
    }

    if (stateChanged) {
      this.emitState()
    }
  }

  private checkLevel45Secret(): void {
    if (
      this.mode === "puzzle" &&
      !this.endless &&
      this.secretIndex === null &&
      this.currentLevel.number === 45 &&
      this.passedPortalInLevel &&
      this.bouncedShieldInLevel
    ) {
      this.grantAchievement("secret_45")
    }
  }

  private igniteConnectedEdges(): void {
    for (const e of this.edges) {
      if (e.lit) continue
      if (this.crystals[e.a]?.lit && this.crystals[e.b]?.lit) {
        e.lit = true
        e.pulse = 1
        e.mesh.material = this.sharedEdgeLit
        this.triggerBurst(this.burstGold, e.midX, 0.05, e.midZ, 16)
      }
    }
  }

  private onConstellationComplete(): void {
    this.levelComplete = true
    const launches = Math.max(1, this.launchesUsed)
    const par = this.currentLevel.par
    const earned = launches <= par ? 3 : launches <= par + 2 ? 2 : 1
    this.lastEarnedStars = earned

    if (this.secretIndex !== null) {
      const prev = this.secretStars[this.secretIndex] ?? 0
      if (earned > prev) {
        this.secretStars[this.secretIndex] = earned
        this.saveProgress()
      }
      if ([0, 1, 2, 3, 4].every((i) => (this.secretStars[i] ?? 0) > 0)) {
        this.grantAchievement("star_complete")
      }
      this.campaignFinale = false
    } else if (!this.endless) {
      const prev = this.starsByLevel[this.levelIndex] ?? 0
      if (earned > prev) {
        this.starsByLevel[this.levelIndex] = earned
        this.saveProgress()
      }
      const threeStarCount = Object.values(this.starsByLevel).filter((v) => v >= 3).length
      if (threeStarCount >= 10) {
        this.grantAchievement("perfect_ear")
      }
      const completedCount = Object.keys(this.starsByLevel).length
      if (completedCount >= LEVELS.length) {
        this.grantAchievement("endless_flow")
      }
      this.campaignFinale = this.levelIndex === LEVELS.length - 1
    } else {
      this.campaignFinale = false
    }

    for (const e of this.edges) {
      e.lit = true
      e.pulse = 1
      e.mesh.material = this.sharedEdgeLit
    }
    device.vibrate("success")

    this.replayRecordedPattern(() => {
      this.audio.playVictory()
      this.victoryVisible = true
      this.emitState()
    })
  }

  // Камера и ввод (тач/мышь)

  private updateCameraTransform(lerpAlpha: number): void {
    this.camYaw += (this.targetYaw - this.camYaw) * lerpAlpha
    this.camPitch += (this.targetPitch - this.camPitch) * lerpAlpha
    this.camDist += (this.targetDist - this.camDist) * lerpAlpha

    let gyroYawOffset = 0
    let gyroPitchOffset = 0
    if (this.gyroEnabled && device.motion.enabled) {
      const g = device.motion.gravity
      gyroYawOffset = Math.max(-0.22, Math.min(0.22, g.x * 0.25))
      gyroPitchOffset = Math.max(-0.18, Math.min(0.18, g.y * 0.2))
    }

    const pitch = Math.max(0.38, Math.min(1.42, this.camPitch + gyroPitchOffset))
    const yaw = this.camYaw + gyroYawOffset

    const horiz = Math.cos(pitch) * this.camDist
    const cx = Math.sin(yaw) * horiz
    const cy = Math.sin(pitch) * this.camDist
    const cz = Math.cos(yaw) * horiz

    this.scene.camera.position = [cx, cy, cz]
    this.scene.camera.lookAt([0, 0, 0])
  }

  private screenToOrbitalPlane(clientX: number, clientY: number): { x: number; z: number } | null {
    const ray = this.scene.camera.getRay(clientX, clientY)
    const maxR = 13.5 * this.targetArenaScale
    if (!ray || Math.abs(ray.dir.y) < 1e-4) {
      const [w, h] = this.scene.camera.displaySize
      const sw = w || device.width || 390
      const sh = h || device.height || 844
      return {
        x: (clientX / sw - 0.5) * 16 * this.targetArenaScale,
        z: (clientY / sh - 0.5) * 16 * this.targetArenaScale,
      }
    }
    const t = -ray.origin.y / ray.dir.y
    if (!Number.isFinite(t) || t <= 0) return null
    const p = ray.getPoint(t)
    let x = p.x
    let z = p.z
    const r = Math.hypot(x, z)
    if (r > maxR) {
      x = (x / r) * maxR
      z = (z / r) * maxR
    }
    return { x, z }
  }

  private bindTouchControls(): void {
    this.scene.addEventListener("touchstart", (ev) => {
      const pid = ev.pointerId
      this.activePointers.set(pid, { x: ev.clientX, y: ev.clientY })

      if (this.activePointers.size >= 2) {
        this.cancelAim()
        this.userInteracted = true
        const pts = Array.from(this.activePointers.values())
        this.pinchPrevDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1
        this.pinchPrevCenter = {
          x: (pts[0].x + pts[1].x) * 0.5,
          y: (pts[0].y + pts[1].y) * 0.5,
        }
      } else {
        if (this.tool === "launch") {
          const hit = this.screenToOrbitalPlane(ev.clientX, ev.clientY)
          if (hit) {
            this.aiming = true
            this.aimStart = hit
            this.aimCurrent = { x: hit.x, z: hit.z }
            this.updateTrajectoryPreview()
          }
        } else if (this.tool === "well") {
          const hit = this.screenToOrbitalPlane(ev.clientX, ev.clientY)
          if (hit) this.toggleWellAt(hit.x, hit.z)
        } else if (this.tool === "repulsor") {
          const hit = this.screenToOrbitalPlane(ev.clientX, ev.clientY)
          if (hit) this.toggleRepulsorAt(hit.x, hit.z)
        } else if (this.tool === "camera") {
          this.userInteracted = true
        }
      }

      ev.track({
        onMove: (pos) => {
          this.activePointers.set(pid, { x: pos.clientX, y: pos.clientY })

          if (this.activePointers.size >= 2) {
            const pts = Array.from(this.activePointers.values())
            const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1
            const center = {
              x: (pts[0].x + pts[1].x) * 0.5,
              y: (pts[0].y + pts[1].y) * 0.5,
            }
            const zoomFactor = this.pinchPrevDist / dist
            const maxZoom = 46 * this.targetArenaScale
            this.targetDist = Math.max(12, Math.min(maxZoom, this.targetDist * zoomFactor))
            this.targetYaw -= (center.x - this.pinchPrevCenter.x) * 0.0075
            this.targetPitch = Math.max(
              0.38,
              Math.min(1.42, this.targetPitch + (center.y - this.pinchPrevCenter.y) * 0.0065),
            )
            this.pinchPrevDist = dist
            this.pinchPrevCenter = center
            return
          }

          if (this.tool === "camera") {
            this.targetYaw -= pos.deltaX * 0.008
            this.targetPitch = Math.max(
              0.38,
              Math.min(1.42, this.targetPitch + pos.deltaY * 0.0065),
            )
          } else if (this.tool === "launch" && this.aiming) {
            const hit = this.screenToOrbitalPlane(pos.clientX, pos.clientY)
            if (hit) {
              this.aimCurrent = hit
              this.updateTrajectoryPreview()
            }
          }
        },
        onEnd: () => {
          const wasSingle = this.activePointers.size === 1
          this.activePointers.delete(pid)

          if (wasSingle && this.tool === "launch" && this.aiming) {
            const { vx, vz, powerNorm } = this.computeSlingshotVelocity()
            const sx = this.aimStart.x
            const sz = this.aimStart.z
            this.cancelAim()

            const insideStar = this.stars.some(
              (s) => Math.hypot(sx - s.x, sz - s.z) < s.radius + 0.45,
            )
            if (!insideStar) {
              this.spawnPlanet(sx, sz, vx, vz, this.nextColorIdx++, true)
              this.launchesUsed++
              if (this.activeTipKey) {
                this.seenTips.add(this.activeTipKey)
                this.activeTipKey = null
                this.saveProgress()
              }
              const label = this.audio.playLaunch(powerNorm, [sx, 0, sz])
              this.recordNote(label)
              device.vibrate(powerNorm > 0.65 ? "medium" : "light")
              this.emitState()
            }
          }
        },
        onCancel: () => {
          this.activePointers.delete(pid)
          this.cancelAim()
        },
      })
    })
  }

  private toggleWellAt(x: number, z: number): void {
    const existingIdx = this.wells.findIndex((w) => !w.fixed && Math.hypot(w.x - x, w.z - z) < 1.35)
    if (existingIdx >= 0) {
      const removed = this.wells.splice(existingIdx, 1)[0]
      removed.root.destroy()
      device.vibrate("tick")
      this.emitState()
      return
    }
    if (this.stars.some((s) => Math.hypot(s.x - x, s.z - z) < s.radius + 1.0)) return

    const customWells = this.wells.filter((w) => !w.fixed)
    if (customWells.length >= MAX_CUSTOM_WELLS) {
      const oldest = customWells[0]
      const idx = this.wells.indexOf(oldest)
      if (idx >= 0) this.wells.splice(idx, 1)
      oldest.root.destroy()
    }
    this.spawnWell(x, z, 0.58 * this.targetArenaScale, false)
    this.triggerBurst(this.burstViolet, x, 0.1, z, 18)
    this.triggerShockwave(x, z, [1.6, 0.8, 3.8], 2.5)
    const label = this.audio.playBell(2, [x, 0, z], 0.46)
    this.recordNote(label)
    device.vibrate("medium")

    this.placedWellInLevel = true
    this.checkLevel27Secret()
    this.emitState()
  }

  private toggleRepulsorAt(x: number, z: number): void {
    const existingIdx = this.repulsors.findIndex(
      (r) => !r.fixed && Math.hypot(r.x - x, r.z - z) < 1.35,
    )
    if (existingIdx >= 0) {
      const removed = this.repulsors.splice(existingIdx, 1)[0]
      removed.root.destroy()
      device.vibrate("tick")
      this.emitState()
      return
    }
    if (this.stars.some((s) => Math.hypot(s.x - x, s.z - z) < s.radius + 1.0)) return

    const customReps = this.repulsors.filter((r) => !r.fixed)
    if (customReps.length >= MAX_CUSTOM_REPULSORS) {
      const oldest = customReps[0]
      const idx = this.repulsors.indexOf(oldest)
      if (idx >= 0) this.repulsors.splice(idx, 1)
      oldest.root.destroy()
    }
    this.spawnRepulsor(x, z, 0.78, false)
    this.triggerBurst(this.burstCyan, x, 0.1, z, 18)
    this.triggerShockwave(x, z, [0.7, 3.2, 2.2], 2.4)
    const label = this.audio.playHarp(6, [x, 0, z], 0.5)
    this.recordNote(label)
    device.vibrate("medium")

    this.placedRepulsorInLevel = true
    this.checkLevel27Secret()
    this.emitState()
  }

  private checkLevel27Secret(): void {
    if (
      this.mode === "puzzle" &&
      !this.endless &&
      this.secretIndex === null &&
      this.currentLevel.number === 27 &&
      this.placedWellInLevel &&
      this.placedRepulsorInLevel
    ) {
      this.grantAchievement("secret_27")
    }
  }
}
