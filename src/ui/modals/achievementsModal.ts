// Achievements modal with Liquid Glass card and smooth transitions

import { ACHIEVEMENTS } from "../../core/achievements"
import type { Strings } from "../../core/i18n"
import type { OrbitalSimulation, SimState } from "../../sim/simulation"
import { GOLD_ACCENT, MODAL_TRANSITION, glassSurface, type TextFactory } from "../theme"

export interface AchievementsModalHandle {
  widget: UIModal
  card: UIColumn
  scrollBody: UIScrollable
  render: (s: SimState) => void
  syncLang: (str: Strings) => void
}

export function createAchievementsModal(
  sim: OrbitalSimulation,
  mkText: TextFactory,
): AchievementsModalHandle {
  const achHeading = mkText("Достижения", {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "700",
  })
  const achCounter = mkText("0 / 10", {
    color: GOLD_ACCENT,
    fontSize: 13,
    fontWeight: "700",
  })

  const achRowIcons: UIText[] = []
  const achRowTitles: UIText[] = []
  const achRowDescs: UIText[] = []
  const achRowBoxes: UIBox[] = []

  for (const def of ACHIEVEMENTS) {
    const ic = mkText("○", { color: "#7389b8", fontSize: 15, fontWeight: "700" })
    const ttl = mkText(def.ruTitle, { color: "#eef5ff", fontSize: 13, fontWeight: "600" })
    const dsc = mkText(def.ruDesc, { color: "#9eb4dc", fontSize: 11, marginTop: 2 }, true)
    achRowIcons.push(ic)
    achRowTitles.push(ttl)
    achRowDescs.push(dsc)

    const box = UIBox(
      UIRow(ic, UIColumn(ttl, dsc).style({ flex: 1 })).style({
        width: "100%",
        gap: 10,
        alignItems: "center",
      }),
    ).style({
      width: "100%",
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 13,
      backgroundColor: "rgba(255, 255, 255, 0.05)",
      borderWidth: 1,
      borderColor: "rgba(155, 198, 255, 0.16)",
      $done: {
        backgroundColor: "rgba(255, 217, 119, 0.13)",
        borderColor: "rgba(255, 217, 119, 0.45)",
        duration: 200,
        easing: "outCubic",
      },
    })
    achRowBoxes.push(box)
  }

  const scrollBody = UIScrollable(UIColumn(...achRowBoxes).style({ width: "100%", gap: 7 })).style({
    width: "100%",
    maxHeight: 350,
    showScrollbar: true,
  })

  const closeAchLbl = mkText("Закрыть", { color: "#c2d6ff", fontSize: 13, fontWeight: "600" })
  const closeAchBtn = UIButton(closeAchLbl)
    .style({
      width: "100%",
      paddingVertical: 9,
      marginTop: 8,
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
    .named("btn-close-achievements")
    .onClick(() => widget.hide())

  const card = UIColumn(
    UIRow(achHeading, UISpacer(), achCounter).style({
      width: "100%",
      alignItems: "center",
      marginBottom: 8,
    }),
    scrollBody,
    closeAchBtn,
  ).style({
    ...glassSurface("card"),
    width: "100%",
    maxWidth: 356,
    borderRadius: 22,
    padding: 16,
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
    .named("achievements-modal")

  const render = (s: SimState) => {
    achCounter.text = `${s.unlockedAchievements.length} / ${ACHIEVEMENTS.length}`
    for (let i = 0; i < ACHIEVEMENTS.length; i++) {
      const def = ACHIEVEMENTS[i]
      const done = s.unlockedAchievements.includes(def.id)
      achRowIcons[i].text = done ? "★" : "○"
      achRowIcons[i].style({ color: done ? GOLD_ACCENT : "#7389b8" })
      achRowTitles[i].text = sim.achievements.getTitle(def, s.lang)
      achRowDescs[i].text = sim.achievements.getDesc(def, s.lang)
      achRowBoxes[i].class.done = done
    }
  }

  const syncLang = (str: Strings) => {
    achHeading.text = str.achievementsTitle
    closeAchLbl.text = str.close
  }

  return { widget, card, scrollBody, render, syncLang }
}
