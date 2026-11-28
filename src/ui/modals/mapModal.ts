// Paginated constellation Orbit Map (20 levels per page) with per-level stars and secret star

import { DICT, type Strings } from "../../core/i18n"
import { LEVELS } from "../../levels"
import type { OrbitalSimulation, SimState } from "../../sim/simulation"
import {
  ACCENT_ACTIVE,
  GOLD_ACCENT,
  MODAL_TRANSITION,
  STAR_UNEARNED,
  VIOLET_SECRET,
  glassSurface,
  makeStarSvg,
  type TextFactory,
} from "../theme"

const PAGE_SIZE = 20
const TOTAL_LEVELS = LEVELS.length
const TOTAL_PAGES = Math.ceil(TOTAL_LEVELS / PAGE_SIZE)

const MAP_W = 312
const NODE_W = 60
const NODE_H = 48
const COL_X = [36, 114, 198, 276]
const ROW_Y = [32, 96, 160, 224, 288]

interface NodePos {
  cx: number
  cy: number
  left: number
  top: number
}

// Serpentine constellation coordinates for up to 20 nodes per page
const NODE_POSITIONS: NodePos[] = Array.from({ length: PAGE_SIZE }, (_, slot) => {
  const row = Math.floor(slot / 4)
  const colInRow = slot % 4
  const col = row % 2 === 0 ? colInRow : 3 - colInRow
  const waveY = (col % 2 === 0 ? -4 : 4) * (row % 2 === 0 ? 1 : -1)
  const cx = COL_X[col]
  const cy = ROW_Y[row] + waveY
  return {
    cx,
    cy,
    left: Math.round(cx - NODE_W / 2),
    top: Math.round(cy - NODE_H / 2),
  }
})

function buildPathSegmentD(a: NodePos, b: NodePos): string {
  const dx = b.cx - a.cx
  const dy = b.cy - a.cy
  if (Math.abs(dx) < 4) {
    // Turnaround arc between rows on the right or left edge
    const bulge = a.cx > MAP_W / 2 ? 26 : -26
    const midY = (a.cy + b.cy) * 0.5
    return `M ${a.cx} ${a.cy} Q ${a.cx + bulge} ${midY} ${b.cx} ${b.cy}`
  }
  const mx = (a.cx + b.cx) * 0.5
  const my = (a.cy + b.cy) * 0.5 + (dy > 0 ? 5 : -5)
  return `M ${a.cx} ${a.cy} Q ${mx} ${my} ${b.cx} ${b.cy}`
}

function makeMapPathSvg(
  pageStart: number,
  count: number,
  height: number,
  maxUnlocked: number,
  starsByLevel: Record<number, number>,
): SvgSource {
  const segs: string[] = []
  for (let i = 0; i < count - 1; i++) {
    const a = NODE_POSITIONS[i]
    const b = NODE_POSITIONS[i + 1]
    const levelA = pageStart + i
    const levelB = pageStart + i + 1
    const d = buildPathSegmentD(a, b)
    const doneEdge = (starsByLevel[levelA] ?? 0) > 0 && levelB <= maxUnlocked
    const unlockedEdge = levelB <= maxUnlocked
    if (doneEdge) {
      segs.push(
        `<path d="${d}" fill="none" stroke="#ffd977" stroke-width="2.4" stroke-opacity="0.72" stroke-linecap="round"/>`,
      )
    } else if (unlockedEdge) {
      segs.push(
        `<path d="${d}" fill="none" stroke="#6cc8ff" stroke-width="2.2" stroke-opacity="0.7" stroke-linecap="round"/>`,
      )
    } else {
      segs.push(
        `<path d="${d}" fill="none" stroke="#85a6dc" stroke-width="1.6" stroke-opacity="0.28" stroke-dasharray="4 5" stroke-linecap="round"/>`,
      )
    }
  }
  return SvgSource(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP_W} ${height}">${segs.join("")}</svg>`,
  )
}

export interface MapModalHandle {
  widget: UIModal
  card: UIColumn
  scrollBody: UIScrollable
  openFor: (s: SimState) => void
  render: (s: SimState) => void
  syncLang: (str: Strings) => void
}

