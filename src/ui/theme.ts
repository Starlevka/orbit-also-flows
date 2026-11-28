// Shared Liquid Glass styles, DPI text registry, icon buttons, and secret star SVG

import type { GraphicsQuality } from "../sim/types"

export const GLASS_BG = "rgba(12, 20, 48, 0.66)"
export const GLASS_CARD_BG = "rgba(10, 16, 40, 0.82)"
export const GLASS_BORDER = "rgba(165, 208, 255, 0.28)"
export const ACCENT_ACTIVE = "rgba(72, 152, 255, 0.88)"
export const GOLD_ACCENT = "#ffd977"
export const STAR_UNEARNED = "#485574"
export const VIOLET_SECRET = "rgba(165, 96, 255, 0.36)"

export const GLASS_HUD_GRADIENT =
  "linear-gradient(155deg, rgba(178, 220, 255, 0.17) 0%, rgba(16, 26, 62, 0.56) 44%, rgba(8, 13, 34, 0.78) 100%)"
export const GLASS_PILL_GRADIENT =
  "linear-gradient(155deg, rgba(175, 218, 255, 0.14) 0%, rgba(14, 22, 52, 0.48) 50%, rgba(8, 12, 32, 0.68) 100%)"
export const GLASS_CARD_GRADIENT =
  "linear-gradient(160deg, rgba(182, 222, 255, 0.14) 0%, rgba(12, 20, 48, 0.82) 38%, rgba(7, 11, 28, 0.92) 100%)"
export const GLASS_GOLD_GRADIENT =
  "linear-gradient(160deg, rgba(255, 222, 138, 0.16) 0%, rgba(14, 18, 44, 0.84) 38%, rgba(8, 11, 28, 0.94) 100%)"

export const GLASS_HUD_SHADOW =
  "inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 8px 24px rgba(2, 6, 22, 0.44)"
export const GLASS_CARD_SHADOW =
  "inset 0 1px 0 rgba(255, 255, 255, 0.26), 0 20px 52px rgba(0, 0, 0, 0.64)"

export const MODAL_TRANSITION = {
  opacity: 0,
  transform: "scale(0.92) translateY(14px)",
  duration: 200,
}

export type GlassVariant = "hud" | "pill" | "card" | "gold"

export function initHudTheme(): void {
  try {
    theme({
      colorScheme: "dark",
      bg: "#050816",
      surface: GLASS_BG,
      border: GLASS_BORDER,
      text: "#eef5ff",
      textMuted: "#9eb4dc",
      accent: "#4898ff",
    })
  } catch {
    // ignore on hosts without theme()
  }
}

export function glassSurface(variant: GlassVariant) {
  if (variant === "card") {
    return {
      glass: "regular" as const,
      colorScheme: "dark" as const,
      backgroundColor: GLASS_CARD_BG,
      backgroundGradient: GLASS_CARD_GRADIENT,
      borderWidth: 1,
      borderColor: "rgba(182, 220, 255, 0.34)",
      boxShadow: GLASS_CARD_SHADOW,
    }
  }
  if (variant === "gold") {
    return {
      glass: "regular" as const,
      colorScheme: "dark" as const,
      backgroundColor: "rgba(12, 16, 38, 0.86)",
      backgroundGradient: GLASS_GOLD_GRADIENT,
      borderWidth: 1,
      borderColor: "rgba(255, 224, 140, 0.48)",
      boxShadow: "inset 0 1px 0 rgba(255, 238, 185, 0.3), 0 20px 52px rgba(0, 0, 0, 0.66)",
    }
  }
  if (variant === "pill") {
    return {
      glass: "clear" as const,
      colorScheme: "dark" as const,
      backgroundColor: "rgba(11, 18, 42, 0.58)",
      backgroundGradient: GLASS_PILL_GRADIENT,
      borderWidth: 1,
      borderColor: "rgba(175, 215, 255, 0.28)",
      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 6px 18px rgba(2, 6, 20, 0.36)",
    }
  }
  return {
    glass: "regular" as const,
    colorScheme: "dark" as const,
    backgroundColor: GLASS_BG,
    backgroundGradient: GLASS_HUD_GRADIENT,
    borderWidth: 1,
    borderColor: "rgba(182, 220, 255, 0.34)",
    boxShadow: GLASS_HUD_SHADOW,
  }
}

export type GlassBlurGroup = "hud" | "card"

export interface GlassBlurRegistry {
  register: (node: { style: (s: { backdropBlur?: number }) => unknown }, group: GlassBlurGroup) => void
  applyQuality: (quality: GraphicsQuality) => void
}

export function createGlassBlurRegistry(): GlassBlurRegistry {
  const entries: Array<{
    node: { style: (s: { backdropBlur?: number }) => unknown }
    group: GlassBlurGroup
  }> = []

  const register: GlassBlurRegistry["register"] = (node, group) => {
    entries.push({ node, group })
  }

  const applyQuality: GlassBlurRegistry["applyQuality"] = (quality) => {
    const hudBlur = quality === "high" ? 18 : 0
    const cardBlur = quality === "high" ? 22 : quality === "medium" ? 12 : 0
    for (const item of entries) {
      item.node.style({ backdropBlur: item.group === "card" ? cardBlur : hudBlur })
    }
  }

  return { register, applyQuality }
}

export type TextFactory = (text: string, style: UITextStyle, multiline?: boolean) => UIText

export interface TextRegistry {
  mkText: TextFactory
  applyScale: (uiScale: number) => void
}

export function createTextRegistry(): TextRegistry {
  const scaledTexts: Array<{ node: UIText; size: number; lh?: number }> = []

  const mkText: TextFactory = (text, style, multiline = false) => {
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

  const applyScale = (uiScale: number) => {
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
  }

  return { mkText, applyScale }
}

export function makeStarSvg(complete: boolean): SvgSource {
  const stroke = complete ? "#ffd977" : "#6e86c9"
  const opacity = complete ? "0.92" : "0.42"
  return SvgSource(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 116">` +
      `<polygon points="110,16 142,96 42,46 178,46 78,96" fill="none" stroke="${stroke}" stroke-width="2" stroke-opacity="${opacity}" stroke-linejoin="round"/>` +
      `</svg>`,
  )
}

export interface IconButtonControl {
  btn: UIButton
  icon: UIImage
}

export function makeIconBtn(name: string, iconSrc: SvgSource, onPress: () => void): IconButtonControl {
  const icon = UIImage(iconSrc).style({ width: 16, height: 16 })
  const btn = UIButton(icon)
    .style({
      ...glassSurface("hud"),
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
      pointerEvents: "all",
      $hovered: {
        backgroundColor: "rgba(38, 66, 128, 0.72)",
        borderColor: "rgba(195, 228, 255, 0.45)",
        duration: 150,
        easing: "outCubic",
      },
      $pressed: {
        backgroundColor: "rgba(90, 155, 255, 0.48)",
        transform: "scale(0.91)",
        duration: 90,
        easing: "outCubic",
      },
      $active: {
        backgroundColor: ACCENT_ACTIVE,
        borderColor: "rgba(195, 232, 255, 0.78)",
        duration: 200,
        easing: "outCubic",
      },
    })
    .named(name)
    .onClick(onPress)
  return { btn, icon }
}
