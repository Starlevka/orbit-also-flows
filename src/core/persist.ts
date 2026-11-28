// Unified dual-layer persistence (localStorage + OS-backed secureStorage)

import type { Lang } from "./i18n"

export type SavedGraphicsQuality = "low" | "medium" | "high"
export type SavedSpeedMode = "slow" | "normal" | "fast"

export interface AppSnapshot {
  achievements: string[]
  unlockedSecrets: number[]
  stats: {
    shieldBounces: number
    portalJumps: number
  }
  starsByLevel: Record<number, number>
  secretStars: Record<number, number>
  seenTips: string[]
  welcomed: boolean
  volume?: number
  musicVolume?: number
  lang?: Lang
  graphicsQuality?: SavedGraphicsQuality
  speedMode?: SavedSpeedMode
}

const SNAPSHOT_KEY = "orbit_flows_save_v1"

const LEGACY_KEYS = {
  achV4: "orbit_flows_ach_v4",
  achV3: "orbit_flows_ach_v3",
  secUnlockV2: "orbit_flows_sec_unlock_v2",
  secUnlockV1: "orbit_flows_sec_unlock_v1",
  statsV1: "orbit_flows_stats_v1",
  starsV3: "orbit_flows_stars_v3",
  secStarsV3: "orbit_flows_sec_stars_v3",
  tipsV1: "orbit_flows_tips_v1",
  welcomedV1: "orbit_flows_welcomed_v1",
  volumeV1: "orbit_flows_vol_v1",
  musicVolV1: "orbit_flows_music_vol_v1",
  langV1: "orbit_flows_lang_v1",
  gfxV1: "orbit_flows_gfx_v1",
} as const

export function emptySnapshot(): AppSnapshot {
  return {
    achievements: [],
    unlockedSecrets: [],
    stats: { shieldBounces: 0, portalJumps: 0 },
    starsByLevel: {},
    secretStars: {},
    seenTips: [],
    welcomed: false,
  }
}

function parseNumberMap(raw: unknown, minVal: number, maxVal: number): Record<number, number> {
  const out: Record<number, number> = {}
  if (!raw || typeof raw !== "object") return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const idx = Number(k)
    const val = Number(v)
    if (Number.isInteger(idx) && idx >= 0 && Number.isFinite(val) && val >= minVal && val <= maxVal) {
      out[idx] = val
    }
  }
  return out
}

function sanitizeSnapshot(raw: unknown): AppSnapshot | null {
  if (!raw || typeof raw !== "object") return null
  const obj = raw as Record<string, unknown>
  const snap = emptySnapshot()

  if (Array.isArray(obj.achievements)) {
    snap.achievements = Array.from(
      new Set(obj.achievements.filter((x): x is string => typeof x === "string")),
    )
  }
  if (Array.isArray(obj.unlockedSecrets)) {
    snap.unlockedSecrets = Array.from(
      new Set(
        obj.unlockedSecrets.filter(
          (x): x is number => typeof x === "number" && Number.isInteger(x) && x >= 0 && x < 5,
        ),
      ),
    )
  }
  if (obj.stats && typeof obj.stats === "object") {
    const st = obj.stats as Record<string, unknown>
    if (typeof st.shieldBounces === "number" && Number.isFinite(st.shieldBounces)) {
      snap.stats.shieldBounces = Math.max(0, Math.floor(st.shieldBounces))
    }
    if (typeof st.portalJumps === "number" && Number.isFinite(st.portalJumps)) {
      snap.stats.portalJumps = Math.max(0, Math.floor(st.portalJumps))
    }
  }
  snap.starsByLevel = parseNumberMap(obj.starsByLevel, 1, 3)
  snap.secretStars = parseNumberMap(obj.secretStars, 1, 3)

  if (Array.isArray(obj.seenTips)) {
    snap.seenTips = Array.from(
      new Set(obj.seenTips.filter((x): x is string => typeof x === "string")),
    )
  }
  snap.welcomed = Boolean(obj.welcomed) || Object.keys(snap.starsByLevel).length > 0

  if (typeof obj.volume === "number" && Number.isFinite(obj.volume)) {
    snap.volume = Math.max(0, Math.min(1, obj.volume))
  }
  if (typeof obj.musicVolume === "number" && Number.isFinite(obj.musicVolume)) {
    snap.musicVolume = Math.max(0, Math.min(1, obj.musicVolume))
  }
  if (obj.lang === "ru" || obj.lang === "en") {
    snap.lang = obj.lang
  }
  if (
    obj.graphicsQuality === "low" ||
    obj.graphicsQuality === "medium" ||
    obj.graphicsQuality === "high"
  ) {
    snap.graphicsQuality = obj.graphicsQuality
  }
  if (obj.speedMode === "slow" || obj.speedMode === "normal" || obj.speedMode === "fast") {
    snap.speedMode = obj.speedMode
  }

  return snap
}

export function mergeSnapshots(primary: AppSnapshot, secondary: AppSnapshot): AppSnapshot {
  const starsByLevel: Record<number, number> = { ...secondary.starsByLevel }
  for (const [k, v] of Object.entries(primary.starsByLevel)) {
    const idx = Number(k)
    starsByLevel[idx] = Math.max(starsByLevel[idx] ?? 0, v)
  }

  const secretStars: Record<number, number> = { ...secondary.secretStars }
  for (const [k, v] of Object.entries(primary.secretStars)) {
    const idx = Number(k)
    secretStars[idx] = Math.max(secretStars[idx] ?? 0, v)
  }

  return {
    achievements: Array.from(new Set([...secondary.achievements, ...primary.achievements])),
    unlockedSecrets: Array.from(
      new Set([...secondary.unlockedSecrets, ...primary.unlockedSecrets]),
    ),
    stats: {
      shieldBounces: Math.max(secondary.stats.shieldBounces, primary.stats.shieldBounces),
      portalJumps: Math.max(secondary.stats.portalJumps, primary.stats.portalJumps),
    },
    starsByLevel,
    secretStars,
    seenTips: Array.from(new Set([...secondary.seenTips, ...primary.seenTips])),
    welcomed:
      primary.welcomed ||
      secondary.welcomed ||
      Object.keys(starsByLevel).length > 0,
    volume: primary.volume ?? secondary.volume,
    musicVolume: primary.musicVolume ?? secondary.musicVolume,
    lang: primary.lang ?? secondary.lang,
    graphicsQuality: primary.graphicsQuality ?? secondary.graphicsQuality,
    speedMode: primary.speedMode ?? secondary.speedMode,
  }
}