export function createMapModal(
  sim: OrbitalSimulation,
  mkText: TextFactory,
  closeAllModals: () => void,
): MapModalHandle {
  let currentPage = 0
  let lastState: SimState | null = null
  let lastPathKey = ""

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

  // Sector page selector (20 levels per map page)
  const pageRanges = Array.from({ length: TOTAL_PAGES }, (_, p) => {
    const from = p * PAGE_SIZE + 1
    const to = Math.min(TOTAL_LEVELS, (p + 1) * PAGE_SIZE)
    return `${from}–${to}`
  })

  const pageBtns: UIButton[] = []
  const pageLbls: UIText[] = []
  for (let p = 0; p < TOTAL_PAGES; p++) {
    const pageIdx = p
    const lbl = mkText(pageRanges[p], {
      color: "#d4e4ff",
      fontSize: 12,
      fontWeight: "700",
    })
    pageLbls.push(lbl)
    const btn = UIButton(lbl)
      .style({
        flex: 1,
        paddingVertical: 6,
        borderRadius: 12,
        backgroundColor: "transparent",
        alignItems: "center",
        justifyContent: "center",
        $hovered: { backgroundColor: "rgba(255, 255, 255, 0.08)", duration: 130, easing: "outCubic" },
        $active: {
          backgroundColor: ACCENT_ACTIVE,
          boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.28)",
          duration: 180,
          easing: "outCubic",
        },
        $pressed: {
          transform: "scale(0.95)",
          duration: 85,
          easing: "outCubic",
        },
      })
      .named(`map-page-${p}`)
      .onClick(() => {
        if (currentPage === pageIdx) return
        const dir = pageIdx > currentPage ? 1 : -1
        currentPage = pageIdx
        device.vibrate("selection")
        if (lastState) render(lastState)
        mapStage.animateFrom({
          opacity: 0,
          transform: dir > 0 ? "translateX(18px)" : "translateX(-18px)",
          duration: 190,
          easing: "outCubic",
        })
      })
    pageBtns.push(btn)
  }

  const pageBar = UIRow(...pageBtns).style({
    width: "100%",
    padding: 3,
    gap: 4,
    marginBottom: 8,
    borderRadius: 15,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(185, 220, 255, 0.2)",
  })

  // Constellation path layer + 20 interactive map nodes
  const pathLayer = UIImage(makeMapPathSvg(0, PAGE_SIZE, 324, 0, {})).style({
    position: "absolute",
    left: 0,
    top: 0,
    width: MAP_W,
    height: 324,
  })

  interface MapSlotNode {
    btn: UIButton
    numText: UIText
    starsRow: UIRow
    starIcons: UIText[]
    beaconText: UIText
    lockIcon: UIImage
    levelIdx: number
  }

  const slots: MapSlotNode[] = []
  for (let i = 0; i < PAGE_SIZE; i++) {
    const pos = NODE_POSITIONS[i]
    const numText = mkText(String(i + 1), {
      color: "#eef5ff",
      fontSize: 13,
      fontWeight: "700",
    })
    const starIcons = [
      mkText("★", { color: GOLD_ACCENT, fontSize: 10, fontWeight: "700" }),
      mkText("★", { color: GOLD_ACCENT, fontSize: 10, fontWeight: "700" }),
      mkText("★", { color: STAR_UNEARNED, fontSize: 10, fontWeight: "700" }),
    ]
    const starsRow = UIRow(...starIcons).style({
      gap: 1,
      marginTop: 1,
      alignItems: "center",
      justifyContent: "center",
      display: "none",
    })
    const beaconText = mkText("✦", {
      color: "#8ceaff",
      fontSize: 10,
      fontWeight: "700",
      marginTop: 1,
      display: "none",
    })
    const lockIcon = UIImage(assetIcon("lucide:lock", { color: "#607298" })).style({
      width: 10,
      height: 10,
      marginTop: 2,
      display: "none",
    })

    const slotRef: MapSlotNode = {
      btn: null as unknown as UIButton,
      numText,
      starsRow,
      starIcons,
      beaconText,
      lockIcon,
      levelIdx: i,
    }

    const btn = UIButton(
      UIColumn(numText, starsRow, beaconText, lockIcon).style({
        alignItems: "center",
        justifyContent: "center",
      }),
    )
      .style({
        position: "absolute",
        left: pos.left,
        top: pos.top,
        width: NODE_W,
        height: NODE_H,
        borderRadius: 15,
        backgroundColor: "rgba(18, 30, 68, 0.54)",
        borderWidth: 1,
        borderColor: "rgba(170, 212, 255, 0.28)",
        boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 4px 12px rgba(0, 4, 18, 0.34)",
        alignItems: "center",
        justifyContent: "center",
        $active: {
          backgroundColor: "rgba(62, 146, 255, 0.84)",
          borderColor: "rgba(210, 240, 255, 0.92)",
          boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 0 16px rgba(85, 175, 255, 0.45)",
          duration: 180,
          easing: "outCubic",
        },
        $done: {
          backgroundColor: "rgba(38, 34, 48, 0.88)",
          borderColor: "rgba(255, 217, 119, 0.62)",
          boxShadow: "inset 0 1px 0 rgba(255, 242, 195, 0.34), 0 4px 12px rgba(0, 4, 18, 0.36)",
          duration: 180,
          easing: "outCubic",
        },
        $locked: {
          opacity: 0.76,
          backgroundColor: "rgba(10, 16, 38, 0.84)",
          borderColor: "rgba(150, 188, 255, 0.22)",
          boxShadow: "none",
        },
        $pressed: {
          transform: "scale(0.92)",
          duration: 85,
          easing: "outCubic",
        },
      })
      .named(`level-${i + 1}`)
      .onClick(() => {
        if (sim.loadLevel(slotRef.levelIdx)) closeAllModals()
      })

    slotRef.btn = btn
    slots.push(slotRef)
  }

  const mapStage = UIBox(pathLayer, ...slots.map((s) => s.btn)).style({
    width: MAP_W,
    height: 324,
    alignSelf: "center",
  })

  // Secret 5-pointed star section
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
          duration: 200,
          easing: "outCubic",
        },
        $done: {
          backgroundColor: "rgba(255, 217, 119, 0.28)",
          borderColor: GOLD_ACCENT,
          duration: 200,
          easing: "outCubic",
        },
        $pressed: {
          transform: "scale(0.9)",
          duration: 85,
          easing: "outCubic",
        },
      })
      .named(`secret-${si + 1}`)
      .onClick(() => {
        const st = sim.getState()
        if (!st.unlockedSecrets[idx]) {
          device.vibrate("tick")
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
      $pressed: {
        backgroundColor: "rgba(255, 217, 119, 0.28)",
        transform: "scale(0.97)",
        duration: 90,
        easing: "outCubic",
      },
    })
    .named("btn-endless")
    .onClick(() => {
      if (sim.startEndless(50)) closeAllModals()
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
    .named("btn-close-levels")
    .onClick(() => widget.hide())

  const scrollBody = UIScrollable(
    UIColumn(mapStage, secretStarTitle, secretStarBox, endlessBtn).style({
      width: "100%",
      alignItems: "center",
    }),
  ).style({
    width: "100%",
    maxHeight: 440,
    showScrollbar: true,
  })

  const card = UIColumn(
    UIRow(mapTitleText, UISpacer(), totalStarsHeader).style({
      width: "100%",
      alignItems: "center",
      marginBottom: 8,
    }),
    pageBar,
    scrollBody,
    closeLevelsBtn,
  ).style({
    ...glassSurface("card"),
    width: "100%",
    maxWidth: 356,
    borderRadius: 22,
    padding: 15,
    alignItems: "center",
  })

  const widget = UIModal(card)
    .style({
      left: 14,
      right: 14,
      alignItems: "center",
      justifyContent: "center",
      overlayColor: "rgba(2, 5, 16, 0.38)",
    })
    .transition(MODAL_TRANSITION)
    .named("levels-modal")

  const render = (s: SimState) => {
    lastState = s
    totalStarsHeader.text = `★ ${s.totalStarsEarned} / ${s.maxStarsTotal}`

    for (let p = 0; p < TOTAL_PAGES; p++) {
      const start = p * PAGE_SIZE
      const end = Math.min(TOTAL_LEVELS, start + PAGE_SIZE)
      let pageStars = 0
      for (let i = start; i < end; i++) pageStars += s.starsByLevel[i] ?? 0
      const pageMax = (end - start) * 3
      pageBtns[p].class.active = p === currentPage
      pageLbls[p].text = pageStars > 0 ? `${pageRanges[p]} · ★${pageStars}` : pageRanges[p]
      pageLbls[p].style({
        color: p === currentPage ? "#ffffff" : pageStars >= pageMax ? GOLD_ACCENT : "#b8cef5",
      })
    }

    const pageStart = currentPage * PAGE_SIZE
    const count = Math.min(PAGE_SIZE, TOTAL_LEVELS - pageStart)
    const rowsNeeded = Math.max(1, Math.ceil(count / 4))
    const stageH = rowsNeeded * 64 + 8
    mapStage.style({ height: stageH })
    pathLayer.style({ height: stageH })

    const pathSig = `${currentPage}_${s.maxUnlockedLevelIndex}_${s.totalStarsEarned}`
    if (pathSig !== lastPathKey) {
      lastPathKey = pathSig
      pathLayer.src = makeMapPathSvg(
        pageStart,
        count,
        stageH,
        s.maxUnlockedLevelIndex,
        s.starsByLevel,
      )
    }

    for (let slotIdx = 0; slotIdx < PAGE_SIZE; slotIdx++) {
      const slot = slots[slotIdx]
      if (slotIdx >= count) {
        slot.btn.style({ display: "none" })
        continue
      }
      const levelIdx = pageStart + slotIdx
      const num = levelIdx + 1
      const earned = s.starsByLevel[levelIdx] ?? 0
      const locked = levelIdx > s.maxUnlockedLevelIndex
      const isCurrent =
        s.mode === "puzzle" && !s.endless && s.secretIndex === null && s.levelIndex === levelIdx

      slot.levelIdx = levelIdx
      slot.btn.name = `level-${num}`
      slot.btn.style({ display: "flex" })
      slot.btn.class.active = isCurrent
      slot.btn.class.done = !isCurrent && earned > 0
      slot.btn.class.locked = locked

      slot.numText.text = String(num)
      slot.numText.style({
        color: isCurrent
          ? "#ffffff"
          : earned > 0
            ? GOLD_ACCENT
            : locked
              ? "#8a9ec6"
              : "#eef5ff",
      })

      if (earned > 0) {
        slot.starsRow.style({ display: "flex" })
        slot.beaconText.style({ display: "none" })
        slot.lockIcon.style({ display: "none" })
        for (let st = 0; st < 3; st++) {
          slot.starIcons[st].style({
            color: st < earned ? GOLD_ACCENT : STAR_UNEARNED,
          })
        }
      } else if (!locked) {
        slot.starsRow.style({ display: "none" })
        slot.beaconText.style({ display: "flex" })
        slot.beaconText.style({ color: isCurrent ? "#ffffff" : "#8ceaff" })
        slot.lockIcon.style({ display: "none" })
      } else {
        slot.starsRow.style({ display: "none" })
        slot.beaconText.style({ display: "none" })
        slot.lockIcon.style({ display: "flex" })
      }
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

  const openFor = (s: SimState) => {
    currentPage = Math.max(0, Math.min(TOTAL_PAGES - 1, Math.floor(s.levelIndex / PAGE_SIZE)))
    scrollBody.scrollTo(0, false)
    render(s)
  }

  const syncLang = (str: Strings) => {
    mapTitleText.text = str.levelsTitle
    endlessBtnLbl.text = str.endlessBtn
    closeLevelsLbl.text = str.close
  }

  return { widget, card, scrollBody, openFor, render, syncLang }
}
