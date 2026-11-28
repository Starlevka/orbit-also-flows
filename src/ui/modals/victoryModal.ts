// Level complete modal with staggered star animation and Liquid Glass card

import { formatLaunches, type Strings } from "../../core/i18n"
import type { OrbitalSimulation, SimState } from "../../sim/simulation"
import {
  GOLD_ACCENT,
  MODAL_TRANSITION,
  STAR_UNEARNED,
  glassSurface,
  type TextFactory,
} from "../theme"

export interface VictoryModalHandle {
  widget: UIModal
  card: UIColumn
  syncLang: (str: Strings) => void
  syncState: (s: SimState, str: Strings) => void
}

export function createVictoryModal(
  sim: OrbitalSimulation,
  mkText: TextFactory,
  closeAllModals: () => void,
  openExclusiveModal: (target: UIWidget) => void,
): VictoryModalHandle {
  const victoryKicker = mkText("", {
    color: GOLD_ACCENT,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.8,
  })
  const victoryTitle = mkText("", {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "700",
    marginTop: 4,
    textAlign: "center",
  })

  const vStarNodes: UIText[] = [
    mkText("★", { color: GOLD_ACCENT, fontSize: 48, fontWeight: "700" }),
    mkText("★", { color: GOLD_ACCENT, fontSize: 48, fontWeight: "700" }),
    mkText("★", { color: STAR_UNEARNED, fontSize: 48, fontWeight: "700" }),
  ]
  const victoryStarsRow = UIRow(...vStarNodes).style({
    gap: 12,
    marginTop: 10,
    marginBottom: 4,
    alignItems: "center",
    justifyContent: "center",
  })

  const victorySub = mkText("", {
    color: "#9db8e6",
    fontSize: 13,
    marginTop: 2,
    marginBottom: 14,
  })

  const nextLevelLabel = mkText("", {
    color: "#081226",
    fontSize: 15,
    fontWeight: "700",
  })
  const nextLevelBtn = UIButton(nextLevelLabel)
    .style({
      width: "100%",
      paddingVertical: 12,
      borderRadius: 15,
      backgroundColor: GOLD_ACCENT,
      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 8px 20px rgba(255, 217, 119, 0.25)",
      alignItems: "center",
      justifyContent: "center",
      $hovered: { backgroundColor: "#ffe291", duration: 140, easing: "outCubic" },
      $pressed: {
        backgroundColor: "#ffebad",
        transform: "scale(0.97)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-next-level")
    .onClick(() => {
      closeAllModals()
      sim.nextLevel()
    })

  const replayMelodyLbl = mkText("", { color: "#9ce2ff", fontSize: 12, fontWeight: "600" })
  const replayMelodyBtn = UIButton(
    UIRow(
      UIImage(assetIcon("lucide:music", { color: "#9ce2ff" })).style({ width: 13, height: 13 }),
      replayMelodyLbl,
    ).style({ gap: 5, alignItems: "center" }),
  )
    .style({
      flex: 1,
      paddingVertical: 10,
      paddingHorizontal: 10,
      borderRadius: 14,
      backgroundColor: "rgba(95, 185, 255, 0.14)",
      borderWidth: 1,
      borderColor: "rgba(120, 200, 255, 0.34)",
      alignItems: "center",
      justifyContent: "center",
      $hovered: { backgroundColor: "rgba(95, 185, 255, 0.22)", duration: 140, easing: "outCubic" },
      $pressed: {
        backgroundColor: "rgba(95, 185, 255, 0.3)",
        transform: "scale(0.96)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-replay-melody")
    .onClick(() => {
      closeAllModals()
      sim.replayRecordedPattern(() => {
        openExclusiveModal(widget)
      })
    })

  const replayLevelLbl = mkText("", { color: "#d6e6ff", fontSize: 13, fontWeight: "600" })
  const replayLevelBtn = UIButton(replayLevelLbl)
    .style({
      flex: 1,
      paddingVertical: 10,
      borderRadius: 14,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      borderWidth: 1,
      borderColor: "rgba(165, 208, 255, 0.2)",
      alignItems: "center",
      justifyContent: "center",
      $hovered: { backgroundColor: "rgba(255, 255, 255, 0.14)", duration: 140, easing: "outCubic" },
      $pressed: {
        backgroundColor: "rgba(255, 255, 255, 0.22)",
        transform: "scale(0.96)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-replay-level")
    .onClick(() => {
      closeAllModals()
      sim.resetCurrent()
    })

  const card = UIColumn(
    victoryKicker,
    victoryTitle,
    victoryStarsRow,
    victorySub,
    UIColumn(
      nextLevelBtn,
      UIRow(replayMelodyBtn, replayLevelBtn).style({ width: "100%", gap: 8 }),
    ).style({ width: "100%", gap: 8 }),
  ).style({
    ...glassSurface("gold"),
    width: "100%",
    maxWidth: 334,
    borderRadius: 24,
    padding: 22,
    alignItems: "center",
  })

  const widget = UIModal(card)
    .style({
      left: 20,
      right: 20,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(3, 6, 20, 0.34)",
    })
    .transition(MODAL_TRANSITION)
    .dismissible(false)
    .named("victory-card")

  let lastVictoryShown = false

  const syncLang = (str: Strings) => {
    replayMelodyLbl.text = str.replayMelodyBtn
    replayLevelLbl.text = str.replayLevel
  }

  const syncState = (s: SimState, str: Strings) => {
    if (s.victoryVisible && !lastVictoryShown) {
      lastVictoryShown = true
      for (let i = 0; i < 3; i++) {
        const earned = i < s.lastEarnedStars
        vStarNodes[i].style({ color: earned ? GOLD_ACCENT : STAR_UNEARNED })
      }
      if (s.campaignFinale) {
        victoryKicker.text = `✦ ${str.finaleKicker}`
        victoryTitle.text = str.finaleTitle
        victorySub.text = `★ ${s.totalStarsEarned} / ${s.maxStarsTotal}`
        nextLevelLabel.text = `${str.startEndless} ∞`
      } else if (s.secretIndex !== null) {
        victoryKicker.text = `★ ${str.secretDoneKicker}`
        victoryTitle.text = str.levelDoneTitle
        victorySub.text = formatLaunches(s.launchesUsed, s.lang)
        nextLevelLabel.text = str.nextLevel
      } else {
        victoryKicker.text = s.endless ? `✦ ${str.endlessKicker}` : `✦ ${str.levelDoneKicker}`
        victoryTitle.text = str.levelDoneTitle
        victorySub.text = formatLaunches(s.launchesUsed, s.lang)
        nextLevelLabel.text = str.nextLevel
      }
      openExclusiveModal(widget)
      for (let i = 0; i < 3; i++) {
        const earned = i < s.lastEarnedStars
        vStarNodes[i].animateFrom({
          opacity: 0,
          transform: earned ? "scale(0.38) translateY(12px)" : "scale(0.76)",
          duration: earned ? 320 : 210,
          delay: 90 + i * 110,
          easing: earned ? "outBack" : "outCubic",
        })
      }
    } else if (!s.victoryVisible) {
      lastVictoryShown = false
      if (widget.isShown) widget.hide()
    }
  }

  return { widget, card, syncLang, syncState }
}
