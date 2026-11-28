// Интерфейс HUD, модальные окна, карта орбит и настройки

import { ACHIEVEMENTS, SECRET_HOST_LEVELS } from "./achievements"
import { DICT, formatLaunches } from "./i18n"
import type { OrbitalSimulation, SimState, SpeedMode, ToolMode } from "./simulation"

const GLASS_BG = "rgba(10, 15, 36, 0.78)"
const GLASS_BORDER = "rgba(130, 175, 255, 0.26)"
const ACCENT_ACTIVE = "rgba(72, 148, 255, 0.88)"
const GOLD_ACCENT = "#ffd977"
const STAR_UNEARNED = "#485574"
const VIOLET_SECRET = "rgba(165, 96, 255, 0.34)"

function makeStarSvg(complete: boolean): SvgSource {
  const stroke = complete ? "#ffd977" : "#6e86c9"
  const opacity = complete ? "0.92" : "0.42"
  return SvgSource(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 116">` +
      `<polygon points="110,16 142,96 42,46 178,46 78,96" fill="none" stroke="${stroke}" stroke-width="2" stroke-opacity="${opacity}" stroke-linejoin="round"/>` +
      `</svg>`,
  )
}

function makeIconBtn(
  name: string,
  iconSource: SvgSource,
  onPress: () => void,
): { btn: UIButton; icon: UIImage } {
  const icon = UIImage(iconSource).style({ width: 16, height: 16 })
  const btn = UIButton(icon)
    .style({
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: GLASS_BG,
      backdropBlur: 18,
      borderWidth: 1,
      borderColor: GLASS_BORDER,
      alignItems: "center",
      justifyContent: "center",
      pointerEvents: "all",
      $pressed: { backgroundColor: "rgba(90, 150, 255, 0.45)" },
      $active: {
        backgroundColor: ACCENT_ACTIVE,
        borderColor: "rgba(180, 220, 255, 0.7)",
      },
    })
    .named(name)
    .onClick(onPress)
  return { btn, icon }
}