function readLegacyLocalSnapshot(): AppSnapshot {
  const snap = emptySnapshot()
  try {
    const achSet = new Set<string>()
    for (const key of [LEGACY_KEYS.achV4, LEGACY_KEYS.achV3]) {
      const raw = localStorage.getItem(key)
      if (!raw) continue
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        for (const id of parsed) {
          if (typeof id === "string") achSet.add(id)
        }
      }
    }
    snap.achievements = Array.from(achSet)

    const secSet = new Set<number>()
    for (const key of [LEGACY_KEYS.secUnlockV2, LEGACY_KEYS.secUnlockV1]) {
      const raw = localStorage.getItem(key)
      if (!raw) continue
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        for (const idx of parsed) {
          if (Number.isInteger(idx) && idx >= 0 && idx < 5) secSet.add(idx)
        }
      }
    }
    snap.unlockedSecrets = Array.from(secSet)

    const rawStats = localStorage.getItem(LEGACY_KEYS.statsV1)
    if (rawStats) {
      const obj = JSON.parse(rawStats)
      if (obj && typeof obj === "object") {
        if (typeof obj.shieldBounces === "number") snap.stats.shieldBounces = obj.shieldBounces
        if (typeof obj.portalJumps === "number") snap.stats.portalJumps = obj.portalJumps
      }
    }

    const rawStars = localStorage.getItem(LEGACY_KEYS.starsV3)
    if (rawStars) snap.starsByLevel = parseNumberMap(JSON.parse(rawStars), 1, 3)

    const rawSecStars = localStorage.getItem(LEGACY_KEYS.secStarsV3)
    if (rawSecStars) snap.secretStars = parseNumberMap(JSON.parse(rawSecStars), 1, 3)

    const rawTips = localStorage.getItem(LEGACY_KEYS.tipsV1)
    if (rawTips) {
      const arr = JSON.parse(rawTips)
      if (Array.isArray(arr)) {
        snap.seenTips = arr.filter((t): t is string => typeof t === "string")
      }
    }

    snap.welcomed =
      localStorage.getItem(LEGACY_KEYS.welcomedV1) === "1" ||
      Object.keys(snap.starsByLevel).length > 0

    const rawVol = localStorage.getItem(LEGACY_KEYS.volumeV1)
    if (rawVol !== null) {
      const v = Number(rawVol)
      if (Number.isFinite(v)) snap.volume = Math.max(0, Math.min(1, v))
    }

    const rawMusicVol = localStorage.getItem(LEGACY_KEYS.musicVolV1)
    if (rawMusicVol !== null) {
      const mv = Number(rawMusicVol)
      if (Number.isFinite(mv)) snap.musicVolume = Math.max(0, Math.min(1, mv))
    }

    const rawLang = localStorage.getItem(LEGACY_KEYS.langV1)
    if (rawLang === "ru" || rawLang === "en") snap.lang = rawLang

    const rawGfx = localStorage.getItem(LEGACY_KEYS.gfxV1)
    if (rawGfx === "low" || rawGfx === "medium" || rawGfx === "high") {
      snap.graphicsQuality = rawGfx
    }
  } catch {
    // ignore corrupted legacy values
  }
  return snap
}

export function loadLocalSnapshot(): AppSnapshot {
  const legacy = readLegacyLocalSnapshot()
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY)
    if (raw) {
      const parsed = sanitizeSnapshot(JSON.parse(raw))
      if (parsed) return mergeSnapshots(parsed, legacy)
    }
  } catch {
    // ignore
  }
  return legacy
}

let pendingSecureJson: string | null = null
let secureWriteInFlight = false

function pumpSecureWrite(): void {
  if (secureWriteInFlight || pendingSecureJson === null) return
  if (typeof secureStorage === "undefined" || typeof secureStorage.set !== "function") {
    pendingSecureJson = null
    return
  }
  const payload = pendingSecureJson
  pendingSecureJson = null
  secureWriteInFlight = true
  void secureStorage
    .set(SNAPSHOT_KEY, payload)
    .catch(() => {
      // ignore host storage error
    })
    .finally(() => {
      secureWriteInFlight = false
      if (pendingSecureJson !== null) pumpSecureWrite()
    })
}

export function saveSnapshot(snapshot: AppSnapshot): void {
  let json = ""
  try {
    json = JSON.stringify(snapshot)
  } catch {
    return
  }

  try {
    localStorage.setItem(SNAPSHOT_KEY, json)
  } catch {
    // ignore
  }

  pendingSecureJson = json
  pumpSecureWrite()
}

export async function loadSecureSnapshot(): Promise<AppSnapshot | null> {
  if (typeof secureStorage === "undefined" || typeof secureStorage.get !== "function") {
    return null
  }
  try {
    const raw = await secureStorage.get(SNAPSHOT_KEY)
    if (!raw) return null
    return sanitizeSnapshot(JSON.parse(raw))
  } catch {
    return null
  }
}
