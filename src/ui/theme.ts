// Shared translucent Liquid Glass styles, DPI text registry, icon buttons, and secret star SVG

import type { GraphicsQuality } from "../sim/types"

export const GLASS_BG = "rgba(14, 24, 56, 0.24)"
export const GLASS_CARD_BG = "rgba(12, 20, 48, 0.36)"
export const GLASS_BORDER = "rgba(202, 232, 255, 0.38)"
export const ACCENT_ACTIVE = "rgba(72, 156, 255, 0.78)"
export const GOLD_ACCENT = "#ffd977"
export const STAR_UNEARNED = "#485574"
export const VIOLET_SECRET = "rgba(165, 96, 255, 0.36)"

export const GLASS_HUD_GRADIENT =
  "linear-gradient(155deg, rgba(220, 242, 255, 0.22) 0%, rgba(28, 48, 98, 0.14) 44%, rgba(10, 18, 44, 0.28) 100%)"
export const GLASS_PILL_GRADIENT =
  "linear-gradient(155deg, rgba(215, 238, 255, 0.18) 0%, rgba(22, 40, 86, 0.12) 50%, rgba(8, 16, 40, 0.22) 100%)"
export const GLASS_CARD_GRADIENT =
  "linear-gradient(158deg, rgba(220, 242, 255, 0.20) 0%, rgba(18, 32, 74, 0.24) 38%, rgba(8, 14, 36, 0.42) 100%)"
export const GLASS_GOLD_GRADIENT =
  "linear-gradient(158deg, rgba(255, 234, 170, 0.22) 0%, rgba(24, 28, 64, 0.26) 40%, rgba(10, 14, 36, 0.44) 100%)"

export const GLASS_HUD_SHADOW =
  "inset 0 1px 0 rgba(255, 255, 255, 0.36), inset 0 -1px 0 rgba(135, 192, 255, 0.14), 0 8px 24px rgba(0, 4, 18, 0.36)"
export const GLASS_CARD_SHADOW =
  "inset 0 1px 0 rgba(255, 255, 255, 0.40), inset 0 -1px 0 rgba(125, 182, 255, 0.16), 0 20px 54px rgba(0, 0, 0, 0.54)"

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
      borderColor: "rgba(208, 235, 255, 0.42)",
      boxShadow: GLASS_CARD_SHADOW,
    }
  }
  if (variant === "gold") {
    return {
      glass: "regular" as const,
      colorScheme: "dark" as const,
      backgroundColor: "rgba(18, 20, 46, 0.38)",
      backgroundGradient: GLASS_GOLD_GRADIENT,
      borderWidth: 1,
      borderColor: "rgba(255, 228, 150, 0.52)",
      boxShadow:
        "inset 0 1px 0 rgba(255, 244, 204, 0.42), inset 0 -1px 0 rgba(255, 215, 115, 0.16), 0 18px 48px rgba(0, 0, 0, 0.54)",
    }
  }
  if (variant === "pill") {
    return {
      glass: "clear" as const,
      colorScheme: "dark" as const,
      backgroundColor: "rgba(12, 22, 52, 0.18)",
      backgroundGradient: GLASS_PILL_GRADIENT,
      borderWidth: 1,
      borderColor: "rgba(196, 228, 255, 0.34)",
      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 6px 18px rgba(0, 4, 18, 0.28)",
    }
  }
  return {
    glass: "regular" as const,
    colorScheme: "dark" as const,
    backgroundColor: GLASS_BG,
    backgroundGradient: GLASS_HUD_GRADIENT,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    boxShadow: GLASS_HUD_SHADOW,
  }
}

export type GlassBlurGroup = "primary" | "hud" | "card"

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
    const isMobile = device.platform === "android" || device.platform === "ios"
    const primaryBlur = isMobile ? 0 : quality === "high" ? 20 : quality === "medium" ? 10 : 0
    const hudBlur = isMobile ? 0 : quality === "high" ? 18 : 0
    const cardBlur = quality === "high" ? (isMobile ? 14 : 26) : quality === "medium" ? (isMobile ? 10 : 18) : 0
    for (const item of entries) {
      const blur =
        item.group === "card" ? cardBlur : item.group === "primary" ? primaryBlur : hudBlur
      item.node.style({ backdropBlur: blur })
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
        backgroundColor: "rgba(65, 115, 200, 0.34)",
        borderColor: "rgba(220, 240, 255, 0.56)",
        duration: 150,
        easing: "outCubic",
      },
      $pressed: {
        backgroundColor: "rgba(95, 165, 255, 0.44)",
        transform: "scale(0.91)",
        duration: 90,
        easing: "outCubic",
      },
      $active: {
        backgroundColor: ACCENT_ACTIVE,
        borderColor: "rgba(210, 238, 255, 0.82)",
        duration: 200,
        easing: "outCubic",
      },
    })
    .named(name)
    .onClick(onPress)
  return { btn, icon }
}