export function createHud(sim: OrbitalSimulation): UIWidget[] {
  const scaledTexts: Array<{ node: UIText; size: number; lh?: number }> = []
  const mkText = (text: string, style: UITextStyle, multiline = false): UIText => {
    const baseSize = typeof style.fontSize === "number" ? style.fontSize : 12
    const baseLh = typeof style.lineHeight === "number" ? style.lineHeight : undefined
    const node = UIText(text).style(
      multiline
        ? style
        : { textWrap: "nowrap", lineClamp: 1, textOverflow: "ellipsis", ...style },
    )
    scaledTexts.push({ node, size: baseSize, lh: baseLh })
    return node
  }

  // Не даём двум модальным окнам открыться одновременно
  const allModals: UIWidget[] = []
  const closeAllModals = (except?: UIWidget) => {
    for (const m of allModals) {
      if (m !== except && m.isShown) m.hide()
    }
    if (except && bannerWidget.isShown) {
      bannerWidget.hide()
    }
  }
  const openExclusiveModal = (target: UIWidget) => {
    closeAllModals(target)
    target.show()
  }
  const isAnyModalOpen = () => allModals.some((m) => m.isShown)

  // Верхняя панель
  const modePuzzleText = mkText("Уровни", {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  })
  const modePuzzleBtn = UIButton(modePuzzleText)
    .style({
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 14,
      backgroundColor: "transparent",
      pointerEvents: "all",
      $active: { backgroundColor: ACCENT_ACTIVE },
      $pressed: { backgroundColor: "rgba(110, 170, 255, 0.45)" },
    })
    .named("mode-puzzle")
    .onClick(() => {
      closeAllModals()
      sim.setMode("puzzle")
    })

  const modeSandboxText = mkText("Песочница", {
    color: "#bfd4ff",
    fontSize: 12,
    fontWeight: "600",
  })
  const modeSandboxBtn = UIButton(modeSandboxText)
    .style({
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 14,
      backgroundColor: "transparent",
      pointerEvents: "all",
      $active: { backgroundColor: ACCENT_ACTIVE },
      $pressed: { backgroundColor: "rgba(110, 170, 255, 0.45)" },
    })
    .named("mode-sandbox")
    .onClick(() => {
      closeAllModals()
      sim.setMode("sandbox")
    })

  const modeSwitch = UIRow(modePuzzleBtn, modeSandboxBtn).style({
    backgroundColor: "rgba(11, 16, 38, 0.84)",
    backdropBlur: 18,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    borderRadius: 18,
    padding: 3,
    gap: 2,
    pointerEvents: "all",
  })

  const timeLabel = mkText("1×", {
    color: "#eef5ff",
    fontSize: 12,
    fontWeight: "700",
  })
  const timeBtn = UIButton(timeLabel)
    .style({
      height: 34,
      minWidth: 36,
      paddingHorizontal: 8,
      borderRadius: 17,
      backgroundColor: GLASS_BG,
      backdropBlur: 18,
      borderWidth: 1,
      borderColor: GLASS_BORDER,
      alignItems: "center",
      justifyContent: "center",
      pointerEvents: "all",
      $active: {
        backgroundColor: "rgba(255, 217, 119, 0.25)",
        borderColor: "rgba(255, 217, 119, 0.65)",
      },
      $pressed: { backgroundColor: "rgba(90, 150, 255, 0.45)" },
    })
    .named("btn-time")
    .onClick(() => sim.cycleQuickPauseOrSpeed())

  const gyroCtrl = makeIconBtn("btn-gyro", assetIcon("lucide:compass", { color: "#e6f0ff" }), () => {
    void sim.toggleGyro()
  })
  const resetCtrl = makeIconBtn("btn-reset", assetIcon("lucide:rotate-ccw", { color: "#e6f0ff" }), () => {
    closeAllModals()
    sim.resetCurrent()
  })
  const settingsCtrl = makeIconBtn("btn-settings", assetIcon("lucide:settings", { color: "#e6f0ff" }), () =>
    openExclusiveModal(settingsWidget),
  )

  const landTitle = mkText("1  ✦ 0/3", {
    color: "#f4f8ff",
    fontSize: 12,
    fontWeight: "600",
  })
  const landStatusPill = UIButton(landTitle)
    .style({
      display: "none",
      marginLeft: 8,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 15,
      backgroundColor: GLASS_BG,
      borderWidth: 1,
      borderColor: GLASS_BORDER,
      pointerEvents: "all",
    })
    .named("btn-status-land")
    .onClick(() => {
      const st = sim.getState()
      if (st.mode === "puzzle") {
        openLevelsModal(st)
      } else {
        sim.nextScale()
      }
    })

  const topRow = UIRow(
    modeSwitch,
    landStatusPill,
    UISpacer(),
    UIRow(timeBtn, gyroCtrl.btn, resetCtrl.btn, settingsCtrl.btn).style({
      gap: 6,
      pointerEvents: "none",
    }),
  ).style({
    width: "100%",
    alignItems: "center",
    pointerEvents: "none",
  })

  const levelNumLabel = mkText("1", {
    color: "#f4f8ff",
    fontSize: 13,
    fontWeight: "700",
  })
  const progressBadge = mkText("✦ 0/3", {
    color: GOLD_ACCENT,
    fontSize: 12,
    fontWeight: "700",
  })

  const statusPill = UIButton(
    UIRow(levelNumLabel, progressBadge).style({
      gap: 8,
      alignItems: "center",
    }),
  )
    .style({
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 15,
      backgroundColor: GLASS_BG,
      backdropBlur: 18,
      borderWidth: 1,
      borderColor: GLASS_BORDER,
      pointerEvents: "all",
      $pressed: { backgroundColor: "rgba(65, 115, 220, 0.5)" },
    })
    .named("btn-status-pill")
    .onClick(() => {
      const st = sim.getState()
      if (st.mode === "puzzle") {
        openLevelsModal(st)
      } else {
        sim.nextScale()
      }
    })

  const noteTickerText = mkText("♪ Космос", {
    color: "#a8e6ff",
    fontSize: 12,
    fontWeight: "600",
  })
  const noteTickerPill = UIBox(noteTickerText).style({
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 15,
    backgroundColor: "rgba(10, 15, 36, 0.65)",
    borderWidth: 1,
    borderColor: "rgba(130, 195, 255, 0.22)",
    pointerEvents: "none",
  })

  const infoRow = UIRow(statusPill, UISpacer(), noteTickerPill).style({
    width: "100%",
    marginTop: 7,
    alignItems: "center",
    pointerEvents: "none",
  })

  const topCol = UIColumn(topRow, infoRow).style({
    width: "100%",
    marginTop: 6,
    pointerEvents: "none",
  })

  const topHud = UIWidget(topCol)
    .style({
      top: 0,
      left: 0,
      right: 0,
      paddingTop: "safe-top",
      paddingHorizontal: 12,
      pointerEvents: "none",
    })
    .named("hud-top")

  // Всплывающий баннер достижений
  const bannerKicker = mkText("", {
    color: GOLD_ACCENT,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
  })
  const bannerBody = mkText("", {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  })
  const bannerWidget = UIWidget(
    UIColumn(bannerKicker, bannerBody).style({
      paddingHorizontal: 16,
      paddingVertical: 9,
      borderRadius: 16,
      backgroundColor: "rgba(18, 16, 46, 0.92)",
      borderWidth: 1,
      borderColor: "rgba(255, 217, 119, 0.55)",
      alignItems: "center",
      boxShadow: "0 10px 28px rgba(0, 0, 0, 0.55)",
    }),
  )
    .style({
      display: "none",
      top: 96,
      left: 24,
      right: 24,
      alignItems: "center",
      pointerEvents: "none",
    })
    .named("unlock-banner")

  let bannerHideTimer = 0
  sim.onBanner((kicker, body) => {
    if (isAnyModalOpen()) return
    bannerKicker.text = kicker
    bannerBody.text = body
    bannerWidget.show()
    if (bannerHideTimer) clearTimeout(bannerHideTimer)
    bannerHideTimer = setTimeout(() => {
      bannerWidget.hide()
    }, 3000)
  })

  // Нижняя панель инструментов и подсказка
  const chordLabel = mkText("Аккорд", { color: GOLD_ACCENT, fontSize: 12, fontWeight: "700" })
  const chordBtn = UIButton(
    UIRow(
      UIImage(assetIcon("lucide:music", { color: GOLD_ACCENT })).style({ width: 14, height: 14 }),
      chordLabel,
    ).style({ gap: 5, alignItems: "center" }),
  )
    .style({
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 13,
      backgroundColor: "rgba(255, 217, 119, 0.16)",
      borderWidth: 1,
      borderColor: "rgba(255, 217, 119, 0.42)",
      pointerEvents: "all",
      $pressed: { backgroundColor: "rgba(255, 217, 119, 0.34)" },
    })
    .named("btn-chord")
    .onClick(() => sim.launchHarmonicChord())

  const quickScaleText = mkText("♫ Космос", {
    color: "#9ee2ff",
    fontSize: 12,
    fontWeight: "600",
  })
  const quickScaleBtn = UIButton(quickScaleText)
    .style({
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 13,
      backgroundColor: "rgba(75, 165, 255, 0.16)",
      borderWidth: 1,
      borderColor: "rgba(120, 200, 255, 0.36)",
      pointerEvents: "all",
      $pressed: { backgroundColor: "rgba(75, 165, 255, 0.34)" },
    })
    .named("btn-scale")
    .onClick(() => sim.nextScale())

  const sandboxActionsRow = UIRow(chordBtn, quickScaleBtn).style({
    gap: 8,
    marginBottom: 7,
    display: "none",
    alignSelf: "center",
    pointerEvents: "none",
  })

  const tipText = mkText("", {
    color: "#e6f2ff",
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
  }, true)
  const tipPill = UIButton(tipText)
    .style({
      display: "none",
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 14,
      backgroundColor: "rgba(12, 18, 44, 0.84)",
      borderWidth: 1,
      borderColor: "rgba(135, 190, 255, 0.35)",
      marginBottom: 7,
      alignSelf: "center",
      pointerEvents: "all",
    })
    .named("tip-pill")
    .onClick(() => sim.dismissTip())

  const toolButtons: Record<ToolMode, UIButton> = {} as Record<ToolMode, UIButton>
  const toolInnerBoxes: UIColumn[] = []
  const toolLabels: UIText[] = []
  const toolSpecs: Array<{ id: ToolMode; name: string; icon: SvgSource }> = [
    { id: "launch", name: "tool-launch", icon: assetIcon("lucide:sparkles", { color: "#eef5ff" }) },
    { id: "well", name: "tool-well", icon: assetIcon("lucide:orbit", { color: "#eef5ff" }) },
    { id: "repulsor", name: "tool-repulsor", icon: assetIcon("lucide:shield", { color: "#eef5ff" }) },
    { id: "camera", name: "tool-camera", icon: assetIcon("lucide:eye", { color: "#eef5ff" }) },
  ]

  const toolNodes = toolSpecs.map((spec) => {
    const ic = UIImage(spec.icon).style({ width: 16, height: 16 })
    const lbl = mkText("", {
      color: "#eef5ff",
      fontSize: 11,
      fontWeight: "600",
      marginTop: 2,
    })
    toolLabels.push(lbl)
    const box = UIColumn(ic, lbl).style({ alignItems: "center", gap: 2 })
    toolInnerBoxes.push(box)

    const btn = UIButton(box)
      .style({
        flex: 1,
        paddingVertical: 7,
        paddingHorizontal: 5,
        borderRadius: 14,
        backgroundColor: "transparent",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "all",
        $active: { backgroundColor: ACCENT_ACTIVE },
        $pressed: { backgroundColor: "rgba(95, 160, 255, 0.45)" },
      })
      .named(spec.name)
      .onClick(() => sim.setTool(spec.id))
    toolButtons[spec.id] = btn
    return btn
  })

  const actionIcon = UIImage(assetIcon("lucide:grid-3x3", { color: GOLD_ACCENT })).style({
    width: 16,
    height: 16,
  })
  const actionLabel = mkText("Карта", {
    color: GOLD_ACCENT,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
  })
  const actionInner = UIColumn(actionIcon, actionLabel).style({ alignItems: "center", gap: 2 })
  const contextActionBtn = UIButton(actionInner)
    .style({
      flex: 1,
      paddingVertical: 7,
      paddingHorizontal: 5,
      borderRadius: 14,
      backgroundColor: "rgba(255, 217, 119, 0.14)",
      borderWidth: 1,
      borderColor: "rgba(255, 217, 119, 0.35)",
      alignItems: "center",
      justifyContent: "center",
      pointerEvents: "all",
      $pressed: { backgroundColor: "rgba(255, 217, 119, 0.32)" },
    })
    .named("btn-context-action")
    .onClick(() => {
      const st = sim.getState()
      if (st.mode === "puzzle") {
        openLevelsModal(st)
      } else {
        sim.nextSandboxPreset()
      }
    })

  const dockRow = UIRow(...toolNodes, contextActionBtn).style({
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    backgroundColor: GLASS_BG,
    backdropBlur: 20,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    borderRadius: 20,
    padding: 4,
    gap: 4,
    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.48)",
    pointerEvents: "all",
  })

  const bottomCol = UIColumn(sandboxActionsRow, tipPill, dockRow).style({
    width: "100%",
    marginBottom: 8,
    alignItems: "center",
    pointerEvents: "none",
  })

  const bottomHud = UIWidget(bottomCol)
    .style({
      bottom: 0,
      left: 0,
      right: 0,
      paddingBottom: "safe-bottom",
      paddingHorizontal: 12,
      pointerEvents: "none",
    })
    .named("hud-bottom")

  // Стартовое окно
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
  const welcomeBody = mkText("", {
    color: "#b9cdef",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 16,
    textAlign: "center",
  }, true)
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
      closeAllModals()
      sim.loadSandboxPreset(0)
      device.vibrate("light")
    })

  const welcomeWidget = UIWidget(
    UIColumn(
      welcomeKicker,
      welcomeTitle,
      welcomeBody,
      UIColumn(startPuzzleBtn, startSandboxBtn).style({ width: "100%", gap: 8 }),
    ).style({
      width: "100%",
      maxWidth: 332,
      backgroundColor: "rgba(9, 13, 32, 0.88)",
      backdropBlur: 24,
      borderWidth: 1,
      borderColor: "rgba(140, 195, 255, 0.34)",
      borderRadius: 24,
      padding: 20,
      alignItems: "center",
      boxShadow: "0 18px 48px rgba(0, 0, 0, 0.65)",
    }),
  )
    .style({
      left: 20,
      right: 20,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(3, 5, 16, 0.35)",
    })
    .named("welcome-card")

  // Окно завершения уровня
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

  // 3 big individual star glyphs (earned = gold, unearned = muted gray)
  const vStarNodes: UIText[] = [
    mkText("★", { color: GOLD_ACCENT, fontSize: 44, fontWeight: "700" }),
    mkText("★", { color: GOLD_ACCENT, fontSize: 52, fontWeight: "700", marginTop: -8 }),
    mkText("★", { color: STAR_UNEARNED, fontSize: 44, fontWeight: "700" }),
  ]
  const victoryStarsRow = UIRow(...vStarNodes).style({
    gap: 12,
    marginTop: 12,
    marginBottom: 4,
    alignItems: "center",
    justifyContent: "center",
  })

  const victorySub = mkText("", {
    color: "#c7dbff",
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
    textAlign: "center",
  })
  const nextLevelLabel = mkText("", {
    color: "#061026",
    fontSize: 15,
    fontWeight: "700",
  })
  const nextLevelBtn = UIButton(nextLevelLabel)
    .style({
      width: "100%",
      paddingVertical: 12,
      borderRadius: 15,
      backgroundColor: GOLD_ACCENT,
      alignItems: "center",
      justifyContent: "center",
      $pressed: { backgroundColor: "#ffe8a3" },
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
    })
    .named("btn-replay-melody")
    .onClick(() => {
      closeAllModals()
      sim.replayRecordedPattern(() => {
        openExclusiveModal(victoryWidget)
      })
    })

  const replayLevelLbl = mkText("", { color: "#d6e6ff", fontSize: 13, fontWeight: "600" })
  const replayLevelBtn = UIButton(replayLevelLbl)
    .style({
      flex: 1,
      paddingVertical: 10,
      borderRadius: 14,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      alignItems: "center",
      justifyContent: "center",
      $pressed: { backgroundColor: "rgba(255, 255, 255, 0.18)" },
    })
    .named("btn-replay-level")
    .onClick(() => {
      closeAllModals()
      sim.resetCurrent()
    })

  const victoryWidget = UIWidget(
    UIColumn(
      victoryKicker,
      victoryTitle,
      victoryStarsRow,
      victorySub,
      UIColumn(
        nextLevelBtn,
        UIRow(replayMelodyBtn, replayLevelBtn).style({ width: "100%", gap: 8 }),
      ).style({ width: "100%", gap: 8 }),
    ).style({
      width: "100%",
      maxWidth: 334,
      backgroundColor: "rgba(10, 14, 34, 0.94)",
      backdropBlur: 24,
      borderWidth: 1,
      borderColor: "rgba(255, 217, 119, 0.45)",
      borderRadius: 24,
      padding: 22,
      alignItems: "center",
      boxShadow: "0 18px 48px rgba(0, 0, 0, 0.65)",
    }),
  )
    .style({
      display: "none",
      left: 20,
      right: 20,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(3, 5, 16, 0.45)",
    })
    .named("victory-card")

  // Карта орбит 7x7 и звезда секретных уровней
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
          borderColor: "rgba(130, 175, 255, 0.16)",
          alignItems: "center",
          justifyContent: "center",
          $active: {
            backgroundColor: ACCENT_ACTIVE,
            borderColor: "rgba(170, 220, 255, 0.8)",
          },
          $done: {
            backgroundColor: "rgba(255, 217, 119, 0.16)",
            borderColor: "rgba(255, 217, 119, 0.48)",
          },
          $locked: {
            backgroundColor: "rgba(255, 255, 255, 0.025)",
            borderColor: "rgba(130, 175, 255, 0.07)",
          },
          $pressed: { backgroundColor: "rgba(95, 160, 255, 0.4)" },
        })
        .named(`level-${num}`)
        .onClick(() => {
          if (sim.loadLevel(idx)) {
            closeAllModals()
          }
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
        },
        $done: {
          backgroundColor: "rgba(255, 217, 119, 0.28)",
          borderColor: GOLD_ACCENT,
        },
      })
      .named(`secret-${si + 1}`)
      .onClick(() => {
        const st = sim.getState()
        if (!st.unlockedSecrets[idx]) {
          toast(`${DICT[st.lang].secretLockedHint} ${SECRET_HOST_LEVELS[idx]}`)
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
    })
    .named("btn-endless")
    .onClick(() => {
      if (sim.startEndless(50)) {
        closeAllModals()
      }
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
      alignItems: "center",
      justifyContent: "center",
    })
    .named("btn-close-levels")
    .onClick(() => levelsWidget.hide())

  const levelsScrollBody = UIScrollable(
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

  const levelsWidget = UIWidget(
    UIColumn(
      UIRow(mapTitleText, UISpacer(), totalStarsHeader).style({
        width: "100%",
        alignItems: "center",
        marginBottom: 8,
      }),
      levelsScrollBody,
      closeLevelsBtn,
    ).style({
      width: "100%",
      maxWidth: 356,
      backgroundColor: "rgba(9, 13, 32, 0.95)",
      backdropBlur: 24,
      borderWidth: 1,
      borderColor: GLASS_BORDER,
      borderRadius: 22,
      padding: 15,
      alignItems: "center",
    }),
  )
    .style({
      display: "none",
      left: 14,
      right: 14,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(2, 4, 14, 0.62)",
    })
    .named("levels-modal")
    .onOverlayTap(() => levelsWidget.hide())

  const renderMapModal = (s: SimState) => {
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

  const openLevelsModal = (s: SimState) => {
    renderMapModal(s)
    openExclusiveModal(levelsWidget)
  }

  // Настройки и блок "О игре"
  const settingsHeading = mkText("Настройки", {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
  })

  const soundRowLabel = mkText("Звук", { color: "#d8e6ff", fontSize: 14, fontWeight: "600" })
  const soundToggleLbl = mkText("Вкл", { color: "#ffffff", fontSize: 13, fontWeight: "700" })
  const soundToggleBtn = UIButton(soundToggleLbl)
    .style({
      paddingHorizontal: 16,
      paddingVertical: 7,
      borderRadius: 12,
      backgroundColor: "rgba(255, 255, 255, 0.1)",
      $active: { backgroundColor: ACCENT_ACTIVE },
    })
    .named("settings-sound")
    .onClick(() => sim.toggleMute())

  const speedRowLabel = mkText("Скорость", {
    color: "#d8e6ff",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 5,
  })
  const speedModes: SpeedMode[] = ["slow", "normal", "fast", "paused"]
  const speedBtns: Record<SpeedMode, UIButton> = {} as Record<SpeedMode, UIButton>
  const speedLbls: Record<SpeedMode, UIText> = {} as Record<SpeedMode, UIText>
  const speedRowNodes = speedModes.map((sm) => {
    const lbl = mkText("", { color: "#eef5ff", fontSize: 12, fontWeight: "600" })
    speedLbls[sm] = lbl
    const btn = UIButton(lbl)
      .style({
        flex: 1,
        paddingVertical: 7,
        borderRadius: 11,
        backgroundColor: "rgba(255, 255, 255, 0.08)",
        alignItems: "center",
        justifyContent: "center",
        $active: { backgroundColor: ACCENT_ACTIVE },
      })
      .named(`speed-${sm}`)
      .onClick(() => sim.setSpeedMode(sm))
    speedBtns[sm] = btn
    return btn
  })

  const langRowLabel = mkText("Язык", { color: "#d8e6ff", fontSize: 14, fontWeight: "600" })
  const langRuBtn = UIButton(
    mkText("Русский", { color: "#ffffff", fontSize: 12, fontWeight: "600" }),
  )
    .style({
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 11,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      $active: { backgroundColor: ACCENT_ACTIVE },
    })
    .named("lang-ru")
    .onClick(() => sim.setLang("ru"))

  const langEnBtn = UIButton(
    mkText("English", { color: "#ffffff", fontSize: 12, fontWeight: "600" }),
  )
    .style({
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 11,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      $active: { backgroundColor: ACCENT_ACTIVE },
    })
    .named("lang-en")
    .onClick(() => sim.setLang("en"))

  const achBtnLbl = mkText("Достижения", {
    color: GOLD_ACCENT,
    fontSize: 13,
    fontWeight: "700",
  })
  const openAchBtn = UIButton(
    UIRow(
      UIImage(assetIcon("lucide:trophy", { color: GOLD_ACCENT })).style({ width: 15, height: 15 }),
      achBtnLbl,
    ).style({ gap: 7, alignItems: "center" }),
  )
    .style({
      width: "100%",
      paddingVertical: 10,
      marginTop: 8,
      borderRadius: 13,
      backgroundColor: "rgba(255, 217, 119, 0.14)",
      borderWidth: 1,
      borderColor: "rgba(255, 217, 119, 0.36)",
      alignItems: "center",
      justifyContent: "center",
    })
    .named("btn-achievements")
    .onClick(() => {
      renderAchievementsModal(sim.getState())
      openExclusiveModal(achievementsWidget)
    })

  let aboutExpanded = false
  const aboutHeading = mkText("О игре", {
    color: "#dce8ff",
    fontSize: 13,
    fontWeight: "700",
  })
  const aboutChevron = mkText("▾", {
    color: "#98b8f0",
    fontSize: 14,
    fontWeight: "700",
  })
  const aboutBody = mkText("", {
    color: "#aebfe3",
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
  }, true)
  const licenseText = mkText("Лицензия MIT", {
    color: "#85a6dc",
    fontSize: 11,
    marginTop: 5,
  })
  const githubLbl = mkText("Исходный код на GitHub", {
    color: "#9ce2ff",
    fontSize: 12,
    fontWeight: "600",
  })
  const githubBtn = UIButton(
    UIRow(
      UIImage(assetIcon("lucide:github", { color: "#9ce2ff" })).style({ width: 15, height: 15 }),
      githubLbl,
    ).style({ gap: 6, alignItems: "center" }),
  )
    .style({
      width: "100%",
      paddingVertical: 9,
      marginTop: 8,
      borderRadius: 12,
      backgroundColor: "rgba(95, 185, 255, 0.14)",
      borderWidth: 1,
      borderColor: "rgba(120, 200, 255, 0.32)",
      alignItems: "center",
      justifyContent: "center",
    })
    .named("btn-github")
    .onClick(() => openURL("https://github.com/Starlevka/orbit-also-flows"))

  const aboutContent = UIColumn(aboutBody, licenseText, githubBtn).style({
    display: "none",
    width: "100%",
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 13,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(130, 175, 255, 0.16)",
    alignItems: "center",
  })

  let settingsScrollRef: UIScrollable | null = null
  const setAboutExpanded = (open: boolean, animateScroll = true) => {
    aboutExpanded = open
    aboutContent.style({ display: open ? "flex" : "none" })
    aboutChevron.text = open ? "▴" : "▾"
    aboutToggleBtn.class.active = open
    if (!animateScroll) return
    if (open) {
      setTimeout(() => settingsScrollRef?.scrollToEnd(true), 40)
      setTimeout(() => settingsScrollRef?.scrollToEnd(true), 150)
    } else {
      setTimeout(() => settingsScrollRef?.scrollTo(0, true), 40)
    }
  }

  const aboutToggleBtn = UIButton(
    UIRow(
      UIImage(assetIcon("lucide:info", { color: "#98b8f0" })).style({ width: 15, height: 15 }),
      aboutHeading,
      UISpacer(),
      aboutChevron,
    ).style({ width: "100%", gap: 7, alignItems: "center" }),
  )
    .style({
      width: "100%",
      paddingVertical: 9,
      paddingHorizontal: 12,
      marginTop: 8,
      borderRadius: 13,
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      borderWidth: 1,
      borderColor: "rgba(130, 175, 255, 0.2)",
      alignItems: "center",
      justifyContent: "center",
      $active: {
        backgroundColor: "rgba(95, 185, 255, 0.14)",
        borderColor: "rgba(120, 200, 255, 0.4)",
      },
      $pressed: { backgroundColor: "rgba(255, 255, 255, 0.14)" },
    })
    .named("btn-about-toggle")
    .onClick(() => setAboutExpanded(!aboutExpanded, true))

  const closeSettingsLbl = mkText("Закрыть", {
    color: "#c2d6ff",
    fontSize: 13,
    fontWeight: "600",
  })
  const closeSettingsBtn = UIButton(closeSettingsLbl)
    .style({
      width: "100%",
      paddingVertical: 9,
      marginTop: 8,
      borderRadius: 12,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      alignItems: "center",
      justifyContent: "center",
    })
    .named("btn-close-settings")
    .onClick(() => {
      setAboutExpanded(false, false)
      settingsWidget.hide()
    })

  const settingsScroll = UIScrollable(
    UIColumn(
      UIRow(soundRowLabel, UISpacer(), soundToggleBtn).style({
        width: "100%",
        alignItems: "center",
        marginBottom: 10,
      }),
      UIColumn(
        speedRowLabel,
        UIRow(...speedRowNodes).style({ width: "100%", gap: 5 }),
      ).style({ width: "100%", marginBottom: 10 }),
      UIRow(
        langRowLabel,
        UISpacer(),
        UIRow(langRuBtn, langEnBtn).style({ gap: 6 }),
      ).style({ width: "100%", alignItems: "center" }),
      openAchBtn,
      aboutToggleBtn,
      aboutContent,
    ).style({ width: "100%", alignItems: "center", paddingBottom: 4 }),
  ).style({
    width: "100%",
    maxHeight: 360,
    showScrollbar: true,
  })
  settingsScrollRef = settingsScroll

  const settingsWidget = UIWidget(
    UIColumn(settingsHeading, settingsScroll, closeSettingsBtn).style({
      width: "100%",
      maxWidth: 344,
      backgroundColor: "rgba(9, 13, 32, 0.95)",
      backdropBlur: 24,
      borderWidth: 1,
      borderColor: GLASS_BORDER,
      borderRadius: 22,
      padding: 18,
      alignItems: "center",
    }),
  )
    .style({
      display: "none",
      left: 16,
      right: 16,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(2, 4, 14, 0.6)",
    })
    .named("settings-modal")
    .onOverlayTap(() => settingsWidget.hide())

  // Окно достижений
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

    const row = UIBox(
      UIRow(ic, UIColumn(ttl, dsc).style({ flex: 1 })).style({
        width: "100%",
        gap: 10,
        alignItems: "center",
      }),
    ).style({
      width: "100%",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 12,
      backgroundColor: "rgba(255, 255, 255, 0.05)",
      borderWidth: 1,
      borderColor: "rgba(130, 175, 255, 0.14)",
    })
    achRowBoxes.push(row)
  }

  const achScroll = UIScrollable(
    UIColumn(...achRowBoxes).style({ width: "100%", gap: 6 }),
  ).style({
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
      alignItems: "center",
      justifyContent: "center",
    })
    .named("btn-close-achievements")
    .onClick(() => achievementsWidget.hide())

  const achievementsWidget = UIWidget(
    UIColumn(
      UIRow(achHeading, UISpacer(), achCounter).style({
        width: "100%",
        alignItems: "center",
        marginBottom: 8,
      }),
      achScroll,
      closeAchBtn,
    ).style({
      width: "100%",
      maxWidth: 356,
      backgroundColor: "rgba(9, 13, 32, 0.95)",
      backdropBlur: 24,
      borderWidth: 1,
      borderColor: GLASS_BORDER,
      borderRadius: 22,
      padding: 16,
      alignItems: "center",
    }),
  )
    .style({
      display: "none",
      left: 14,
      right: 14,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(2, 4, 14, 0.62)",
    })
    .named("achievements-modal")
    .onOverlayTap(() => achievementsWidget.hide())

  const renderAchievementsModal = (s: SimState) => {
    achCounter.text = `${s.unlockedAchievements.length} / ${ACHIEVEMENTS.length}`
    for (let i = 0; i < ACHIEVEMENTS.length; i++) {
      const def = ACHIEVEMENTS[i]
      const done = s.unlockedAchievements.includes(def.id)
      achRowIcons[i].text = done ? "★" : "○"
      achRowIcons[i].style({ color: done ? GOLD_ACCENT : "#7389b8" })
      achRowTitles[i].text = sim.achievements.getTitle(def, s.lang)
      achRowDescs[i].text = sim.achievements.getDesc(def, s.lang)
      achRowBoxes[i].style({
        backgroundColor: done ? "rgba(255, 217, 119, 0.12)" : "rgba(255, 255, 255, 0.05)",
        borderColor: done ? "rgba(255, 217, 119, 0.4)" : "rgba(130, 175, 255, 0.14)",
      })
    }
  }

  // Register all exclusive modals
  allModals.push(welcomeWidget, victoryWidget, levelsWidget, settingsWidget, achievementsWidget)

  // Адаптивная раскладка и масштаб шрифта под размер экрана и DPI
  let lastLayoutKey = ""

  const applyResponsiveLayout = () => {
    const w = device.width || 390
    const h = device.height || 844
    const isLand = w > h * 1.05
    const shortSide = Math.min(w, h)
    const uiScale = Math.max(0.78, Math.min(1.16, shortSide / 390))
    const layoutKey = `${isLand ? 1 : 0}_${Math.round(uiScale * 40)}_${Math.round(h / 24)}`
    if (lastLayoutKey === layoutKey) return
    lastLayoutKey = layoutKey

    for (const item of scaledTexts) {
      const nextSize = Math.max(9, Math.round(item.size * uiScale * 10) / 10)
      if (item.lh !== undefined) {
        item.node.style({
          fontSize: nextSize,
          lineHeight: Math.round(item.lh * uiScale * 10) / 10,
        })
      } else {
        item.node.style({ fontSize: nextSize })
      }
    }

    const compact = shortSide < 365
    const topBtnSize = Math.round(34 * uiScale)
    const topIconSize = Math.round(16 * uiScale)
    const modePadH = compact ? 8 : Math.round(11 * uiScale)
    modePuzzleBtn.style({ paddingHorizontal: modePadH })
    modeSandboxBtn.style({ paddingHorizontal: modePadH })
    timeBtn.style({
      height: topBtnSize,
      minWidth: Math.round(36 * uiScale),
      borderRadius: Math.round(topBtnSize / 2),
      paddingHorizontal: compact ? 6 : 8,
    })
    for (const ctrl of [gyroCtrl, resetCtrl, settingsCtrl]) {
      ctrl.btn.style({
        width: topBtnSize,
        height: topBtnSize,
        borderRadius: Math.round(topBtnSize / 2),
      })
      ctrl.icon.style({ width: topIconSize, height: topIconSize })
    }
    topHud.style({ paddingHorizontal: compact ? 8 : 12 })

    infoRow.style({ display: isLand ? "none" : "flex" })
    landStatusPill.style({ display: isLand ? "flex" : "none" })
    topCol.style({ marginTop: isLand ? 3 : 6 })
    bottomCol.style({ marginBottom: isLand ? 4 : 8 })
    dockRow.style({
      maxWidth: isLand ? 540 : Math.round(440 * Math.max(1, uiScale)),
      padding: isLand ? 3 : 4,
      borderRadius: isLand ? 16 : 20,
    })

    for (let i = 0; i < toolInnerBoxes.length; i++) {
      toolInnerBoxes[i].style({
        flexDirection: isLand ? "row" : "column",
        gap: isLand ? 5 : 2,
      })
      toolLabels[i].style({ marginTop: isLand ? 0 : 2 })
      toolButtons[toolSpecs[i].id].style({ paddingVertical: isLand ? 5 : 7 })
    }
    actionInner.style({
      flexDirection: isLand ? "row" : "column",
      gap: isLand ? 5 : 2,
    })
    actionLabel.style({ marginTop: isLand ? 0 : 2 })
    contextActionBtn.style({ paddingVertical: isLand ? 5 : 7 })
    levelsScrollBody.style({
      maxHeight: Math.max(150, Math.min(isLand ? h - 140 : h - 220, isLand ? 220 : 440)),
    })
    settingsScroll.style({
      maxHeight: Math.max(140, Math.min(isLand ? h - 150 : h - 240, isLand ? 210 : 380)),
    })
    achScroll.style({
      maxHeight: Math.max(140, Math.min(isLand ? h - 150 : h - 230, isLand ? 200 : 350)),
    })
  }

  device.addEventListener("resize", applyResponsiveLayout)
  applyResponsiveLayout()

  // Синхронизация HUD с состоянием симуляции
  let lastVictoryShown = false
  let lastMode = ""

  const localizedScaleName = (idx: number, lang: SimState["lang"]): string => {
    const str = DICT[lang]
    if (idx === 1) return str.scaleCrystal
    if (idx === 2) return str.scaleNebula
    return str.scaleCosmos
  }

  const syncHud = (s: SimState) => {
    applyResponsiveLayout()
    const str = DICT[s.lang]

    welcomeTitle.text = str.tagline
    welcomeBody.text = str.welcomeBody
    startPuzzleLbl.text = str.playLevels
    startSandboxLbl.text = str.openSandbox
    modePuzzleText.text = str.modeLevels
    modeSandboxText.text = str.modeSandbox
    toolLabels[0].text = str.toolLaunch
    toolLabels[1].text =
      s.customWellsCount > 0 ? `${str.toolWell} ${s.customWellsCount}/2` : str.toolWell
    toolLabels[2].text =
      s.customRepulsorsCount > 0 ? `${str.toolRepulsor} ${s.customRepulsorsCount}/2` : str.toolRepulsor
    toolLabels[3].text = str.toolCamera
    chordLabel.text = str.chordBurst
    mapTitleText.text = str.levelsTitle
    endlessBtnLbl.text = str.endlessBtn
    closeLevelsLbl.text = str.close
    settingsHeading.text = str.settingsTitle
    soundRowLabel.text = str.soundLabel
    soundToggleLbl.text = s.muted ? str.soundOff : str.soundOn
    soundToggleBtn.class.active = !s.muted
    speedRowLabel.text = str.speedLabel
    speedLbls.slow.text = str.speedSlow
    speedLbls.normal.text = str.speedNormal
    speedLbls.fast.text = str.speedFast
    speedLbls.paused.text = str.speedPause
    langRowLabel.text = str.languageLabel
    langRuBtn.class.active = s.lang === "ru"
    langEnBtn.class.active = s.lang === "en"
    achBtnLbl.text = `${str.achievementsBtn}  ${s.unlockedAchievements.length}/${ACHIEVEMENTS.length}`
    aboutHeading.text = str.aboutHeading
    aboutBody.text = str.aboutBody
    licenseText.text = str.licenseLine
    githubLbl.text = str.githubBtn
    closeSettingsLbl.text = str.close
    achHeading.text = str.achievementsTitle
    closeAchLbl.text = str.close
    replayMelodyLbl.text = str.replayMelodyBtn
    replayLevelLbl.text = str.replayLevel

    for (const sm of speedModes) {
      speedBtns[sm].class.active = s.speedMode === sm
    }

    if (lastMode !== s.mode) {
      lastMode = s.mode
      modePuzzleBtn.class.active = s.mode === "puzzle"
      modeSandboxBtn.class.active = s.mode === "sandbox"
      modePuzzleText.style({ color: s.mode === "puzzle" ? "#ffffff" : "#9db5e0" })
      modeSandboxText.style({ color: s.mode === "sandbox" ? "#ffffff" : "#9db5e0" })
      sandboxActionsRow.style({ display: s.mode === "sandbox" ? "flex" : "none" })
    }

    timeBtn.class.active = s.speedMode !== "normal"
    if (s.speedMode === "paused") {
      timeLabel.text = "❚❚"
      timeLabel.style({ color: GOLD_ACCENT })
    } else if (s.speedMode === "fast") {
      timeLabel.text = "1.5×"
      timeLabel.style({ color: GOLD_ACCENT })
    } else if (s.speedMode === "slow") {
      timeLabel.text = "0.7×"
      timeLabel.style({ color: "#8ce0ff" })
    } else {
      timeLabel.text = "1×"
      timeLabel.style({ color: "#eef5ff" })
    }

    gyroCtrl.btn.class.active = s.gyroEnabled

    for (const spec of toolSpecs) {
      toolButtons[spec.id].class.active = s.tool === spec.id
    }

    const scaleText = localizedScaleName(s.scaleIdx, s.lang)

    if (s.mode === "puzzle") {
      const badgeNum =
        s.secretIndex !== null
          ? `★ ${s.secretIndex + 1}`
          : s.endless
            ? `∞ ${s.endlessStage}`
            : String(s.levelNumber)
      levelNumLabel.text = badgeNum
      progressBadge.text = `✦ ${s.litCrystals}/${s.totalCrystals}`
      landTitle.text = `${badgeNum}  ✦ ${s.litCrystals}/${s.totalCrystals}`
      actionLabel.text = str.dockLevels
    } else {
      const presetTitle = str[s.presetNameKey]
      levelNumLabel.text = presetTitle
      progressBadge.text = `♪ ${s.notesPlayed}`
      landTitle.text = `${presetTitle}  ♫ ${scaleText}`
      quickScaleText.text = `♫ ${scaleText}`
      actionLabel.text = str.dockPreset
    }

    if (s.replayingMelody) {
      noteTickerText.text = `♪ ${str.replayingMelody}`
      noteTickerText.style({ color: GOLD_ACCENT })
    } else if (s.recentNotes.length > 0) {
      const comboTag = s.combo >= 3 ? ` ×${s.combo}` : ""
      noteTickerText.text = `♪ ${s.recentNotes.join(" · ")}${comboTag}`
      noteTickerText.style({ color: s.combo >= 3 ? GOLD_ACCENT : "#a8e6ff" })
    } else {
      noteTickerText.text = `♪ ${scaleText}`
      noteTickerText.style({ color: "#8eb8e8" })
    }

    if (s.replayingMelody) {
      tipText.text = `♪ ${str.replayingMelody}`
      tipPill.style({ display: "flex", borderColor: "rgba(255, 217, 119, 0.5)" })
    } else if (s.activeTipKey) {
      tipText.text = str[s.activeTipKey]
      tipPill.style({ display: "flex", borderColor: "rgba(135, 190, 255, 0.35)" })
    } else {
      tipPill.style({ display: "none" })
    }

    if (levelsWidget.isShown) renderMapModal(s)
    if (achievementsWidget.isShown) renderAchievementsModal(s)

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
      openExclusiveModal(victoryWidget)
    } else if (!s.victoryVisible) {
      lastVictoryShown = false
      if (victoryWidget.isShown) victoryWidget.hide()
    }
  }

  sim.onStateChange(syncHud)

  return [
    topHud,
    bannerWidget,
    bottomHud,
    welcomeWidget,
    victoryWidget,
    levelsWidget,
    settingsWidget,
    achievementsWidget,
  ]
}
