// Settings modal with Liquid Glass card, animated About section, and auto-scroll

import { ACHIEVEMENTS } from "../../core/achievements"
import type { Strings } from "../../core/i18n"
import type { GraphicsQuality, OrbitalSimulation, SimState, SpeedMode } from "../../sim/simulation"
import {
  ACCENT_ACTIVE,
  GOLD_ACCENT,
  MODAL_TRANSITION,
  glassSurface,
  type TextFactory,
} from "../theme"

export interface SettingsModalHandle {
  widget: UIModal
  card: UIColumn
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

  const makeSlider = (
    name: string,
    accentColor: string,
    valueColor: string,
    onChange: (val: number, final: boolean) => void,
  ) => {
    const rowLabel = mkText("", { color: "#d8e6ff", fontSize: 13, fontWeight: "600" })
    const valueLbl = mkText("85%", {
      color: valueColor,
      fontSize: 13,
      fontWeight: "700",
    })
    const fill = UIBox().style({
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
      width: "85%",
      borderRadius: 4,
      backgroundColor: accentColor,
      pointerEvents: "none",
    })
    const thumb = UIBox().style({
      position: "absolute",
      top: -6,
      left: "85%",
      marginLeft: -9,
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: "#ffffff",
      borderWidth: 2,
      borderColor: accentColor,
      boxShadow: "0 2px 10px rgba(0, 0, 0, 0.5)",
      pointerEvents: "none",
      $dragging: {
        transform: "scale(1.18)",
        duration: 120,
        easing: "outCubic",
      },
    })
    const track = UIBox(fill, thumb).style({
      width: "100%",
      height: 6,
      borderRadius: 3,
      backgroundColor: "rgba(255, 255, 255, 0.14)",
      pointerEvents: "none",
    })

    const applyFromClientX = (clientX: number, final = false) => {
      const rect = hitArea.getBoundingClientRect()
      if (!rect || rect.width <= 0) return
      const pad = 9
      const usable = Math.max(1, rect.width - pad * 2)
      const raw = (clientX - rect.left - pad) / usable
      const clamped = Math.max(0, Math.min(1, raw))
      const snapped = clamped < 0.03 ? 0 : clamped > 0.97 ? 1 : Math.round(clamped * 20) / 20
      onChange(snapped, final)
    }

    const hitArea = UIButton(
      UIBox(track).style({
        width: "100%",
        height: 30,
        paddingHorizontal: 9,
        justifyContent: "center",
        pointerEvents: "none",
      }),
    )
      .style({
        width: "100%",
        height: 30,
        backgroundColor: "transparent",
        justifyContent: "center",
      })
      .named(name)
      .onTouchStart((ev) => {
        thumb.class.dragging = true
        applyFromClientX(ev.clientX, false)
        ev.track({
          claim: "pan-x",
          onMove: (pos) => applyFromClientX(pos.clientX, false),
          onEnd: (pos) => {
            thumb.class.dragging = false
            applyFromClientX(pos.clientX, true)
          },
          onCancel: () => {
            thumb.class.dragging = false
          },
        })
      })

    const block = UIColumn(
      UIRow(rowLabel, UISpacer(), valueLbl).style({
        width: "100%",
        alignItems: "center",
        marginBottom: 2,
      }),
      hitArea,
    ).style({
      width: "100%",
      marginBottom: 8,
    })

    const sync = (label: string, val: number) => {
      rowLabel.text = label
      const pct = Math.round(val * 100)
      valueLbl.text = `${pct}%`
      valueLbl.style({ color: pct === 0 ? "#6b7ea8" : valueColor })
      fill.style({ width: `${pct}%` })
      thumb.style({
        left: `${pct}%`,
        borderColor: pct === 0 ? "#5a6b90" : accentColor,
      })
    }

    return { block, sync }
  }

  const sfxSlider = makeSlider("settings-volume", ACCENT_ACTIVE, "#9ce2ff", (val, final) =>
    sim.setVolume(val, final),
  )
  const musicSlider = makeSlider(
    "settings-music-volume",
    "rgba(170, 128, 255, 0.88)",
    "#cdb8ff",
    (val) => sim.setMusicVolume(val),
  )

