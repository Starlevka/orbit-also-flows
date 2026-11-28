// 7x7 Orbit Map (sequential unlock) and 5-pointed secret star with Liquid Glass

import { DICT, type Strings } from "../../core/i18n"
import type { OrbitalSimulation, SimState } from "../../sim/simulation"
import {
  ACCENT_ACTIVE,
  GOLD_ACCENT,
  MODAL_TRANSITION,
  VIOLET_SECRET,
  glassSurface,
  makeStarSvg,
  type TextFactory,
} from "../theme"

export interface MapModalHandle {
  widget: UIModal
  card: UIColumn
  scrollBody: UIScrollable
  render: (s: SimState) => void
  syncLang: (str: Strings) => void
}

export function createMapModal(
  sim: OrbitalSimulation,
  mkText: TextFactory,
  closeAllModals: () => void,
): MapModalHandle {
  const mapTitleText = mkText("Карта орбит", {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "700",
  })
  const totalStarsHeader = mkText("★ 0 / 147", {
    color: GOLD_ACCENT,
    fontSize: 12,
    fontWeight: "700",
  })

  const gridCellButtons: UIButton[] = []
  const gridCellTexts: UIText[] = []
  const gridRows: UIRow[] = []

  for (let r = 0; r < 7; r++) {
    const rowBtns: UIButton[] = []
    for (let c = 0; c < 7; c++) {
      const idx = r * 7 + c
      const num = idx + 1
      const txt = mkText(String(num), {
        color: "#dce8ff",
        fontSize: 12,
        fontWeight: "600",
      })
      gridCellTexts.push(txt)

      const btn = UIButton(txt)
        .style({
          flex: 1,
          height: 33,
          borderRadius: 9,
          backgroundColor: "rgba(255, 255, 255, 0.06)",
          borderWidth: 1,
          borderColor: "rgba(155, 198, 255, 0.16)",
          alignItems: "center",
          justifyContent: "center",
          $active: {
            backgroundColor: ACCENT_ACTIVE,
            borderColor: "rgba(185, 228, 255, 0.85)",
            duration: 180,
            easing: "outCubic",
          },
          $done: {
            backgroundColor: "rgba(255, 217, 119, 0.16)",
            borderColor: "rgba(255, 217, 119, 0.48)",
            duration: 180,
            easing: "outCubic",
          },
          $locked: {
            backgroundColor: "rgba(255, 255, 255, 0.025)",
            borderColor: "rgba(130, 175, 255, 0.07)",
          },
          $pressed: {
            backgroundColor: "rgba(95, 160, 255, 0.44)",
            transform: "scale(0.92)",
            duration: 85,
            easing: "outCubic",
          },
        })
        .named(`level-${num}`)
        .onClick(() => {
          if (sim.loadLevel(idx)) closeAllModals()
        })
      gridCellButtons.push(btn)
      rowBtns.push(btn)
    }
    gridRows.push(UIRow(...rowBtns).style({ width: "100%", gap: 4 }))
  }

  const secretStarTitle = mkText("Тайная звезда", {
    color: "#c8b3ff",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 8,
    marginBottom: 4,
  })
  const starLinesDim = UIImage(makeStarSvg(false)).style({
    position: "absolute",
    left: 0,
    top: 0,
    width: 220,
    height: 116,
  })
  const starLinesGold = UIImage(makeStarSvg(true)).style({
    position: "absolute",
    left: 0,
    top: 0,
    width: 220,
    height: 116,
    display: "none",
  })

  const starCoords: Array<{ left: number; top: number }> = [
    { left: 93, top: 0 },
    { left: 26, top: 30 },
    { left: 160, top: 30 },
    { left: 61, top: 80 },
    { left: 125, top: 80 },
  ]

  const secretBtns: UIButton[] = []
  const secretLabels: UIText[] = []
  for (let si = 0; si < 5; si++) {
    const idx = si
    const lbl = mkText("✦", { color: "#8c9fd4", fontSize: 13, fontWeight: "700" })
    secretLabels.push(lbl)
    const btn = UIButton(lbl)
      .style({
        position: "absolute",
        left: starCoords[si].left,
        top: starCoords[si].top,
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: "rgba(255, 255, 255, 0.06)",
        borderWidth: 1,
        borderColor: "rgba(160, 140, 255, 0.28)",
        alignItems: "center",
        justifyContent: "center",
        $unlocked: {
          backgroundColor: VIOLET_SECRET,
          borderColor: "rgba(210, 165, 255, 0.85)",
          duration: 200,
          easing: "outCubic",
        },
        $done: {
          backgroundColor: "rgba(255, 217, 119, 0.28)",
          borderColor: GOLD_ACCENT,
          duration: 200,
          easing: "outCubic",
        },
        $pressed: {
          transform: "scale(0.9)",
          duration: 85,
          easing: "outCubic",
        },
      })
      .named(`secret-${si + 1}`)
      .onClick(() => {
        const st = sim.getState()
        if (!st.unlockedSecrets[idx]) {
          device.vibrate("tick")
          return
        }
        closeAllModals()
        sim.loadSecretLevel(idx)
      })
    secretBtns.push(btn)
  }

  const secretStarBox = UIBox(starLinesDim, starLinesGold, ...secretBtns).style({
    width: 220,
    height: 116,
    alignSelf: "center",
  })

  const endlessBtnLbl = mkText("Бесконечный поток ∞", {
    color: GOLD_ACCENT,
    fontSize: 13,
    fontWeight: "700",
  })
  const endlessBtn = UIButton(endlessBtnLbl)
    .style({
      width: "100%",
      paddingVertical: 9,
      marginTop: 6,
      borderRadius: 12,
      backgroundColor: "rgba(255, 217, 119, 0.14)",
      borderWidth: 1,
      borderColor: "rgba(255, 217, 119, 0.38)",
      alignItems: "center",
      justifyContent: "center",
      $locked: {
        opacity: 0.4,
        backgroundColor: "rgba(255, 255, 255, 0.04)",
        borderColor: "rgba(130, 175, 255, 0.14)",
      },
      $pressed: {
        backgroundColor: "rgba(255, 217, 119, 0.28)",
        transform: "scale(0.97)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-endless")
    .onClick(() => {
      if (sim.startEndless(50)) closeAllModals()
    })

  const closeLevelsLbl = mkText("Закрыть", {
    color: "#c2d6ff",
    fontSize: 13,
    fontWeight: "600",
  })
  const closeLevelsBtn = UIButton(closeLevelsLbl)
    .style({
      width: "100%",
      paddingVertical: 8,
      marginTop: 6,
      borderRadius: 12,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      borderWidth: 1,
      borderColor: "rgba(165, 208, 255, 0.18)",
      alignItems: "center",
      justifyContent: "center",
      $hovered: { backgroundColor: "rgba(255, 255, 255, 0.14)", duration: 140, easing: "outCubic" },
      $pressed: {
        backgroundColor: "rgba(255, 255, 255, 0.22)",
        transform: "scale(0.97)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-close-levels")
    .onClick(() => widget.hide())

  const scrollBody = UIScrollable(
    UIColumn(
      UIColumn(...gridRows).style({ width: "100%", gap: 4 }),
      secretStarTitle,
      secretStarBox,
      endlessBtn,
    ).style({ width: "100%", alignItems: "center" }),
  ).style({
    width: "100%",
    maxHeight: 440,
    showScrollbar: true,
  })

  const card = UIColumn(
    UIRow(mapTitleText, UISpacer(), totalStarsHeader).style({
      width: "100%",
      alignItems: "center",
      marginBottom: 8,
    }),
    scrollBody,
    closeLevelsBtn,
  ).style({
    ...glassSurface("card"),
    width: "100%",
    maxWidth: 356,
    borderRadius: 22,
    padding: 15,
    alignItems: "center",
  })

  const widget = UIModal(card)
    .style({
      left: 14,
      right: 14,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(2, 5, 16, 0.38)",
    })
    .transition(MODAL_TRANSITION)
    .named("levels-modal")

  const render = (s: SimState) => {
    totalStarsHeader.text = `★ ${s.totalStarsEarned} / ${s.maxStarsTotal}`
    for (let i = 0; i < 49; i++) {
      const earned = s.starsByLevel[i] ?? 0
      const locked = i > s.maxUnlockedLevelIndex
      const isCurrent =
        s.mode === "puzzle" && !s.endless && s.secretIndex === null && s.levelIndex === i
      gridCellButtons[i].class.active = isCurrent
      gridCellButtons[i].class.done = !isCurrent && earned > 0
      gridCellButtons[i].class.locked = locked
      gridCellTexts[i].style({
        color: isCurrent
          ? "#ffffff"
          : earned > 0
            ? GOLD_ACCENT
            : locked
              ? "#495674"
              : "#dce8ff",
      })
    }

    endlessBtn.class.locked = !s.endlessUnlocked
    endlessBtnLbl.style({ color: s.endlessUnlocked ? GOLD_ACCENT : "#7c8eb2" })

    const str = DICT[s.lang]
    secretStarTitle.text = s.allSecretsCollected
      ? `★ ${str.secretStarComplete}`
      : str.secretStarTitle
    secretStarTitle.style({ color: s.allSecretsCollected ? GOLD_ACCENT : "#c8b3ff" })
    starLinesDim.style({ display: s.allSecretsCollected ? "none" : "flex" })
    starLinesGold.style({ display: s.allSecretsCollected ? "flex" : "none" })

    for (let si = 0; si < 5; si++) {
      const unlocked = s.unlockedSecrets[si]
      const cleared = (s.secretStars[si] ?? 0) > 0
      secretBtns[si].class.unlocked = unlocked && !cleared
      secretBtns[si].class.done = cleared
      secretLabels[si].text = cleared ? "★" : unlocked ? String(si + 1) : "✦"
      secretLabels[si].style({
        color: cleared ? GOLD_ACCENT : unlocked ? "#ffffff" : "#7084b8",
      })
    }
  }

  const syncLang = (str: Strings) => {
    mapTitleText.text = str.levelsTitle
    endlessBtnLbl.text = str.endlessBtn
    closeLevelsLbl.text = str.close
  }

  return { widget, card, scrollBody, render, syncLang }
}
