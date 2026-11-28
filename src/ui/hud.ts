// Main HUD composition, unlock banner, modal coordination, and DPI layout

import { DICT } from "../core/i18n"
import type { OrbitalSimulation, SimState, ToolMode } from "../sim/simulation"
import { createAchievementsModal } from "./modals/achievementsModal"
import { createMapModal } from "./modals/mapModal"
import { createSettingsModal } from "./modals/settingsModal"
import { createVictoryModal } from "./modals/victoryModal"
import { createWelcomeModal } from "./modals/welcomeModal"
import {
  ACCENT_ACTIVE,
  GLASS_BG,
  GLASS_BORDER,
  GOLD_ACCENT,
  createTextRegistry,
  makeIconBtn,
} from "./theme"

export function createHud(sim: OrbitalSimulation): UIWidget[] {
  const { mkText, applyScale } = createTextRegistry()

  // Modal coordinator to keep only one modal open at a time
  const allModals: UIWidget[] = []
  const closeAllModals = (except?: UIWidget) => {
    for (const m of allModals) {
      if (m !== except && m.isShown) m.hide()
    }
    if (except && bannerWidget.isShown) bannerWidget.hide()
  }
  const openExclusiveModal = (target: UIWidget) => {
    closeAllModals(target)
    target.show()
  }
  const isAnyModalOpen = () => allModals.some((m) => m.isShown)

  // Top bar
  const modePuzzleText = mkText("Уровни", { color: "#ffffff", fontSize: 12, fontWeight: "600" })
  const modePuzzleBtn = UIButton(modePuzzleText)
    .style({
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 14,
      backgroundColor: "transparent",
      pointerEvents: "all",
      $active: { backgroundColor: ACCENT_ACTIVE },
      $pressed: { backgroundColor: "rgba(95, 160, 255, 0.45)" },
    })
    .named("mode-puzzle")
    .onClick(() => {
      closeAllModals()
      sim.setMode("puzzle")
    })

  const modeSandboxText = mkText("Песочница", { color: "#bfd4ff", fontSize: 12, fontWeight: "600" })
  const modeSandboxBtn = UIButton(modeSandboxText)
    .style({
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 14,
      backgroundColor: "transparent",
      pointerEvents: "all",
      $active: { backgroundColor: ACCENT_ACTIVE },
      $pressed: { backgroundColor: "rgba(95, 160, 255, 0.45)" },
    })
    .named("mode-sandbox")
    .onClick(() => {
      closeAllModals()
      sim.setMode("sandbox")
    })

  const modeSwitch = UIRow(modePuzzleBtn, modeSandboxBtn).style({
    backgroundColor: GLASS_BG,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    borderRadius: 18,
    padding: 3,
    gap: 2,
    pointerEvents: "all",
  })

  const timeLabel = mkText("1×", { color: "#eef5ff", fontSize: 12, fontWeight: "700" })
  const timeBtn = UIButton(timeLabel)
    .style({
      height: 34,
      minWidth: 36,
      paddingHorizontal: 8,
      borderRadius: 17,
      backgroundColor: GLASS_BG,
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
    openExclusiveModal(settingsModal.widget),
  )

  const landTitle = mkText("1  ✦ 0/3", { color: "#f4f8ff", fontSize: 12, fontWeight: "600" })
  const landStatusPill = UIButton(landTitle)
    .style({
      display: "none",
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 16,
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
    UISpacer(),
    landStatusPill,
    UISpacer(),
    UIRow(timeBtn, gyroCtrl.btn, resetCtrl.btn, settingsCtrl.btn).style({
      gap: 6,
      alignItems: "center",
      pointerEvents: "none",
    }),
  ).style({ width: "100%", alignItems: "center", pointerEvents: "none" })

  const levelNumLabel = mkText("1", { color: "#f4f8ff", fontSize: 13, fontWeight: "700" })
  const progressBadge = mkText("✦ 0/3", { color: GOLD_ACCENT, fontSize: 12, fontWeight: "700" })
  const statusPill = UIButton(
    UIRow(levelNumLabel, progressBadge).style({ gap: 8, alignItems: "center" }),
  )
    .style({
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      backgroundColor: GLASS_BG,
      borderWidth: 1,
      borderColor: GLASS_BORDER,
      pointerEvents: "all",
      $pressed: { backgroundColor: "rgba(65, 120, 235, 0.36)" },
    })
    .named("btn-status")
    .onClick(() => {
      const st = sim.getState()
      if (st.mode === "puzzle") {
        openLevelsModal(st)
      } else {
        sim.nextScale()
      }
    })

  const noteTickerText = mkText("♪ Космос", { color: "#a8e6ff", fontSize: 12, fontWeight: "600" })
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

  // Achievement unlock banner
  const bannerKicker = mkText("", {
    color: GOLD_ACCENT,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
  })
  const bannerBody = mkText("", { color: "#ffffff", fontSize: 13, fontWeight: "600", marginTop: 2 })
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

  // Bottom tool dock and tip pill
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

  const quickScaleText = mkText("♫ Космос", { color: "#9ee2ff", fontSize: 12, fontWeight: "600" })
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

  const tipText = mkText(
    "",
    { color: "#e6f2ff", fontSize: 12, fontWeight: "500", textAlign: "center" },
    true,
  )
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
    const lbl = mkText("", { color: "#eef5ff", fontSize: 11, fontWeight: "600", marginTop: 2 })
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

  // Modals
  const welcomeModal = createWelcomeModal(sim, mkText, closeAllModals)
  const victoryModal = createVictoryModal(sim, mkText, closeAllModals, openExclusiveModal)
  const mapModal = createMapModal(sim, mkText, closeAllModals)
  const achievementsModal = createAchievementsModal(sim, mkText)
  const settingsModal = createSettingsModal(sim, mkText, () => {
    achievementsModal.render(sim.getState())
    openExclusiveModal(achievementsModal.widget)
  })

  const openLevelsModal = (s: SimState) => {
    mapModal.render(s)
    openExclusiveModal(mapModal.widget)
  }

  allModals.push(
    welcomeModal.widget,
    victoryModal.widget,
    mapModal.widget,
    settingsModal.widget,
    achievementsModal.widget,
  )

  // Responsive layout and DPI-scaled typography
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

    applyScale(uiScale)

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

    mapModal.scrollBody.style({
      maxHeight: Math.max(150, Math.min(isLand ? h - 140 : h - 220, isLand ? 220 : 440)),
    })
    settingsModal.scrollBody.style({
      maxHeight: Math.max(140, Math.min(isLand ? h - 150 : h - 240, isLand ? 210 : 380)),
    })
    achievementsModal.scrollBody.style({
      maxHeight: Math.max(140, Math.min(isLand ? h - 150 : h - 230, isLand ? 200 : 350)),
    })
  }

  device.addEventListener("resize", applyResponsiveLayout)
  applyResponsiveLayout()

  // Reactive HUD state sync (diffed to avoid redundant native UI writes on every note)
  let lastLang = ""
  let lastMode = ""
  let lastTool = ""
  let lastSpeed = ""
  let lastGfx = ""
  let lastGyro: boolean | null = null
  let lastVolume = -1
  let lastWells = -1
  let lastReps = -1
  let lastAchCount = -1

  const localizedScaleName = (idx: number, lang: SimState["lang"]): string => {
    const str = DICT[lang]
    if (idx === 1) return str.scaleCrystal
    if (idx === 2) return str.scaleNebula
    return str.scaleCosmos
  }

  const syncHud = (s: SimState) => {
    applyResponsiveLayout()
    const str = DICT[s.lang]

    const langChanged = lastLang !== s.lang
    if (langChanged) {
      lastLang = s.lang
      welcomeModal.syncLang(str)
      mapModal.syncLang(str)
      achievementsModal.syncLang(str)
      victoryModal.syncLang(str)
      modePuzzleText.text = str.modeLevels
      modeSandboxText.text = str.modeSandbox
      toolLabels[0].text = str.toolLaunch
      toolLabels[3].text = str.toolCamera
      chordLabel.text = str.chordBurst
      lastWells = -1
      lastReps = -1
    }

    if (
      langChanged ||
      lastVolume !== s.volume ||
      lastSpeed !== s.speedMode ||
      lastGfx !== s.graphicsQuality ||
      lastAchCount !== s.unlockedAchievements.length ||
      settingsModal.widget.isShown
    ) {
      lastVolume = s.volume
      lastGfx = s.graphicsQuality
      lastAchCount = s.unlockedAchievements.length
      settingsModal.syncState(s, str)
    }

    if (lastWells !== s.customWellsCount) {
      lastWells = s.customWellsCount
      toolLabels[1].text =
        s.customWellsCount > 0 ? `${str.toolWell} ${s.customWellsCount}/2` : str.toolWell
    }
    if (lastReps !== s.customRepulsorsCount) {
      lastReps = s.customRepulsorsCount
      toolLabels[2].text =
        s.customRepulsorsCount > 0
          ? `${str.toolRepulsor} ${s.customRepulsorsCount}/2`
          : str.toolRepulsor
    }

    if (lastMode !== s.mode) {
      lastMode = s.mode
      modePuzzleBtn.class.active = s.mode === "puzzle"
      modeSandboxBtn.class.active = s.mode === "sandbox"
      modePuzzleText.style({ color: s.mode === "puzzle" ? "#ffffff" : "#9db5e0" })
      modeSandboxText.style({ color: s.mode === "sandbox" ? "#ffffff" : "#9db5e0" })
      sandboxActionsRow.style({ display: s.mode === "sandbox" ? "flex" : "none" })
    }

    if (lastTool !== s.tool) {
      lastTool = s.tool
      for (const spec of toolSpecs) {
        toolButtons[spec.id].class.active = s.tool === spec.id
      }
    }

    if (lastGyro !== s.gyroEnabled) {
      lastGyro = s.gyroEnabled
      gyroCtrl.btn.class.active = s.gyroEnabled
    }

    if (lastSpeed !== s.speedMode) {
      lastSpeed = s.speedMode
      timeBtn.class.active = s.speedMode === "paused" || s.speedMode === "fast"
      timeLabel.text =
        s.speedMode === "paused"
          ? "❚❚"
          : s.speedMode === "slow"
            ? "0.7×"
            : s.speedMode === "fast"
              ? "1.5×"
              : "1×"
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

    if (mapModal.widget.isShown) mapModal.render(s)
    if (achievementsModal.widget.isShown) achievementsModal.render(s)
    victoryModal.syncState(s, str)
  }

  sim.onStateChange(syncHud)

  return [
    topHud,
    bannerWidget,
    bottomHud,
    welcomeModal.widget,
    victoryModal.widget,
    mapModal.widget,
    settingsModal.widget,
    achievementsModal.widget,
  ]
}