  const chipStyle = {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(165, 208, 255, 0.14)",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    $hovered: { backgroundColor: "rgba(255, 255, 255, 0.14)", duration: 140, easing: "outCubic" },
    $pressed: {
      backgroundColor: "rgba(95, 165, 255, 0.42)",
      transform: "scale(0.95)",
      duration: 90,
      easing: "outCubic",
    },
    $active: {
      backgroundColor: ACCENT_ACTIVE,
      borderColor: "rgba(195, 232, 255, 0.72)",
      duration: 190,
      easing: "outCubic",
    },
  }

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
      .style(chipStyle)
      .named(`speed-${sm}`)
      .onClick(() => sim.setSpeedMode(sm))
    speedBtns[sm] = btn
    return btn
  })

  const gfxRowLabel = mkText("Графика", {
    color: "#d8e6ff",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 5,
  })
  const gfxModes: GraphicsQuality[] = ["low", "medium", "high"]
  const gfxBtns: Record<GraphicsQuality, UIButton> = {} as Record<GraphicsQuality, UIButton>
  const gfxLbls: Record<GraphicsQuality, UIText> = {} as Record<GraphicsQuality, UIText>
  const gfxRowNodes = gfxModes.map((gq) => {
    const lbl = mkText("", { color: "#eef5ff", fontSize: 12, fontWeight: "600" })
    gfxLbls[gq] = lbl
    const btn = UIButton(lbl)
      .style(chipStyle)
      .named(`gfx-${gq}`)
      .onClick(() => sim.setGraphicsQuality(gq))
    gfxBtns[gq] = btn
    return btn
  })

  const langRowLabel = mkText("Язык", { color: "#d8e6ff", fontSize: 14, fontWeight: "600" })
  const langChipStyle = {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(165, 208, 255, 0.14)",
    $hovered: { backgroundColor: "rgba(255, 255, 255, 0.14)", duration: 140, easing: "outCubic" },
    $pressed: {
      backgroundColor: "rgba(95, 165, 255, 0.42)",
      transform: "scale(0.95)",
      duration: 90,
      easing: "outCubic",
    },
    $active: {
      backgroundColor: ACCENT_ACTIVE,
      borderColor: "rgba(195, 232, 255, 0.72)",
      duration: 190,
      easing: "outCubic",
    },
  }
  const langRuBtn = UIButton(mkText("Русский", { color: "#ffffff", fontSize: 12, fontWeight: "600" }))
    .style(langChipStyle)
    .named("lang-ru")
    .onClick(() => sim.setLang("ru"))

  const langEnBtn = UIButton(mkText("English", { color: "#ffffff", fontSize: 12, fontWeight: "600" }))
    .style(langChipStyle)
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
      $hovered: { backgroundColor: "rgba(255, 217, 119, 0.22)", duration: 140, easing: "outCubic" },
      $pressed: {
        backgroundColor: "rgba(255, 217, 119, 0.3)",
        transform: "scale(0.97)",
        duration: 90,
        easing: "outCubic",
      },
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
      $hovered: { backgroundColor: "rgba(95, 185, 255, 0.22)", duration: 140, easing: "outCubic" },
      $pressed: {
        backgroundColor: "rgba(95, 185, 255, 0.32)",
        transform: "scale(0.97)",
        duration: 90,
        easing: "outCubic",
      },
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
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(155, 198, 255, 0.2)",
    alignItems: "center",
  })

  let scrollRef: UIScrollable | null = null
  const setAboutExpanded = (open: boolean, animate = true) => {
    aboutExpanded = open
    aboutContent.style({ display: open ? "flex" : "none" })
    aboutToggleBtn.class.active = open
    if (animate) {
      aboutChevron.animateTo({
        transform: open ? "rotate(180deg)" : "rotate(0deg)",
        duration: 180,
        easing: "outCubic",
      })
      if (open) {
        aboutContent.animateFrom({
          opacity: 0,
          transform: "translateY(-8px) scale(0.98)",
          duration: 210,
          easing: "outCubic",
        })
        setTimeout(() => scrollRef?.scrollToEnd(true), 40)
        setTimeout(() => scrollRef?.scrollToEnd(true), 160)
      } else {
        setTimeout(() => scrollRef?.scrollTo(0, true), 40)
      }
    } else {
      aboutChevron.style({ transform: open ? "rotate(180deg)" : "rotate(0deg)" })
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
      borderColor: "rgba(155, 198, 255, 0.2)",
      alignItems: "center",
      justifyContent: "center",
      $active: {
        backgroundColor: "rgba(95, 185, 255, 0.16)",
        borderColor: "rgba(135, 208, 255, 0.44)",
        duration: 180,
        easing: "outCubic",
      },
      $pressed: {
        backgroundColor: "rgba(255, 255, 255, 0.16)",
        transform: "scale(0.98)",
        duration: 90,
        easing: "outCubic",
      },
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
    .named("btn-close-settings")
    .onClick(() => {
      setAboutExpanded(false, false)
      widget.hide()
    })

  const scrollBody = UIScrollable(
    UIColumn(
      sfxSlider.block,
      musicSlider.block,
      UIColumn(
        speedRowLabel,
        UIRow(...speedRowNodes).style({ width: "100%", gap: 5 }),
      ).style({ width: "100%", marginBottom: 10 }),
      UIColumn(
        gfxRowLabel,
        UIRow(...gfxRowNodes).style({ width: "100%", gap: 5 }),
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

  const card = UIColumn(settingsHeading, scrollBody, closeSettingsBtn).style({
    ...glassSurface("card"),
    width: "100%",
    maxWidth: 344,
    borderRadius: 22,
    padding: 18,
    alignItems: "center",
  })

  const widget = UIModal(card)
    .style({
      left: 16,
      right: 16,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(2, 5, 16, 0.38)",
    })
    .transition(MODAL_TRANSITION)
    .onDismiss(() => {
      setAboutExpanded(false, false)
      widget.hide()
    })
    .named("settings-modal")

  const syncState = (s: SimState, str: Strings) => {
    settingsHeading.text = str.settingsTitle
    sfxSlider.sync(str.soundLabel, s.volume)
    musicSlider.sync(str.musicLabel, s.musicVolume)
    speedRowLabel.text = str.speedLabel
    speedLbls.slow.text = str.speedSlow
    speedLbls.normal.text = str.speedNormal
    speedLbls.fast.text = str.speedFast
    speedLbls.paused.text = str.speedPause
    gfxRowLabel.text = str.graphicsLabel
    gfxLbls.low.text = str.graphicsLow
    gfxLbls.medium.text = str.graphicsMedium
    gfxLbls.high.text = str.graphicsHigh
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
    for (const gq of gfxModes) {
      gfxBtns[gq].class.active = s.graphicsQuality === gq
    }
  }

  return { widget, card, scrollBody, syncState }
}
