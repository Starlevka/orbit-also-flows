// Welcome modal with Liquid Glass styling and smooth transitions

import type { Strings } from "../../core/i18n"
import type { OrbitalSimulation } from "../../sim/simulation"
import {
  GLASS_BORDER,
  GOLD_ACCENT,
  MODAL_TRANSITION,
  glassSurface,
  type TextFactory,
} from "../theme"

export interface WelcomeModalHandle {
  widget: UIModal
  card: UIColumn
  syncLang: (str: Strings) => void
}

export function createWelcomeModal(
  sim: OrbitalSimulation,
  mkText: TextFactory,
  closeAllModals: () => void,
): WelcomeModalHandle {
  const welcomeKicker = mkText("✦ ORBIT ALSO FLOWS", {
    color: GOLD_ACCENT,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 2,
  })
  const welcomeTitle = mkText("Музыка живых орбит", {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "700",
    marginTop: 5,
    textAlign: "center",
  })
  const welcomeBody = mkText(
    "",
    {
      color: "#b9cdef",
      fontSize: 13,
      lineHeight: 19,
      marginTop: 8,
      marginBottom: 16,
      textAlign: "center",
    },
    true,
  )

  const startPuzzleLbl = mkText("Начать путь", {
    color: "#061026",
    fontSize: 15,
    fontWeight: "700",
  })
  const startPuzzleBtn = UIButton(startPuzzleLbl)
    .style({
      width: "100%",
      paddingVertical: 12,
      borderRadius: 15,
      backgroundColor: "#6be5ff",
      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 8px 20px rgba(70, 200, 255, 0.28)",
      alignItems: "center",
      justifyContent: "center",
      $hovered: { backgroundColor: "#85ebff", duration: 140, easing: "outCubic" },
      $pressed: {
        backgroundColor: "#a2f1ff",
        transform: "scale(0.97)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-start")
    .onClick(() => {
      sim.markWelcomed()
      void sim.audio.init()
      closeAllModals()
      sim.loadLevel(sim.maxUnlockedLevelIndex, false)
      device.vibrate("medium")
      sim.audio.playBell(4, [0, 0, 0], 0.48)
    })

  const startSandboxLbl = mkText("Песочница", {
    color: "#dbeaff",
    fontSize: 14,
    fontWeight: "600",
  })
  const startSandboxBtn = UIButton(startSandboxLbl)
    .style({
      width: "100%",
      paddingVertical: 10,
      borderRadius: 15,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      borderWidth: 1,
      borderColor: GLASS_BORDER,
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
    .named("btn-start-sandbox")
    .onClick(() => {
      sim.markWelcomed()
      void sim.audio.init()
      closeAllModals()
      sim.loadSandboxPreset(0)
      device.vibrate("light")
    })

  const card = UIColumn(
    welcomeKicker,
    welcomeTitle,
    welcomeBody,
    UIColumn(startPuzzleBtn, startSandboxBtn).style({ width: "100%", gap: 8 }),
  ).style({
    ...glassSurface("card"),
    width: "100%",
    maxWidth: 332,
    borderRadius: 24,
    padding: 20,
    alignItems: "center",
  })

  const widget = UIModal(card)
    .style({
      left: 20,
      right: 20,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(3, 6, 20, 0.42)",
    })
    .transition(MODAL_TRANSITION)
    .dismissible(false)
    .named("welcome-card")

  const syncLang = (str: Strings) => {
    welcomeTitle.text = str.tagline
    welcomeBody.text = str.welcomeBody
    startPuzzleLbl.text = str.playLevels
    startSandboxLbl.text = str.openSandbox
  }

  return { widget, card, syncLang }
}
