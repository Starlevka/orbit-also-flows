// Main 3D scene controller, loop, camera, touch input, and melody replay

import { AchievementTracker, type AchievementDef, type AchievementId } from "../core/achievements"
import { AudioEngine } from "../core/audioEngine"
import { DICT, loadSavedLang, saveLang, type Lang, type Strings } from "../core/i18n"
import {
  loadLocalSnapshot,
  loadSecureSnapshot,
  saveSnapshot,
  type AppSnapshot,
} from "../core/persist"
import { hasSeenWelcome, loadProgress, markWelcomeSeen, saveProgress } from "../core/progress"
import {
  LEVELS,
  SANDBOX_PRESETS,
  SECRET_LEVELS,
  generateEndlessLevel,
  type LevelDef,
  type SandboxPreset,
  type TipKey,
} from "../levels"
import { CosmicBackdrop } from "./backdrop"
import { EntityFactory } from "./entities"
import {
  computeAcceleration,
  computeCircularVelocity,
  computeSlingshotVelocity,
  predictTrajectory,
} from "./physics"
import { COSMIC_THEMES, themeIndexForLevel } from "./themes"
import {
  MAX_CUSTOM_REPULSORS,
  MAX_CUSTOM_WELLS,
  MAX_LAUNCH_SPEED,
  MAX_PLANETS,
  PREVIEW_STEPS,
  type AppMode,
  type ConstellationEdge,
  type CrystalBody,
  type GraphicsQuality,
  type PatternStep,
  type PlanetBody,
  type PortalPairBody,
  type RepulsorBody,
  type Shockwave,
  type SimState,
  type SpeedMode,
  type StarBody,
  type ToolMode,
  type WellBody,
} from "./types"

export type { AppMode, GraphicsQuality, SimState, SpeedMode, ToolMode }

const STORAGE_GFX = "orbit_flows_gfx_v1"

export class OrbitalSimulation {
  readonly scene: Scene
  readonly audio: AudioEngine
  readonly achievements: AchievementTracker

  private readonly backdrop: CosmicBackdrop
  private readonly factory: EntityFactory
  private readonly isMobile: boolean

  private lang: Lang
  private mode: AppMode = "puzzle"
  private endless = false
  private endlessStage = 50
  private secretIndex: number | null = null
  private tool: ToolMode = "launch"
  private speedMode: SpeedMode = "normal"
  private preferredSpeed: "slow" | "normal" | "fast" = "normal"
  private graphicsQuality: GraphicsQuality = "medium"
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

  // Per-level secret trigger flags
  private starDivesInLevel = 0
  private placedWellInLevel = false
  private placedRepulsorInLevel = false
  private passedPortalInLevel = false
  private bouncedShieldInLevel = false

  // Recorded melody pattern for end-of-level replay
  private recordedPattern: PatternStep[] = []
  private replayingMelody = false
  private replayTimers: number[] = []

  private currentArenaScale = 1.0
  private targetArenaScale = 1.0

  private worldRoot: Node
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
  private ambientDust: Particles

  // Slingshot aim indicator and trajectory dots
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

  // Spherical camera state
  private camYaw = 0.45
  private camPitch = 0.92
  private camDist = 29.5
  private targetYaw = 0.45
  private targetPitch = 0.92
  private targetDist = 29.5
  private userInteracted = false
  private elapsed = 0
  private nextColorIdx = 0

  private activePointers = new Map<number, { x: number; y: number }>()
  private pinchPrevDist = 0
  private pinchPrevCenter = { x: 0, y: 0 }

  private loopId = 0
  private persistTimer = 0
  private lastVibrateAt = 0
  private welcomed = false
  private touchedSettings = {
    lang: false,
    gfx: false,
    volume: false,
    musicVolume: false,
    speed: false,
  }
  private listeners: Array<(state: SimState) => void> = []
  private bannerListeners: Array<(title: string, subtitle: string) => void> = []
  private hydrationListeners: Array<() => void> = []

