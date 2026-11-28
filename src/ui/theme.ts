// Shared HUD colors, DPI text registry, icon buttons, and secret star SVG

export const GLASS_BG = "rgba(10, 15, 36, 0.78)"
export const GLASS_BORDER = "rgba(130, 175, 255, 0.26)"
export const ACCENT_ACTIVE = "rgba(72, 148, 255, 0.88)"
export const GOLD_ACCENT = "#ffd977"
export const STAR_UNEARNED = "#485574"
export const VIOLET_SECRET = "rgba(165, 96, 255, 0.34)"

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
