// Gameplay achievements (separate from hidden secret levels)

import type { Lang } from "./i18n"

export type AchievementId =
  | "first_note"
  | "one_shot"
  | "triple_hit"
  | "shield_bounce_10"
  | "portal_jump_10"
  | "harmonic_combo"
  | "star_collector"
  | "deep_space"
  | "perfect_ear"
  | "endless_flow"

export interface AchievementDef {
  id: AchievementId
  ruTitle: string
  ruDesc: string
  enTitle: string
  enDesc: string
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first_note",
    ruTitle: "Первый отклик",
    ruDesc: "Зажги первый кристалл",
    enTitle: "First Echo",
    enDesc: "Light your first crystal",
  },
  {
    id: "one_shot",
    ruTitle: "Одним броском",
    ruDesc: "Пройди уровень за один запуск",
    enTitle: "One Shot",
    enDesc: "Clear a level in a single launch",
  },
  {
    id: "triple_hit",
    ruTitle: "Тройной резонанс",
    ruDesc: "Зажги 3 кристалла одной планетой",
    enTitle: "Triple Resonance",
    enDesc: "Light 3 crystals with one planet",
  },
  {
    id: "shield_bounce_10",
    ruTitle: "Звонкий рикошет",
    ruDesc: "Соверши 10 отскоков от щитов",
    enTitle: "Bright Ricochet",
    enDesc: "Bounce off shields 10 times",
  },
  {
    id: "portal_jump_10",
    ruTitle: "Сквозь пространство",
    ruDesc: "Пройди через порталы 10 раз",
    enTitle: "Space Jumper",
    enDesc: "Pass through portals 10 times",
  },
  {
    id: "harmonic_combo",
    ruTitle: "Живой поток",
    ruDesc: "Собери серию из 8 нот подряд",
    enTitle: "Living Flow",
    enDesc: "Chain 8 notes in a row",
  },
  {
    id: "star_collector",
    ruTitle: "Ловец звёзд",
    ruDesc: "Собери 30 звёзд в кампании",
    enTitle: "Star Collector",
    enDesc: "Collect 30 stars across levels",
  },
  {
    id: "deep_space",
    ruTitle: "Большой космос",
    ruDesc: "Доберись до расширенного поля на 29 уровне",
    enTitle: "Deep Space",
    enDesc: "Reach the expanded field on level 29",
  },
  {
    id: "perfect_ear",
    ruTitle: "Чистый слух",
    ruDesc: "Пройди 10 уровней на 3 звезды",
    enTitle: "Perfect Ear",
    enDesc: "Earn 3 stars on 10 levels",
  },
  {
    id: "endless_flow",
    ruTitle: "Мастер орбит",
    ruDesc: "Пройди все 49 уровней",
    enTitle: "Orbit Master",
    enDesc: "Complete all 49 levels",
  },
]

const STORAGE_ACH = "orbit_flows_ach_v4"
const STORAGE_ACH_LEGACY = "orbit_flows_ach_v3"
const STORAGE_SECRETS_UNLOCKED = "orbit_flows_sec_unlock_v2"
const STORAGE_STATS = "orbit_flows_stats_v1"

const VALID_ACH_IDS = new Set<string>(ACHIEVEMENTS.map((a) => a.id))

export interface LifetimeStats {
  shieldBounces: number
  portalJumps: number
}

export class AchievementTracker {
  private unlocked = new Set<AchievementId>()
  private unlockedSecrets = new Set<number>()
  private stats: LifetimeStats = { shieldBounces: 0, portalJumps: 0 }
  private onDirty: (() => void) | null = null

  constructor() {
    this.load()
  }

  setChangeHandler(cb: () => void): void {
    this.onDirty = cb
  }