  constructor(audioEngine: AudioEngine) {
    this.audio = audioEngine
    this.achievements = new AchievementTracker()
    this.lang = loadSavedLang()

    const saved = loadProgress()
    this.starsByLevel = saved.starsByLevel
    this.secretStars = saved.secretStars
    this.seenTips = saved.seenTips

    const isMobile = device.platform === "android" || device.platform === "ios"
    this.isMobile = isMobile
    this.graphicsQuality = this.loadSavedGraphics(isMobile)
    this.welcomed = hasSeenWelcome()

    const localSnap = loadLocalSnapshot()
    this.applySnapshot(localSnap, false)
    this.reconcileMilestoneAchievements()
    this.achievements.setChangeHandler(() => this.schedulePersist())

    try {
      if (typeof app !== "undefined" && typeof app.addEventListener === "function") {
        app.addEventListener("pause", () => this.persistAll())
      }
    } catch {
      // ignore
    }
    this.scene = new Scene({
      skybox: COSMIC_THEMES[0].skybox,
      environmentIntensity: 14000,
      exposureCompensation: 0.75,
      antialias: !isMobile && this.graphicsQuality === "high" ? 4 : false,
      anisotropy: isMobile ? 2 : 4,
      renderScale: this.graphicsQuality === "low" ? (isMobile ? 0.78 : 0.85) : 1.0,
      dynamicResolution: isMobile ? { min: this.graphicsQuality === "low" ? 0.6 : 0.78 } : false,
      postProcessing: {
        toneMapping: "aces",
        contrast: 1.06,
        vibrance: 1.15,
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

    this.factory = new EntityFactory(isMobile)
    this.backdrop = new CosmicBackdrop(this.scene, isMobile)

    this.worldRoot = new Node()
    this.scene.add(this.worldRoot)

    this.burstGold = this.factory.createBurstEmitter("#ffd86b", 3.6)
    this.burstCyan = this.factory.createBurstEmitter("#5ae6ff", 3.4)
    this.burstViolet = this.factory.createBurstEmitter("#c07bff", 3.2)
    this.scene.add(this.burstGold, this.burstCyan, this.burstViolet)

    this.shockwaves = this.factory.createShockwavePool(this.scene, isMobile ? 4 : 6)

    this.ambientDust = new Particles({
      maxParticles: isMobile ? 36 : 110,
      rate: isMobile ? 4 : 12,
      space: "world",
      blend: "add",
      emissive: 1.9,
      soft: !isMobile,
      shape: { type: "box", min: [-14, -2.5, -14], max: [14, 3.0, 14] },
      startVelocity: { speed: { min: 0.05, max: 0.25 } },
      lifetime: { min: 4.0, max: 7.5 },
      size: curve(0.14).from(0).via(0.5, 1).to(0),
      opacity: curve(0.55).fade(0.25, 0.35),
      color: colorCurve("#7ec8ff").from("#b088ff").to("#ffe194"),
    })
    this.scene.add(this.ambientDust)
    this.applyGraphicsQuality(this.graphicsQuality)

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
    let next = 0
    while (next < LEVELS.length - 1 && (this.starsByLevel[next] ?? 0) > 0) {
      next++
    }
    return next
  }

  private get gravityField() {
    return { stars: this.stars, wells: this.wells, gyroEnabled: this.gyroEnabled }
  }

  private persistProgress(): void {
    saveProgress({
      starsByLevel: this.starsByLevel,
      secretStars: this.secretStars,
      seenTips: this.seenTips,
    })
    this.persistAll()
  }

  private buildSnapshot(): AppSnapshot {
    const ach = this.achievements.exportState()
    return {
      achievements: ach.achievements,
      unlockedSecrets: ach.unlockedSecrets,
      stats: ach.stats,
      starsByLevel: { ...this.starsByLevel },
      secretStars: { ...this.secretStars },
      seenTips: Array.from(this.seenTips),
      welcomed: this.welcomed,
      volume: this.audio.volume,
      musicVolume: this.audio.musicVolume,
      lang: this.lang,
      graphicsQuality: this.graphicsQuality,
      speedMode: this.preferredSpeed,
    }
  }

  persistAll(): void {
    if (this.persistTimer) {
      clearTimeout(this.persistTimer)
      this.persistTimer = 0
    }
    saveSnapshot(this.buildSnapshot())
  }

  private schedulePersist(delayMs = 850): void {
    if (this.persistTimer) clearTimeout(this.persistTimer)
    this.persistTimer = setTimeout(() => {
      this.persistTimer = 0
      saveSnapshot(this.buildSnapshot())
    }, delayMs)
  }

  private vibrateHit(kind: "light" | "medium" | "soft" | "success"): void {
    const now = Date.now()
    if (kind !== "success" && now - this.lastVibrateAt < 140) return
    this.lastVibrateAt = now
    device.vibrate(kind)
  }

  hasWelcomed(): boolean {
    return this.welcomed
  }

  markWelcomed(): void {
    if (!this.welcomed) {
      this.welcomed = true
    }
    markWelcomeSeen()
    this.persistAll()
  }

  private applySnapshot(snap: AppSnapshot, allowSettingsOverride: boolean): boolean {
    let changed = false

    if (
      this.achievements.hydrate({
        achievements: snap.achievements,
        unlockedSecrets: snap.unlockedSecrets,
        stats: snap.stats,
      })
    ) {
      changed = true
    }

    for (const [k, v] of Object.entries(snap.starsByLevel)) {
      const idx = Number(k)
      if (v > (this.starsByLevel[idx] ?? 0)) {
        this.starsByLevel[idx] = v
        changed = true
      }
    }

    for (const [k, v] of Object.entries(snap.secretStars)) {
      const idx = Number(k)
      if (v > (this.secretStars[idx] ?? 0)) {
        this.secretStars[idx] = v
        changed = true
      }
    }

    for (const tip of snap.seenTips) {
      if (!this.seenTips.has(tip)) {
        this.seenTips.add(tip)
        changed = true
      }
    }

    if (snap.welcomed && !this.welcomed) {
      this.welcomed = true
      markWelcomeSeen()
      changed = true
    }

    if (allowSettingsOverride) {
      if (!this.touchedSettings.lang && snap.lang && snap.lang !== this.lang) {
        this.lang = snap.lang
        saveLang(snap.lang)
        changed = true
      }
      if (!this.touchedSettings.volume && typeof snap.volume === "number") {
        if (Math.abs(snap.volume - this.audio.volume) > 0.005) {
          this.audio.setVolume(snap.volume)
          changed = true
        }
      }
      if (!this.touchedSettings.musicVolume && typeof snap.musicVolume === "number") {
        if (Math.abs(snap.musicVolume - this.audio.musicVolume) > 0.005) {
          this.audio.setMusicVolume(snap.musicVolume)
          changed = true
        }
      }
      if (
        !this.touchedSettings.gfx &&
        snap.graphicsQuality &&
        snap.graphicsQuality !== this.graphicsQuality
      ) {
        this.graphicsQuality = snap.graphicsQuality
        try {
          localStorage.setItem(STORAGE_GFX, snap.graphicsQuality)
        } catch {
          // ignore
        }
        this.applyGraphicsQuality(snap.graphicsQuality)
        changed = true
      }
      if (!this.touchedSettings.speed && snap.speedMode && snap.speedMode !== this.preferredSpeed) {
        this.preferredSpeed = snap.speedMode
        if (this.speedMode !== "paused") this.speedMode = snap.speedMode
        changed = true
      }
    } else {
      if (snap.lang && snap.lang !== this.lang) this.lang = snap.lang
      if (typeof snap.volume === "number" && Math.abs(snap.volume - this.audio.volume) > 0.005) {
        this.audio.setVolume(snap.volume)
      }
      if (
        typeof snap.musicVolume === "number" &&
        Math.abs(snap.musicVolume - this.audio.musicVolume) > 0.005
      ) {
        this.audio.setMusicVolume(snap.musicVolume)
      }
      if (snap.graphicsQuality && snap.graphicsQuality !== this.graphicsQuality) {
        this.graphicsQuality = snap.graphicsQuality
      }
      if (snap.speedMode) {
        this.preferredSpeed = snap.speedMode
        this.speedMode = snap.speedMode
      }
    }

    return changed
  }

  private reconcileMilestoneAchievements(): boolean {
    let changed = false
    let totalStars = 0
    let threeStarCount = 0
    let completedCount = 0
    for (const v of Object.values(this.starsByLevel)) {
      if (v > 0) {
        completedCount++
        totalStars += v
      }
      if (v >= 3) threeStarCount++
    }
    const anySecretStar = Object.values(this.secretStars).some((v) => v > 0)
    const stats = this.achievements.getStats()

    if ((completedCount > 0 || anySecretStar) && this.achievements.grantSilent("first_note")) {
      changed = true
    }
    if (totalStars >= 30 && this.achievements.grantSilent("star_collector")) changed = true
    if (threeStarCount >= 10 && this.achievements.grantSilent("perfect_ear")) changed = true
    if (this.maxUnlockedLevelIndex >= 28 && this.achievements.grantSilent("deep_space")) {
      changed = true
    }
    if (completedCount >= LEVELS.length && this.achievements.grantSilent("endless_flow")) {
      changed = true
    }
    if (stats.shieldBounces >= 10 && this.achievements.grantSilent("shield_bounce_10")) {
      changed = true
    }
    if (stats.portalJumps >= 10 && this.achievements.grantSilent("portal_jump_10")) {
      changed = true
    }
    return changed
  }

  private async hydrateFromSecureStorage(): Promise<void> {
    const secureSnap = await loadSecureSnapshot()
    if (!secureSnap) {
      this.persistAll()
      return
    }
    const prevMaxUnlocked = this.maxUnlockedLevelIndex
    const merged = this.applySnapshot(secureSnap, true)
    const reconciled = this.reconcileMilestoneAchievements()
    if (merged || reconciled) {
      saveProgress({
        starsByLevel: this.starsByLevel,
        secretStars: this.secretStars,
        seenTips: this.seenTips,
      })
      this.persistAll()
      if (
        !this.userInteracted &&
        this.launchesUsed === 0 &&
        this.mode === "puzzle" &&
        this.secretIndex === null &&
        !this.endless &&
        this.maxUnlockedLevelIndex > prevMaxUnlocked
      ) {
        this.loadLevel(this.maxUnlockedLevelIndex, false)
      } else {
        this.emitState()
      }
      for (const cb of this.hydrationListeners) cb()
    } else if (
      this.welcomed ||
      this.achievements.getAllUnlocked().length > 0 ||
      Object.keys(this.starsByLevel).length > 0
    ) {
      this.persistAll()
    }
  }

  onHydrated(cb: () => void): void {
    this.hydrationListeners.push(cb)
  }

  start(): void {
    this.loadLevel(this.maxUnlockedLevelIndex, !this.welcomed)
    this.loopId = setLoop((dt) => this.step(dt))
    void this.hydrateFromSecureStorage()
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

  private loadSavedGraphics(isMobile: boolean): GraphicsQuality {
    try {
      const raw = localStorage.getItem(STORAGE_GFX)
      if (raw === "low" || raw === "medium" || raw === "high") return raw
    } catch {
      // ignore
    }
    return isMobile ? "medium" : "high"
  }

  private applyStarQuality(q: GraphicsQuality): void {
    const useStarLight = q !== "low"
    const windRate = q === "low" ? 0 : q === "medium" ? (this.isMobile ? 2 : 5) : this.isMobile ? 4 : 8
    for (const s of this.stars) {
      s.wind.rate = windRate
      const targetIntensity = useStarLight ? 58000 + s.flare * 45000 : 0
      if (s.lastLightIntensity !== targetIntensity) {
        s.lastLightIntensity = targetIntensity
        s.light.intensity = targetIntensity
      }
    }
  }

  private applyGraphicsQuality(q: GraphicsQuality): void {
    this.backdrop.setQuality(q)
    this.applyStarQuality(q)
    if (q === "low") {
      this.scene.setRenderOptions(this.isMobile ? 0.78 : 0.85, this.isMobile ? { min: 0.6 } : false)
      this.scene.setAntialias(false)
      this.scene.setDepthEffects(false)
      this.scene.postProcessing.apply({
        contrast: 1.05,
        vibrance: 1.1,
        bloom: false,
        vignette: false,
      })
      this.ambientDust.rate = 0
    } else if (q === "medium") {
      this.scene.setRenderOptions(1.0, this.isMobile ? { min: 0.78 } : false)
      this.scene.setAntialias(false)
      this.scene.setDepthEffects(false)
      this.scene.postProcessing.apply({
        contrast: 1.07,
        vibrance: 1.16,
        bloom: this.isMobile
          ? false
          : {
              intensity: 0.24,
              threshold: true,
              levels: 3,
              quality: "low",
              lensFlare: false,
            },
        vignette: false,
      })
      this.ambientDust.rate = this.isMobile ? 2 : 4
    } else {
      this.scene.setRenderOptions(1.0, this.isMobile ? { min: 0.84 } : false)
      this.scene.setAntialias(this.isMobile ? false : 4)
      this.scene.setDepthEffects(!this.isMobile)
      this.scene.postProcessing.apply({
        contrast: 1.08,
        vibrance: 1.18,
        saturation: 1.06,
        bloom: {
          intensity: this.isMobile ? 0.24 : 0.34,
          threshold: true,
          levels: this.isMobile ? 3 : 6,
          quality: this.isMobile ? "low" : "medium",
          lensFlare: !this.isMobile,
        },
        vignette: this.isMobile
          ? false
          : {
              midPoint: 0.42,
              roundness: 0.52,
              feather: 0.68,
              color: "#02030a",
            },
      })
      this.ambientDust.rate = this.isMobile ? 5 : 12
    }
  }

  setGraphicsQuality(q: GraphicsQuality): void {
    if (this.graphicsQuality === q) return
    this.touchedSettings.gfx = true
    this.graphicsQuality = q
    try {
      localStorage.setItem(STORAGE_GFX, q)
    } catch {
      // ignore
    }
    this.applyGraphicsQuality(q)
    this.persistAll()
    device.vibrate("selection")
    this.emitState()
  }

  private grantAchievement(id: AchievementId): void {
    const def: AchievementDef | null = this.achievements.unlock(id)
    if (!def) return
    const s = this.strings
    const title = this.achievements.getTitle(def, this.lang)
    this.pushBanner(s.achievementUnlocked, title)
    this.audio.playBell(8, [0, 0, 0], 0.5)
    device.vibrate("success")
    this.emitState()
  }

  private unlockSecretLevel(secretIndex: number): void {
    if (!this.achievements.unlockSecret(secretIndex)) return
    const s = this.strings
    this.pushBanner(s.secretUnlockedBanner, `★ ${secretIndex + 1}`)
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
      graphicsQuality: this.graphicsQuality,
      levelIndex: this.levelIndex,
      maxUnlockedLevelIndex: this.maxUnlockedLevelIndex,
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
      volume: this.audio.volume,
      musicVolume: this.audio.musicVolume,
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
    if (this.recentNotes.length > 3) this.recentNotes.shift()

    if (this.combo >= 8) {
      this.grantAchievement("harmonic_combo")
    }

    if (
      this.mode === "puzzle" &&
      !this.endless &&
      this.secretIndex === null &&
      this.currentLevel.number === 30 &&
      this.combo >= 4
    ) {
      this.unlockSecretLevel(3)
    }
  }

  // Public UI actions

  setLang(lang: Lang): void {
    if (this.lang === lang) return
    this.touchedSettings.lang = true
    this.lang = lang
    saveLang(lang)
    this.persistAll()
    device.vibrate("selection")
    this.emitState()
  }

  private resumeActiveSpeed(): void {
    if (this.speedMode === "paused") {
      this.speedMode = this.preferredSpeed
    }
  }

  private get melodyTempo(): number {
    const active = this.speedMode === "paused" ? this.preferredSpeed : this.speedMode
    if (active === "slow") return 0.7
    if (active === "fast") return 1.85
    return 1.0
  }

  setMode(mode: AppMode): void {
    if (this.mode === mode) return
    this.audio.stopSfx(0.1)
    this.mode = mode
    this.tool = "launch"
    this.resumeActiveSpeed()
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
    this.touchedSettings.speed = true
    this.speedMode = mode
    if (mode !== "paused") {
      this.preferredSpeed = mode
      this.persistAll()
    }
    device.vibrate("selection")
    this.emitState()
  }

  cycleQuickPauseOrSpeed(): void {
    if (this.speedMode === "normal") {
      this.setSpeedMode("fast")
    } else if (this.speedMode === "fast") {
      this.setSpeedMode("paused")
    } else {
      this.setSpeedMode("normal")
    }
  }

  dismissTip(): void {
    if (!this.activeTipKey) return
    this.seenTips.add(this.activeTipKey)
    this.activeTipKey = null
    this.persistProgress()
    this.emitState()
  }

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
    this.resumeActiveSpeed()
    this.levelIndex = clamped
    const def = LEVELS[this.levelIndex]
    this.backdrop.applyTheme(themeIndexForLevel(def.number, null))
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
    this.resumeActiveSpeed()
    this.backdrop.applyTheme(4)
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
    this.resumeActiveSpeed()
    this.backdrop.applyTheme(this.endlessStage % COSMIC_THEMES.length)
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

    for (const s of level.stars) {
      this.stars.push(this.factory.createStar(this.worldRoot, s.x, s.z, s.mass, s.radius, s.color))
    }
    this.applyStarQuality(this.graphicsQuality)
    for (const c of level.crystals) {
      this.crystals.push(
        this.factory.createCrystal(
          this.worldRoot,
          c.x,
          c.z,
          c.noteIdx,
          c.orbitSpeed ?? 0,
          c.orbitCx ?? 0,
          c.orbitCz ?? 0,
        ),
      )
    }
    for (const [a, b] of level.edges) {
      const edge = this.factory.createConstellationEdge(this.worldRoot, this.crystals, a, b)
      if (edge) this.edges.push(edge)
    }
    if (level.wells) {
      for (const w of level.wells) {
        this.wells.push(this.factory.createWell(this.worldRoot, w.x, w.z, w.mass, true))
      }
    }
    if (level.repulsors) {
      for (const r of level.repulsors) {
        this.repulsors.push(this.factory.createRepulsor(this.worldRoot, r.x, r.z, r.radius, true))
      }
    }
    if (level.portals) {
      for (const pt of level.portals) {
        this.portals.push(
          this.factory.createPortalPair(this.worldRoot, pt.ax, pt.az, pt.bx, pt.bz, pt.radius ?? 0.9),
        )
      }
    }
    if (level.initialPlanets) {
      for (const p of level.initialPlanets) {
        this.spawnPlanet(p.x, p.z, p.vx, p.vz, p.colorIdx, false)
      }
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

    this.activeTipKey = level.tipKey && !this.seenTips.has(level.tipKey) ? level.tipKey : null
    this.targetPitch = 0.92
    this.targetDist = this.idealCamDist(21.5)
    this.emitState()
  }

  loadSandboxPreset(index: number): void {
    this.clearReplayTimers()
    this.audio.stopSfx(0.12)
    this.replayingMelody = false
    this.mode = "sandbox"
    this.resumeActiveSpeed()
    this.presetIndex =
      ((index % SANDBOX_PRESETS.length) + SANDBOX_PRESETS.length) % SANDBOX_PRESETS.length
    const preset: SandboxPreset = SANDBOX_PRESETS[this.presetIndex]
    this.targetArenaScale = preset.arenaScale
    this.backdrop.applyTheme(this.presetIndex === 0 ? 0 : this.presetIndex === 1 ? 2 : 1)
    this.audio.setScale(preset.scaleIdx)
    this.clearDynamicWorld()

    for (const s of preset.stars) {
      this.stars.push(this.factory.createStar(this.worldRoot, s.x, s.z, s.mass, s.radius, s.color))
    }
    this.applyStarQuality(this.graphicsQuality)
    for (const c of preset.crystals) {
      this.crystals.push(
        this.factory.createCrystal(
          this.worldRoot,
          c.x,
          c.z,
          c.noteIdx,
          c.orbitSpeed ?? 0,
          c.orbitCx ?? 0,
          c.orbitCz ?? 0,
        ),
      )
    }
    if (preset.edges) {
      for (const [a, b] of preset.edges) {
        const edge = this.factory.createConstellationEdge(this.worldRoot, this.crystals, a, b)
        if (edge) this.edges.push(edge)
      }
    }
    if (preset.wells) {
      for (const w of preset.wells) {
        this.wells.push(this.factory.createWell(this.worldRoot, w.x, w.z, w.mass, false))
      }
    }
    if (preset.repulsors) {
      for (const r of preset.repulsors) {
        this.repulsors.push(this.factory.createRepulsor(this.worldRoot, r.x, r.z, r.radius, false))
      }
    }
    if (preset.portals) {
      for (const pt of preset.portals) {
        this.portals.push(
          this.factory.createPortalPair(this.worldRoot, pt.ax, pt.az, pt.bx, pt.bz, pt.radius ?? 0.9),
        )
      }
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
    this.cancelAim()
    const s = this.targetArenaScale
    const radii = [4.5 * s, 6.2 * s, 7.8 * s]
    const baseAngle = this.elapsed * 0.7
    for (let i = 0; i < 3; i++) {
      const a = baseAngle + (i * Math.PI * 2) / 3
      const r = radii[i]
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      const v = computeCircularVelocity(x, z, this.stars)
      this.spawnPlanet(x, z, v.vx, v.vz, this.nextColorIdx++, true)
    }
    this.launchesUsed += 3
    const tempo = this.melodyTempo
    const stepMs = Math.round(115 / tempo)
    const n1 = this.audio.playHarp(2, [radii[0], 0, 0], 0.52)
    this.recordNote(n1)
    setTimeout(() => {
      const n2 = this.audio.playHarp(4, [0, 0, radii[1]], 0.48)
      this.recordNote(n2)
      this.emitState()
    }, stepMs)
    setTimeout(() => {
      const n3 = this.audio.playBell(6, [-radii[2], 0, 0], 0.5)
      this.recordNote(n3)
      this.emitState()
    }, stepMs * 2)
    device.vibrate("medium")
    this.emitState()
  }

  nextScale(): void {
    this.cancelAim()
    this.audio.nextScale()
    this.recentNotes = []
    device.vibrate("selection")
    this.audio.playBell(4, [0, 0, 0], 0.46)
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

  setVolume(value: number, previewTone = false): void {
    this.touchedSettings.volume = true
    void this.audio.init()
    this.audio.setVolume(value)
    this.persistAll()
    if (previewTone && value > 0.02) {
      this.audio.playBell(4, [0, 0, 0], 0.36)
    }
    this.emitState()
  }

  setMusicVolume(value: number): void {
    this.touchedSettings.musicVolume = true
    void this.audio.init()
    this.audio.setMusicVolume(value)
    this.persistAll()
    this.emitState()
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

    const tempo = this.melodyTempo
    const minGap = 210 / tempo
    const maxGap = 400 / tempo
    let accumMs = 190 / tempo
    for (let i = 0; i < seq.length; i++) {
      const step = seq[i]
      if (i > 0) {
        const rawGap = (step.atTime - seq[i - 1].atTime) * 1000
        accumMs += Math.max(minGap, Math.min(maxGap, (rawGap * 0.55) / tempo))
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
        this.vibrateHit("light")
        this.emitState()
      }, fireAt)
      this.replayTimers.push(tid)
    }

    const endTid = setTimeout(() => {
      this.replayingMelody = false
      if (onFinished) onFinished()
      this.emitState()
    }, Math.round(accumMs + 480 / tempo))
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
      dist *= Math.min(1.55, 0.72 / Math.max(0.42, aspect))
    } else if (aspect > 1.35) {
      dist *= 0.92
    }
    return dist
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
    const { body, rgb } = this.factory.createPlanet(
      this.worldRoot,
      x,
      z,
      vx,
      vz,
      colorIdx,
      this.audio.scale,
    )
    this.planets.push(body)

    if (notifyBurst) {
      this.triggerBurst(this.burstCyan, x, 0, z, 16)
      this.triggerShockwave(x, z, [rgb[0] * 2.8, rgb[1] * 2.8, rgb[2] * 2.8], 2.2)
    }
  }

  private triggerBurst(emitter: Particles, x: number, y: number, z: number, count: number): void {
    const scale =
      this.graphicsQuality === "low"
        ? 0.25
        : this.isMobile
          ? this.graphicsQuality === "medium"
            ? 0.42
            : 0.6
          : 1.0
    const finalCount = Math.max(3, Math.round(count * scale))
    emitter.position = [x, y, z]
    emitter.spawn(finalCount)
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

    const vel = computeSlingshotVelocity(this.aimStart, this.aimCurrent, this.stars)
    const pred = predictTrajectory(
      this.aimStart,
      vel,
      this.gravityField,
      this.portals,
      this.repulsors,
      this.crystals,
    )

    for (let ci = 0; ci < this.crystals.length; ci++) {
      this.crystals[ci].previewTarget = pred.hitCrystalIndices.has(ci)
    }
    for (let i = 0; i < PREVIEW_STEPS; i++) {
      const [px, pz] = pred.points[i]
      const dot = this.previewDots[i]
      dot.position = [px, 0.05, pz]
      dot.visible = true
    }

    if (pred.willHitCrystal !== this.aimHitsCrystal) {
      this.aimHitsCrystal = pred.willHitCrystal
      const anchorMat = pred.willHitCrystal ? this.aimAnchorMatGold : this.aimAnchorMatCyan
      this.aimAnchor.material = anchorMat
      this.aimLine.material = anchorMat
      for (let i = 0; i < PREVIEW_STEPS; i++) {
        this.previewDots[i].material = pred.willHitCrystal
          ? this.previewMatsGold[i]
          : this.previewMatsCyan[i]
      }
      if (pred.willHitCrystal) device.vibrate("tick")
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
    for (const c of this.crystals) {
      if (c.previewTarget) {
        c.previewTarget = false
        c.mesh.scale = c.lit ? 1.08 : 0.94
        c.halo.scale = c.lit ? 1.15 : 0.95
      }
    }
  }

  // Frame step

  private step(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0.001), 0.045)
    this.elapsed += dt

    this.currentArenaScale += (this.targetArenaScale - this.currentArenaScale) * Math.min(1, dt * 5)
    this.backdrop.update(this.elapsed, this.currentArenaScale)

    const targetAimScale = this.replayingMelody ? 0.16 : this.aiming ? 0.28 : 1.0
    this.aimTimeScale += (targetAimScale - this.aimTimeScale) * Math.min(1, dt * 10)
    const userSpeed =
      this.speedMode === "paused"
        ? 0
        : this.speedMode === "slow"
          ? 0.7
          : this.speedMode === "fast"
            ? 2.0
            : 1.0
    const simDt = dt * userSpeed * this.aimTimeScale

    if (!this.userInteracted) this.targetYaw += dt * 0.042
    this.updateCameraTransform(Math.min(1, dt * 8))

    const useStarLights = this.graphicsQuality !== "low"
    for (const s of this.stars) {
      s.ringA.eulerAngles = [24 + Math.sin(this.elapsed * 0.7) * 6, this.elapsed * 22, 12]
      s.ringB.eulerAngles = [-34, -this.elapsed * 16 + 40, -18 + Math.cos(this.elapsed * 0.6) * 5]
      if (s.flare > 0) {
        s.flare = Math.max(0, s.flare - dt * 2.4)
        s.core.scale = 1 + Math.sin(this.elapsed * 2.6) * 0.03 + s.flare * 0.16
        if (useStarLights) {
          const nextInt = 58000 + s.flare * 45000
          if (Math.abs(nextInt - s.lastLightIntensity) > 100) {
            s.lastLightIntensity = nextInt
            s.light.intensity = nextInt
          }
        }
      } else {
        s.core.scale = 1 + Math.sin(this.elapsed * 2.6) * 0.03
        if (useStarLights && s.lastLightIntensity !== 58000) {
          s.lastLightIntensity = 58000
          s.light.intensity = 58000
        }
      }
    }

    let anyCrystalMoved = false
    for (const c of this.crystals) {
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - simDt)
      const hadPulse = c.pulse > 0
      if (hadPulse) c.pulse = Math.max(0, c.pulse - dt * 2.2)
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
      c.halo.eulerAngles = [18 + Math.sin(this.elapsed * 1.4 + c.phase) * 14, -this.elapsed * 45, 0]
      if (hadPulse || c.previewTarget) {
        const targetBoost = c.previewTarget ? 0.22 + Math.sin(this.elapsed * 12) * 0.08 : 0
        c.mesh.scale = (c.lit ? 1.08 : 0.94) + c.pulse * 0.44 + targetBoost
        c.halo.scale = (c.lit ? 1.15 : 0.95) + c.pulse * 0.58 + targetBoost * 1.3
      }
    }

    for (const e of this.edges) {
      const hadPulse = e.pulse > 0
      if (hadPulse) e.pulse = Math.max(0, e.pulse - dt * 1.8)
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
      if (hadPulse || anyCrystalMoved) {
        const thick = e.lit ? 0.068 + e.pulse * 0.095 : 0.028
        e.mesh.scale = [thick, thick * 0.72, e.length]
      }
    }

    for (const pt of this.portals) {
      const hadA = pt.pulseA > 0
      const hadB = pt.pulseB > 0
      if (hadA) pt.pulseA = Math.max(0, pt.pulseA - dt * 2.5)
      if (hadB) pt.pulseB = Math.max(0, pt.pulseB - dt * 2.5)
      pt.ringA1.eulerAngles = [14, this.elapsed * 78, 0]
      pt.ringA2.eulerAngles = [38, -this.elapsed * 115, 22]
      pt.ringB1.eulerAngles = [-14, -this.elapsed * 78, 0]
      pt.ringB2.eulerAngles = [-38, this.elapsed * 115, -22]
      if (hadA) pt.rootA.scale = 1 + pt.pulseA * 0.35
      if (hadB) pt.rootB.scale = 1 + pt.pulseB * 0.35
    }

    for (const w of this.wells) {
      w.ringA.eulerAngles = [28, this.elapsed * 55, 0]
      w.ringB.eulerAngles = [-42, -this.elapsed * 72 + 30, 0]
    }

    for (const r of this.repulsors) {
      const hadPulse = r.pulse > 0
      if (hadPulse) r.pulse = Math.max(0, r.pulse - dt * 2.8)
      r.ring.eulerAngles = [0, this.elapsed * 40, 0]
      if (hadPulse) {
        r.core.scale = 1 + r.pulse * 0.36
        r.ring.scale = (r.radius / 0.85) * (1 + r.pulse * 0.45)
      }
    }

    let stateChanged = false
    if (simDt > 0) {
      stateChanged = this.stepPlanets(simDt)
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

    if (stateChanged) this.emitState()
  }

  private stepPlanets(simDt: number): boolean {
    let stateChanged = false
    const escapeDist = 25 * this.targetArenaScale
    const field = this.gravityField
    const subSteps = this.isMobile ? 3 : 4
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
        const a1 = computeAcceleration(p.x, p.z, field)
        const hx = p.x + p.vx * subDt * 0.5
        const hz = p.z + p.vz * subDt * 0.5
        const a2 = computeAcceleration(hx, hz, field)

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
              this.vibrateHit("medium")
              this.passedPortalInLevel = true
              if (this.achievements.recordPortalJump() >= 10) {
                this.grantAchievement("portal_jump_10")
              }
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
              this.vibrateHit("light")
              this.bouncedShieldInLevel = true
              if (this.achievements.recordShieldBounce() >= 10) {
                this.grantAchievement("shield_bounce_10")
              }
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
            this.vibrateHit("soft")

            if (
              this.mode === "puzzle" &&
              !this.endless &&
              this.secretIndex === null &&
              this.currentLevel.number === 4
            ) {
              this.starDivesInLevel++
              if (this.starDivesInLevel >= 2) this.unlockSecretLevel(0)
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
        if (Math.hypot(p.x - c.x, p.z - c.z) < 1.04) {
          const wasLit = c.lit
          c.cooldown = 0.55
          c.pulse = 1

          if (!wasLit) {
            c.lit = true
            c.mesh.material = this.factory.crystalLitMat
            c.halo.material = this.factory.haloLitMat
            this.igniteConnectedEdges()
            this.grantAchievement("first_note")
            p.crystalsLitCount++
            if (p.crystalsLitCount >= 3) {
              this.grantAchievement("triple_hit")
            }
          }

          if (!this.levelComplete) {
            this.recordedPattern.push({ crystalIdx: ci, noteIdx: c.noteIdx, atTime: this.elapsed })
            if (this.recordedPattern.length > 16) this.recordedPattern.shift()
          }

          const label = this.audio.playCrystal(c.noteIdx, [c.x, 0, c.z], !wasLit)
          this.recordNote(label)
          stateChanged = true

          this.triggerBurst(this.burstGold, c.x, 0.15, c.z, wasLit ? 14 : 30)
          this.triggerShockwave(c.x, c.z, [3.8, 2.8, 1.1], wasLit ? 2.4 : 3.8)
          this.vibrateHit(wasLit ? "light" : "medium")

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
        if (Math.hypot(a.x - b.x, a.z - b.z) < 1.18) {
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
            this.unlockSecretLevel(1)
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

    return stateChanged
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
      this.unlockSecretLevel(4)
    }
  }

  private igniteConnectedEdges(): void {
    for (const e of this.edges) {
      if (e.lit) continue
      if (this.crystals[e.a]?.lit && this.crystals[e.b]?.lit) {
        e.lit = true
        e.pulse = 1
        e.mesh.material = this.factory.edgeLitMat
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

    if (launches === 1) {
      this.grantAchievement("one_shot")
    }

    if (this.secretIndex !== null) {
      const prev = this.secretStars[this.secretIndex] ?? 0
      if (earned > prev) {
        this.secretStars[this.secretIndex] = earned
        this.persistProgress()
      }
      this.campaignFinale = false
    } else if (!this.endless) {
      const prev = this.starsByLevel[this.levelIndex] ?? 0
      if (earned > prev) {
        this.starsByLevel[this.levelIndex] = earned
        this.persistProgress()
      }
      let totalStars = 0
      let threeStarCount = 0
      for (const v of Object.values(this.starsByLevel)) {
        totalStars += v
        if (v >= 3) threeStarCount++
      }
      if (totalStars >= 30) this.grantAchievement("star_collector")
      if (threeStarCount >= 10) this.grantAchievement("perfect_ear")
      if (Object.keys(this.starsByLevel).length >= LEVELS.length) {
        this.grantAchievement("endless_flow")
      }
      this.campaignFinale = this.levelIndex === LEVELS.length - 1
    } else {
      this.campaignFinale = false
    }

    for (const e of this.edges) {
      e.lit = true
      e.pulse = 1
      e.mesh.material = this.factory.edgeLitMat
    }
    device.vibrate("success")

    this.replayRecordedPattern(() => {
      this.audio.playVictory()
      this.victoryVisible = true
      this.emitState()
    })
  }

  // Camera and touch input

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
    this.scene.camera.position = [
      Math.sin(yaw) * horiz,
      Math.sin(pitch) * this.camDist,
      Math.cos(yaw) * horiz,
    ]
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
      void this.audio.init()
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
            const { vx, vz, powerNorm } = computeSlingshotVelocity(
              this.aimStart,
              this.aimCurrent,
              this.stars,
            )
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
                this.persistProgress()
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
      device.vibrate("tick")
      return
    }
    this.wells.push(this.factory.createWell(this.worldRoot, x, z, 0.58 * this.targetArenaScale, false))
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
      device.vibrate("tick")
      return
    }
    this.repulsors.push(this.factory.createRepulsor(this.worldRoot, x, z, 0.78, false))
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
      this.unlockSecretLevel(2)
    }
  }
}
