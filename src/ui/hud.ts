// Main HUD composition with Liquid Glass surfaces, micro-animations, and modal coordination

import { DICT } from "../core/i18n"
import type { OrbitalSimulation, SimState, ToolMode } from "../sim/simulation"
import { createAchievementsModal } from "./modals/achievementsModal"
import { createMapModal } from "./modals/mapModal"
import { createSettingsModal } from "./modals/settingsModal"
import { createVictoryModal } from "./modals/victoryModal"
import { createWelcomeModal } from "./modals/welcomeModal"
import {
  ACCENT_ACTIVE,
  GOLD_ACCENT,
  createGlassBlurRegistry,
  createTextRegistry,
  glassSurface,
  initHudTheme,
  makeIconBtn,
} from "./theme"

export interface HudHandle {
  widgets: UIWidget[]
  onSceneOpened: () => void
}

export function createHud(sim: OrbitalSimulation): HudHandle {
  initHudTheme()
  const { mkText, applyScale } = createTextRegistry()
  const glassBlur = createGlassBlurRegistry()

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
      $hovered: { backgroundColor: "rgba(255, 255, 255, 0.08)", duration: 140, easing: "outCubic" },
      $active: { backgroundColor: ACCENT_ACTIVE, duration: 200, easing: "outCubic" },
      $pressed: {
        backgroundColor: "rgba(95, 160, 255, 0.48)",
        transform: "scale(0.95)",
        duration: 90,
        easing: "outCubic",
      },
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
      $hovered: { backgroundColor: "rgba(255, 255, 255, 0.08)", duration: 140, easing: "outCubic" },
      $active: { backgroundColor: ACCENT_ACTIVE, duration: 200, easing: "outCubic" },
      $pressed: {
        backgroundColor: "rgba(95, 160, 255, 0.48)",
        transform: "scale(0.95)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("mode-sandbox")
    .onClick(() => {
      closeAllModals()
      sim.setMode("sandbox")
    })

  const modeSwitch = UIRow(modePuzzleBtn, modeSandboxBtn).style({
    ...glassSurface("hud"),
    borderRadius: 18,
    padding: 3,
    gap: 2,
    pointerEvents: "all",
  })
  glassBlur.register(modeSwitch, "primary")

  const timeLabel = mkText("1×", { color: "#eef5ff", fontSize: 12, fontWeight: "700" })
  const timeBtn = UIButton(timeLabel)
    .style({
      ...glassSurface("hud"),
      height: 34,
      minWidth: 36,
      paddingHorizontal: 8,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
      pointerEvents: "all",
      $hovered: {
        backgroundColor: "rgba(38, 66, 128, 0.72)",
        duration: 150,
        easing: "outCubic",
      },
      $active: {
        backgroundColor: "rgba(255, 217, 119, 0.28)",
        borderColor: "rgba(255, 217, 119, 0.72)",
        duration: 200,
        easing: "outCubic",
      },
      $pressed: {
        backgroundColor: "rgba(90, 150, 255, 0.48)",
        transform: "scale(0.91)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-time")
    .onClick(() => sim.cycleQuickPauseOrSpeed())
  glassBlur.register(timeBtn, "hud")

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
  glassBlur.register(gyroCtrl.btn, "hud")
  glassBlur.register(resetCtrl.btn, "hud")
  glassBlur.register(settingsCtrl.btn, "hud")

  const landTitle = mkText("1  ✦ 0/3", { color: "#f4f8ff", fontSize: 12, fontWeight: "600" })
  const landStatusPill = UIButton(landTitle)
    .style({
      ...glassSurface("hud"),
      display: "none",
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 16,
      pointerEvents: "all",
      $pressed: {
        backgroundColor: "rgba(65, 125, 240, 0.42)",
        transform: "scale(0.95)",
        duration: 90,
        easing: "outCubic",
      },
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
  glassBlur.register(landStatusPill, "hud")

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
      ...glassSurface("hud"),
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      pointerEvents: "all",
      $hovered: {
        backgroundColor: "rgba(38, 66, 128, 0.72)",
        duration: 150,
        easing: "outCubic",
      },
      $pressed: {
        backgroundColor: "rgba(65, 125, 240, 0.42)",
        transform: "scale(0.95)",
        duration: 90,
        easing: "outCubic",
      },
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
  glassBlur.register(statusPill, "hud")

  const noteTickerText = mkText("♪ Космос", { color: "#a8e6ff", fontSize: 12, fontWeight: "600" })
  const noteTickerPill = UIButton(noteTickerText)
    .style({
      ...glassSurface("pill"),
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 15,
      pointerEvents: "all",
      $hovered: {
        backgroundColor: "rgba(65, 130, 220, 0.28)",
        duration: 140,
        easing: "outCubic",
      },
      $pressed: {
        backgroundColor: "rgba(85, 165, 255, 0.38)",
        transform: "scale(0.95)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-note-ticker")
    .onClick(() => sim.nextScale())
  glassBlur.register(noteTickerPill, "hud")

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
  const bannerCard = UIColumn(bannerKicker, bannerBody).style({
    ...glassSurface("gold"),
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 16,
    alignItems: "center",
  })
  glassBlur.register(bannerCard, "card")

  const bannerWidget = UIWidget(bannerCard)
    .style({
      display: "none",
      top: 96,
      left: 24,
      right: 24,
      alignItems: "center",
      pointerEvents: "none",
    })
    .named("unlock-banner")

  let bannerFadeTimer = 0
  let bannerHideTimer = 0
  sim.onBanner((kicker, body) => {
    if (isAnyModalOpen()) return
    bannerKicker.text = kicker
    bannerBody.text = body
    bannerWidget.show()
    bannerCard.animateFrom({
      opacity: 0,
      transform: "translateY(-14px) scale(0.92)",
      duration: 240,
      easing: "outCubic",
    })
    if (bannerFadeTimer) clearTimeout(bannerFadeTimer)
    if (bannerHideTimer) clearTimeout(bannerHideTimer)
    bannerFadeTimer = setTimeout(() => {
      if (!bannerWidget.isShown) return
      bannerCard.animateTo({
        opacity: 0,
        transform: "translateY(-10px) scale(0.95)",
        duration: 210,
        easing: "inOutSine",
        commit: false,
      })
    }, 2750)
    bannerHideTimer = setTimeout(() => {
      bannerWidget.hide()
    }, 2980)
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
      glass: "clear",
      colorScheme: "dark",
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 13,
      backgroundColor: "rgba(255, 217, 119, 0.16)",
      borderWidth: 1,
      borderColor: "rgba(255, 224, 140, 0.46)",
      boxShadow: "inset 0 1px 0 rgba(255, 240, 195, 0.26), 0 6px 16px rgba(2, 6, 20, 0.35)",
      pointerEvents: "all",
      $hovered: { backgroundColor: "rgba(255, 217, 119, 0.24)", duration: 140, easing: "outCubic" },
      $pressed: {
        backgroundColor: "rgba(255, 217, 119, 0.36)",
        transform: "scale(0.94)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-chord")
    .onClick(() => sim.launchHarmonicChord())

  const quickScaleText = mkText("♫ Космос", { color: "#9ee2ff", fontSize: 12, fontWeight: "600" })
  const quickScaleBtn = UIButton(quickScaleText)
    .style({
      glass: "clear",
      colorScheme: "dark",
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 13,
      backgroundColor: "rgba(75, 165, 255, 0.16)",
      borderWidth: 1,
      borderColor: "rgba(140, 212, 255, 0.4)",
      boxShadow: "inset 0 1px 0 rgba(215, 242, 255, 0.24), 0 6px 16px rgba(2, 6, 20, 0.35)",
      pointerEvents: "all",
      $hovered: { backgroundColor: "rgba(75, 165, 255, 0.24)", duration: 140, easing: "outCubic" },
      $pressed: {
        backgroundColor: "rgba(75, 165, 255, 0.36)",
        transform: "scale(0.94)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-scale")
    .onClick(() => sim.nextScale())

  const sandboxActionsRow = UIRow(chordBtn, quickScaleBtn).style({
    gap: 8,
    marginBottom: 7,
    display: "none",
    alignSelf: "center",
    pointerEvents: "all",
  })

  const tipText = mkText(
    "",
    { color: "#e6f2ff", fontSize: 12, fontWeight: "500", textAlign: "center" },
    true,
  )
  const tipPill = UIButton(tipText)
    .style({
      ...glassSurface("pill"),
      display: "none",
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 14,
      marginBottom: 7,
      alignSelf: "center",
      pointerEvents: "all",
      $pressed: {
        transform: "scale(0.96)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("tip-pill")
    .onClick(() => sim.dismissTip())
  glassBlur.register(tipPill, "hud")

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
        $hovered: { backgroundColor: "rgba(255, 255, 255, 0.08)", duration: 140, easing: "outCubic" },
        $active: {
          backgroundColor: ACCENT_ACTIVE,
          boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.3)",
          duration: 200,
          easing: "outCubic",
        },
        $pressed: {
          backgroundColor: "rgba(95, 160, 255, 0.48)",
          transform: "scale(0.94)",
          duration: 90,
          easing: "outCubic",
        },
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
      borderColor: "rgba(255, 217, 119, 0.36)",
      alignItems: "center",
      justifyContent: "center",
      pointerEvents: "all",
      $hovered: { backgroundColor: "rgba(255, 217, 119, 0.22)", duration: 140, easing: "outCubic" },
      $pressed: {
        backgroundColor: "rgba(255, 217, 119, 0.34)",
        transform: "scale(0.94)",
        duration: 90,
        easing: "outCubic",
      },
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
    ...glassSurface("hud"),
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    borderRadius: 20,
    padding: 4,
    gap: 4,
    pointerEvents: "all",
  })
  glassBlur.register(dockRow, "primary")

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

  glassBlur.register(welcomeModal.card, "card")
  glassBlur.register(victoryModal.card, "card")
  glassBlur.register(mapModal.card, "card")
  glassBlur.register(settingsModal.card, "card")
  glassBlur.register(achievementsModal.card, "card")

  const openLevelsModal = (s: SimState) => {
    mapModal.openFor(s)
    openExclusiveModal(mapModal.widget)
  }

  allModals.push(
    welcomeModal.widget,
    victoryModal.widget,
    mapModal.widget,
    settingsModal.widget,
    achievementsModal.widget,
  )

  sim.onHydrated(() => {
    if (sim.hasWelcomed() && welcomeModal.widget.isShown) {
      welcomeModal.widget.hide()
    }
  })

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
  let lastMusicVolume = -1
  let lastWells = -1
  let lastReps = -1
  let lastAchCount = -1
  let lastTipSig = ""
  let lastNotesPlayed = 0
  let lastNotePulseAt = 0
  let lastBadgeNum = ""
  let lastProgressText = ""
  let lastLandTitle = ""
  let lastActionLabel = ""
  let lastQuickScale = ""
  let lastTickerText = ""
  let lastTickerColor = ""
  let sceneOpened = false
  const isMobile = device.platform === "android" || device.platform === "ios"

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

    if (lastGfx !== s.graphicsQuality) {
      glassBlur.applyQuality(s.graphicsQuality)
    }

    if (
      langChanged ||
      lastVolume !== s.volume ||
      lastMusicVolume !== s.musicVolume ||
      lastSpeed !== s.speedMode ||
      lastGfx !== s.graphicsQuality ||
      lastAchCount !== s.unlockedAchievements.length ||
      settingsModal.widget.isShown
    ) {
      lastVolume = s.volume
      lastMusicVolume = s.musicVolume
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
      const prevMode = lastMode
      lastMode = s.mode
      modePuzzleBtn.class.active = s.mode === "puzzle"
      modeSandboxBtn.class.active = s.mode === "sandbox"
      modePuzzleText.style({ color: s.mode === "puzzle" ? "#ffffff" : "#9db5e0" })
      modeSandboxText.style({ color: s.mode === "sandbox" ? "#ffffff" : "#9db5e0" })
      sandboxActionsRow.style({ display: s.mode === "sandbox" ? "flex" : "none" })
      if (sceneOpened && prevMode && s.mode === "sandbox") {
        sandboxActionsRow.animateFrom({
          opacity: 0,
          transform: "translateY(12px) scale(0.95)",
          duration: 220,
          easing: "outCubic",
        })
      }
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
              ? "2×"
              : "1×"
    }

    const scaleText = localizedScaleName(s.scaleIdx, s.lang)

    let nextBadgeNum = ""
    let nextProgress = ""
    let nextLandTitle = ""
    let nextActionLabel = ""
    if (s.mode === "puzzle") {
      nextBadgeNum =
        s.secretIndex !== null
          ? `★ ${s.secretIndex + 1}`
          : s.endless
            ? `∞ ${s.endlessStage}`
            : String(s.levelNumber)
      nextProgress = `✦ ${s.litCrystals}/${s.totalCrystals}`
      nextLandTitle = `${nextBadgeNum}  ✦ ${s.litCrystals}/${s.totalCrystals}`
      nextActionLabel = str.dockLevels
    } else {
      const presetTitle = str[s.presetNameKey]
      nextBadgeNum = presetTitle
      nextProgress = `♪ ${s.notesPlayed}`
      nextLandTitle = `${presetTitle}  ♫ ${scaleText}`
      const nextQuickScale = `♫ ${scaleText}`
      if (lastQuickScale !== nextQuickScale) {
        lastQuickScale = nextQuickScale
        quickScaleText.text = nextQuickScale
      }
      nextActionLabel = str.dockPreset
    }

    if (lastBadgeNum !== nextBadgeNum) {
      lastBadgeNum = nextBadgeNum
      levelNumLabel.text = nextBadgeNum
    }
    if (lastProgressText !== nextProgress) {
      lastProgressText = nextProgress
      progressBadge.text = nextProgress
    }
    if (lastLandTitle !== nextLandTitle) {
      lastLandTitle = nextLandTitle
      landTitle.text = nextLandTitle
    }
    if (lastActionLabel !== nextActionLabel) {
      lastActionLabel = nextActionLabel
      actionLabel.text = nextActionLabel
    }

    let nextTickerText = ""
    let nextTickerColor = ""
    if (s.replayingMelody) {
      nextTickerText = `♪ ${str.replayingMelody}`
      nextTickerColor = GOLD_ACCENT
    } else if (s.recentNotes.length > 0) {
      const comboTag = s.combo >= 3 ? ` ×${s.combo}` : ""
      nextTickerText = `♪ ${s.recentNotes.join(" · ")}${comboTag}`
      nextTickerColor = s.combo >= 3 ? GOLD_ACCENT : "#a8e6ff"
    } else {
      nextTickerText = `♪ ${scaleText}`
      nextTickerColor = "#8eb8e8"
    }

    if (lastTickerText !== nextTickerText) {
      lastTickerText = nextTickerText
      noteTickerText.text = nextTickerText
    }
    if (lastTickerColor !== nextTickerColor) {
      lastTickerColor = nextTickerColor
      noteTickerText.style({ color: nextTickerColor })
    }

    if (s.notesPlayed !== lastNotesPlayed) {
      const increased = s.notesPlayed > lastNotesPlayed
      lastNotesPlayed = s.notesPlayed
      const now = Date.now()
      if (sceneOpened && increased && !isMobile && now - lastNotePulseAt > 320) {
        lastNotePulseAt = now
        noteTickerPill.animateFrom({
          transform: "scale(1.06)",
          duration: 180,
          easing: "outCubic",
        })
      }
    }

    const tipSig = s.replayingMelody ? "replay" : s.activeTipKey ?? ""
    if (s.replayingMelody) {
      tipText.text = `♪ ${str.replayingMelody}`
      tipPill.style({ display: "flex", borderColor: "rgba(255, 217, 119, 0.55)" })
    } else if (s.activeTipKey) {
      tipText.text = str[s.activeTipKey]
      tipPill.style({ display: "flex", borderColor: "rgba(160, 208, 255, 0.35)" })
    } else {
      tipPill.style({ display: "none" })
    }
    if (tipSig !== lastTipSig) {
      lastTipSig = tipSig
      if (sceneOpened && tipSig) {
        tipPill.animateFrom({
          opacity: 0,
          transform: "translateY(10px) scale(0.95)",
          duration: 220,
          easing: "outCubic",
        })
      }
    }

    if (mapModal.widget.isShown) mapModal.render(s)
    if (achievementsModal.widget.isShown) achievementsModal.render(s)
    victoryModal.syncState(s, str)
  }

  sim.onStateChange(syncHud)

  const onSceneOpened = () => {
    sceneOpened = true
    topCol.animateFrom({
      opacity: 0,
      transform: "translateY(-16px)",
      duration: 340,
      easing: "outCubic",
    })
    bottomCol.animateFrom({
      opacity: 0,
      transform: "translateY(20px)",
      duration: 360,
      delay: 50,
      easing: "outCubic",
    })
    if (!sim.hasWelcomed()) {
      welcomeModal.widget.show()
    }
  }

  return {
    widgets: [
      topHud,
      bannerWidget,
      bottomHud,
      welcomeModal.widget,
      victoryModal.widget,
      mapModal.widget,
      settingsModal.widget,
      achievementsModal.widget,
    ],
    onSceneOpened,
  }
}
