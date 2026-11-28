// Settings modal and collapsible About section with auto-scroll

import { ACHIEVEMENTS } from "../../core/achievements"
import type { Strings } from "../../core/i18n"
import type { OrbitalSimulation, SimState, SpeedMode } from "../../sim/simulation"
import { ACCENT_ACTIVE, GLASS_BORDER, GOLD_ACCENT, type TextFactory } from "../theme"

export interface SettingsModalHandle {
  widget: UIWidget
  scrollBody: UIScrollable
  syncState: (s: SimState, str: Strings) => void
}

export function createSettingsModal(
  sim: OrbitalSimulation,
  mkText: TextFactory,
  onOpenAchievements: () => void,
): SettingsModalHandle {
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
  const langRuBtn = UIButton(mkText("Русский", { color: "#ffffff", fontSize: 12, fontWeight: "600" }))
    .style({
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 11,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      $active: { backgroundColor: ACCENT_ACTIVE },
    })
    .named("lang-ru")
    .onClick(() => sim.setLang("ru"))

  const langEnBtn = UIButton(mkText("English", { color: "#ffffff", fontSize: 12, fontWeight: "600" }))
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
    .onClick(onOpenAchievements)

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
  const aboutBody = mkText(
    "",
    {
      color: "#aebfe3",
      fontSize: 12,
      lineHeight: 17,
      textAlign: "center",
    },
    true,
  )
  const licenseText = mkText("Лицензия MIT · Starlevka (Starlev)", {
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

  let scrollRef: UIScrollable | null = null
  const setAboutExpanded = (open: boolean, animateScroll = true) => {
    aboutExpanded = open
    aboutContent.style({ display: open ? "flex" : "none" })
    aboutChevron.text = open ? "▴" : "▾"
    aboutToggleBtn.class.active = open
    if (!animateScroll) return
    if (open) {
      setTimeout(() => scrollRef?.scrollToEnd(true), 40)
      setTimeout(() => scrollRef?.scrollToEnd(true), 150)
    } else {
      setTimeout(() => scrollRef?.scrollTo(0, true), 40)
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
      widget.hide()
    })

  const scrollBody = UIScrollable(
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
  scrollRef = scrollBody

  const widget = UIWidget(
    UIColumn(settingsHeading, scrollBody, closeSettingsBtn).style({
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
    .onOverlayTap(() => {
      setAboutExpanded(false, false)
      widget.hide()
    })

  const syncState = (s: SimState, str: Strings) => {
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
    for (const sm of speedModes) {
      speedBtns[sm].class.active = s.speedMode === sm
    }
  }

  return { widget, scrollBody, syncState }
}
