// Player progress persistence in localStorage

const STORAGE_STARS = "orbit_flows_stars_v3"
const STORAGE_SECRETS = "orbit_flows_sec_stars_v3"
const STORAGE_TIPS = "orbit_flows_tips_v1"
const STORAGE_WELCOMED = "orbit_flows_welcomed_v1"

export interface SavedProgress {
  starsByLevel: Record<number, number>
  secretStars: Record<number, number>
  seenTips: Set<string>
}

export function loadProgress(): SavedProgress {
  const starsByLevel: Record<number, number> = {}
  const secretStars: Record<number, number> = {}
  const seenTips = new Set<string>()

  try {
    const raw = localStorage.getItem(STORAGE_STARS)
    if (raw) {
      const obj = JSON.parse(raw)
      if (obj && typeof obj === "object") {
        for (const [k, v] of Object.entries(obj)) {
          const idx = Number(k)
          const stars = Number(v)
          if (Number.isInteger(idx) && stars >= 1 && stars <= 3) {
            starsByLevel[idx] = stars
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
            secretStars[idx] = stars
          }
        }
      }
    }

    const rawTips = localStorage.getItem(STORAGE_TIPS)
    if (rawTips) {
      const arr = JSON.parse(rawTips)
      if (Array.isArray(arr)) {
        for (const t of arr) {
          if (typeof t === "string") seenTips.add(t)
        }
      }
    }
  } catch {
    // ignore
  }

  return { starsByLevel, secretStars, seenTips }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_STARS, JSON.stringify(progress.starsByLevel))
    localStorage.setItem(STORAGE_SECRETS, JSON.stringify(progress.secretStars))
    localStorage.setItem(STORAGE_TIPS, JSON.stringify(Array.from(progress.seenTips)))
  } catch {
    // ignore
  }
}

export function hasSeenWelcome(): boolean {
  try {
    if (localStorage.getItem(STORAGE_WELCOMED) === "1") return true
    const raw = localStorage.getItem(STORAGE_STARS)
    if (raw && raw !== "{}") return true
    const snapRaw = localStorage.getItem("orbit_flows_save_v1")
    if (snapRaw) {
      const snap = JSON.parse(snapRaw)
      if (snap && (snap.welcomed === true || (snap.starsByLevel && Object.keys(snap.starsByLevel).length > 0))) {
        return true
      }
    }
  } catch {
    // ignore
  }
  return false
}

export function markWelcomeSeen(): void {
  try {
    localStorage.setItem(STORAGE_WELCOMED, "1")
  } catch {
    // ignore
  }
}
