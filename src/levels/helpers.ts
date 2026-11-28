// Crystal ring and constellation edge helpers

import type { CrystalDef } from "./types"

export function ringCrystals(
  count: number,
  radius: number,
  startDeg = 0,
  noteOffset = 2,
  orbitSpeed = 0,
): CrystalDef[] {
  const out: CrystalDef[] = []
  for (let i = 0; i < count; i++) {
    const a = ((startDeg + (i * 360) / count) * Math.PI) / 180
    out.push({
      x: Number((Math.cos(a) * radius).toFixed(2)),
      z: Number((Math.sin(a) * radius).toFixed(2)),
      noteIdx: noteOffset + i,
      orbitSpeed: orbitSpeed || undefined,
    })
  }
  return out
}

export function loopEdges(count: number, offset = 0): [number, number][] {
  const e: [number, number][] = []
  for (let i = 0; i < count; i++) {
    e.push([offset + i, offset + ((i + 1) % count)])
  }
  return e
}

export function starEdges(count: number, step = 2, offset = 0): [number, number][] {
  const e: [number, number][] = []
  for (let i = 0; i < count; i++) {
    e.push([offset + i, offset + ((i + step) % count)])
  }
  return e
}