  private load(): void {
    try {
      for (const key of [STORAGE_ACH, STORAGE_ACH_LEGACY]) {
        const raw = localStorage.getItem(key)
        if (!raw) continue
        const arr = JSON.parse(raw)
        if (Array.isArray(arr)) {
          for (const id of arr) {
            if (typeof id === "string" && VALID_ACH_IDS.has(id)) {
              this.unlocked.add(id as AchievementId)
            }
          }
        }
      }
      const rawSec = localStorage.getItem(STORAGE_SECRETS_UNLOCKED)
      if (rawSec) {
        const arr = JSON.parse(rawSec)
        if (Array.isArray(arr)) {
          for (const idx of arr) {
            if (Number.isInteger(idx) && idx >= 0 && idx < 5) this.unlockedSecrets.add(idx)
          }
        }
      }
      const rawStats = localStorage.getItem(STORAGE_STATS)
      if (rawStats) {
        const obj = JSON.parse(rawStats)
        if (obj && typeof obj === "object") {
          if (typeof obj.shieldBounces === "number") this.stats.shieldBounces = obj.shieldBounces
          if (typeof obj.portalJumps === "number") this.stats.portalJumps = obj.portalJumps
        }
      }
    } catch {
      // ignore
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_ACH, JSON.stringify(Array.from(this.unlocked)))
      localStorage.setItem(STORAGE_SECRETS_UNLOCKED, JSON.stringify(Array.from(this.unlockedSecrets)))
      localStorage.setItem(STORAGE_STATS, JSON.stringify(this.stats))
    } catch {
      // ignore
    }
    this.onDirty?.()
  }

  hydrate(data: {
    achievements: string[]
    unlockedSecrets: number[]
    stats: LifetimeStats
  }): boolean {
    let changed = false
    for (const id of data.achievements) {
      if (VALID_ACH_IDS.has(id) && !this.unlocked.has(id as AchievementId)) {
        this.unlocked.add(id as AchievementId)
        changed = true
      }
    }
    for (const idx of data.unlockedSecrets) {
      if (Number.isInteger(idx) && idx >= 0 && idx < 5 && !this.unlockedSecrets.has(idx)) {
        this.unlockedSecrets.add(idx)
        changed = true
      }
    }
    if (data.stats.shieldBounces > this.stats.shieldBounces) {
      this.stats.shieldBounces = data.stats.shieldBounces
      changed = true
    }
    if (data.stats.portalJumps > this.stats.portalJumps) {
      this.stats.portalJumps = data.stats.portalJumps
      changed = true
    }
    if (changed) {
      try {
        localStorage.setItem(STORAGE_ACH, JSON.stringify(Array.from(this.unlocked)))
        localStorage.setItem(
          STORAGE_SECRETS_UNLOCKED,
          JSON.stringify(Array.from(this.unlockedSecrets)),
        )
        localStorage.setItem(STORAGE_STATS, JSON.stringify(this.stats))
      } catch {
        // ignore
      }
    }
    return changed
  }

  exportState(): {
    achievements: AchievementId[]
    unlockedSecrets: number[]
    stats: LifetimeStats
  } {
    return {
      achievements: Array.from(this.unlocked),
      unlockedSecrets: Array.from(this.unlockedSecrets),
      stats: { ...this.stats },
    }
  }

  grantSilent(id: AchievementId): boolean {
    if (!VALID_ACH_IDS.has(id) || this.unlocked.has(id)) return false
    this.unlocked.add(id)
    this.save()
    return true
  }

  getStats(): LifetimeStats {
    return { ...this.stats }
  }

  isUnlocked(id: AchievementId): boolean {
    return this.unlocked.has(id)
  }

  unlock(id: AchievementId): AchievementDef | null {
    if (this.unlocked.has(id)) return null
    const def = ACHIEVEMENTS.find((a) => a.id === id)
    if (!def) return null
    this.unlocked.add(id)
    this.save()
    return def
  }

  isSecretUnlocked(secretIndex: number): boolean {
    return this.unlockedSecrets.has(secretIndex)
  }

  unlockSecret(secretIndex: number): boolean {
    if (secretIndex < 0 || secretIndex > 4 || this.unlockedSecrets.has(secretIndex)) return false
    this.unlockedSecrets.add(secretIndex)
    this.save()
    return true
  }

  recordShieldBounce(): number {
    this.stats.shieldBounces++
    this.onDirty?.()
    return this.stats.shieldBounces
  }

  recordPortalJump(): number {
    this.stats.portalJumps++
    this.onDirty?.()
    return this.stats.portalJumps
  }

  getAllUnlocked(): AchievementId[] {
    return Array.from(this.unlocked)
  }

  getTitle(def: AchievementDef, lang: Lang): string {
    return lang === "en" ? def.enTitle : def.ruTitle
  }

  getDesc(def: AchievementDef, lang: Lang): string {
    return lang === "en" ? def.enDesc : def.ruDesc
  }
}
