// Welcome modal

import type { Strings } from "../../core/i18n"
import { hasSeenWelcome, markWelcomeSeen } from "../../core/progress"
import type { OrbitalSimulation } from "../../sim/simulation"
import { GLASS_BORDER, GOLD_ACCENT, type TextFactory } from "../theme"

export interface WelcomeModalHandle {
  widget: UIWidget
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
      alignItems: "center",
      justifyContent: "center",
      $pressed: { backgroundColor: "#9ef0ff" },
    })
    .named("btn-start")
    .onClick(() => {
      markWelcomeSeen()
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
      $pressed: { backgroundColor: "rgba(255, 255, 255, 0.18)" },
    })
    .named("btn-start-sandbox")
    .onClick(() => {
      markWelcomeSeen()
      void sim.audio.init()
      closeAllModals()
      sim.loadSandboxPreset(0)
      device.vibrate("light")
    })

  const skipWelcome = hasSeenWelcome()
  const widget = UIWidget(
    UIColumn(
      welcomeKicker,
      welcomeTitle,
      welcomeBody,
      UIColumn(startPuzzleBtn, startSandboxBtn).style({ width: "100%", gap: 8 }),
    ).style({
      width: "100%",
      maxWidth: 332,
      backgroundColor: "rgba(9, 13, 32, 0.94)",
      borderWidth: 1,
      borderColor: "rgba(140, 195, 255, 0.34)",
      borderRadius: 24,
      padding: 20,
      alignItems: "center",
      boxShadow: "0 18px 48px rgba(0, 0, 0, 0.65)",
    }),
  )
    .style({
      display: skipWelcome ? "none" : "flex",
      left: 20,
      right: 20,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(3, 5, 16, 0.35)",
    })
    .named("welcome-card")

  const syncLang = (str: Strings) => {
    welcomeTitle.text = str.tagline
    welcomeBody.text = str.welcomeBody
    startPuzzleLbl.text = str.playLevels
    startSandboxLbl.text = str.openSandbox
  }

  return { widget, syncLang }
}
