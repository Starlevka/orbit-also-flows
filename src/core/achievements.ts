// Achievements and secret star triggers (levels 4, 11, 27, 30, 45)

import type { Lang } from "./i18n"

export type AchievementId =
  | "first_note"
  | "secret_4"
  | "secret_11"
  | "secret_27"
  | "secret_30"
  | "secret_45"
  | "star_complete"
  | "deep_space"
  | "perfect_ear"
  | "endless_flow"

export interface AchievementDef {
  id: AchievementId
  ruTitle: string
  ruDesc: string
  enTitle: string
  enDesc: string
  /** 0..4 index of the secret star level unlocked by this achievement. */
  secretIndex?: number
  /** Host level number (4, 11, 27, 30, 45) where the secret action lives. */
  hostLevelNumber?: number
}

export const SECRET_HOST_LEVELS = [4, 11, 27, 30, 45] as const

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first_note",
    ruTitle: "Первый отклик",
    ruDesc: "Зажги первый кристалл",
    enTitle: "First Echo",
    enDesc: "Light your first crystal",
  },
  {
    id: "secret_4",
    ruTitle: "Солнечный дайвер",
    ruDesc: "На уровне 4 отправь две планеты прямо в звезду",
    enTitle: "Sun Diver",
    enDesc: "On level 4 dive two planets straight into the star",
    secretIndex: 0,
    hostLevelNumber: 4,
  },
  {
    id: "secret_11",
    ruTitle: "Двойное дыхание",
    ruDesc: "На уровне 11 столкни две планеты в полёте",
    enTitle: "Twin Breath",
    enDesc: "On level 11 let two planets meet mid-flight",
    secretIndex: 1,
    hostLevelNumber: 11,
  },
  {
    id: "secret_27",
    ruTitle: "Архитектор орбит",
    ruDesc: "На уровне 27 поставь магнит и щит вместе",
    enTitle: "Orbit Maker",
    enDesc: "On level 27 place both a well and a shield",
    secretIndex: 2,
    hostLevelNumber: 27,
  },
  {
    id: "secret_30",
    ruTitle: "Живая мелодия",
    ruDesc: "На уровне 30 собери серию из 4 нот подряд",
    enTitle: "Living Melody",
    enDesc: "On level 30 chain 4 notes in one flow",
    secretIndex: 3,
    hostLevelNumber: 30,
  },
  {
    id: "secret_45",
    ruTitle: "Сквозь зеркало",
    ruDesc: "На уровне 45 пройди через портал и отскочи от щита",
    enTitle: "Through the Mirror",
    enDesc: "On level 45 pass a portal and bounce off a shield",
    secretIndex: 4,
    hostLevelNumber: 45,
  },
  {
    id: "star_complete",
    ruTitle: "Тайная звезда",
    ruDesc: "Открой и пройди все 5 секретных уровней",
    enTitle: "Hidden Star",
    enDesc: "Unlock and clear all 5 secret levels",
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
    ruDesc: "Собери 3 звезды на десяти уровнях",
    enTitle: "Perfect Ear",
    enDesc: "Earn 3 stars on ten levels",
  },
  {
    id: "endless_flow",
    ruTitle: "Поток вечности",
    ruDesc: "Заверши все 49 уровней",
    enTitle: "Endless Flow",
    enDesc: "Complete all 49 levels",
  },
]

const STORAGE_ACH = "orbit_flows_ach_v2"

export class AchievementTracker {
  private unlocked = new Set<AchievementId>()

  constructor() {
    this.load()
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_ACH)
      if (!raw) return
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) {
        for (const id of arr) {
          if (typeof id === "string") this.unlocked.add(id as AchievementId)
        }
      }
    } catch {
      // ignore
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_ACH, JSON.stringify(Array.from(this.unlocked)))
    } catch {
      // ignore
    }
  }

  has(id: AchievementId): boolean {
    return this.unlocked.has(id)
  }

  unlock(id: AchievementId): AchievementDef | null {
    if (this.unlocked.has(id)) return null
    this.unlocked.add(id)
    this.save()
    return ACHIEVEMENTS.find((a) => a.id === id) ?? null
  }

  isSecretUnlocked(secretIdx: number): boolean {
    const def = ACHIEVEMENTS.find((a) => a.secretIndex === secretIdx)
    if (!def) return false
    return this.unlocked.has(def.id)
  }

  getAllUnlocked(): AchievementId[] {
    return Array.from(this.unlocked)
  }

  getTitle(def: AchievementDef, lang: Lang): string {
    return lang === "ru" ? def.ruTitle : def.enTitle
  }

  getDesc(def: AchievementDef, lang: Lang): string {
    return lang === "ru" ? def.ruDesc : def.enDesc
  }
}
