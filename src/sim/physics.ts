// Pure orbital gravity math and trajectory prediction

import {
  G,
  MAX_LAUNCH_SPEED,
  PREVIEW_STEPS,
  SLING_GAIN,
  SOFTENING_SQ,
  type CrystalBody,
  type PortalPairBody,
  type RepulsorBody,
  type StarBody,
  type WellBody,
} from "./types"

export interface GravityField {
  stars: Pick<StarBody, "x" | "z" | "mass">[]
  wells: Pick<WellBody, "x" | "z" | "mass">[]
  gyroEnabled: boolean
}

export function computeAcceleration(
  x: number,
  z: number,
  field: GravityField,
): { ax: number; az: number } {
  let ax = 0
  let az = 0

  for (const s of field.stars) {
    const dx = s.x - x
    const dz = s.z - z
    const d2 = dx * dx + dz * dz + SOFTENING_SQ
    const invD = 1 / Math.sqrt(d2)
    const f = (G * s.mass * invD) / d2
    ax += dx * f
    az += dz * f
  }

  for (const w of field.wells) {
    const dx = w.x - x
    const dz = w.z - z
    const d2 = dx * dx + dz * dz + SOFTENING_SQ * 1.25
    const invD = 1 / Math.sqrt(d2)
    const f = (G * w.mass * invD) / d2
    ax += dx * f
    az += dz * f
  }

  if (field.gyroEnabled && device.motion.enabled) {
    const g = device.motion.gravity
    ax += g.x * 1.6
    az += g.y * 1.6
  }

  return { ax, az }
}

export function computeCircularVelocity(
  x: number,
  z: number,
  stars: Pick<StarBody, "x" | "z" | "mass">[],
): { vx: number; vz: number } {
  let bestStar = stars[0]
  let bestPull = -1
  for (const s of stars) {
    const d2 = (x - s.x) * (x - s.x) + (z - s.z) * (z - s.z) + 0.5
    const pull = s.mass / d2
    if (pull > bestPull) {
      bestPull = pull
      bestStar = s
    }
  }
  if (!bestStar) return { vx: 2.4, vz: 0 }
  const rx = x - bestStar.x
  const rz = z - bestStar.z
  const r = Math.max(1.5, Math.hypot(rx, rz))
  const speed = Math.min(MAX_LAUNCH_SPEED * 0.85, Math.sqrt((G * bestStar.mass) / r))
  return {
    vx: (-rz / r) * speed,
    vz: (rx / r) * speed,
  }
}

export function computeSlingshotVelocity(
  aimStart: { x: number; z: number },
  aimCurrent: { x: number; z: number },
  stars: Pick<StarBody, "x" | "z" | "mass">[],
): { vx: number; vz: number; powerNorm: number } {
  const dx = aimStart.x - aimCurrent.x
  const dz = aimStart.z - aimCurrent.z
  const dragDist = Math.hypot(dx, dz)
  if (dragDist < 0.45) {
    const circ = computeCircularVelocity(aimStart.x, aimStart.z, stars)
    return { vx: circ.vx, vz: circ.vz, powerNorm: 0.45 }
  }
  let vx = dx * SLING_GAIN
  let vz = dz * SLING_GAIN
  const spd = Math.hypot(vx, vz)
  if (spd > MAX_LAUNCH_SPEED) {
    const k = MAX_LAUNCH_SPEED / spd
    vx *= k
    vz *= k
  }
  return { vx, vz, powerNorm: Math.min(1, spd / MAX_LAUNCH_SPEED) }
}

export interface TrajectoryResult {
  points: Array<[number, number]>
  willHitCrystal: boolean
  hitCrystalIndices: Set<number>
}

export function predictTrajectory(
  start: { x: number; z: number },
  vel: { vx: number; vz: number },
  field: GravityField,
  portals: Pick<PortalPairBody, "ax" | "az" | "bx" | "bz" | "radius">[],
  repulsors: Pick<RepulsorBody, "x" | "z" | "radius">[],
  crystals: Pick<CrystalBody, "x" | "z">[],
): TrajectoryResult {
  let px = start.x
  let pz = start.z
  let vx = vel.vx
  let vz = vel.vz
  let portalCd = 0
  const subDt = 0.062

  const points: Array<[number, number]> = []
  const hitCrystalIndices = new Set<number>()
  let willHitCrystal = false

  for (let i = 0; i < PREVIEW_STEPS; i++) {
    for (let sub = 0; sub < 2; sub++) {
      if (portalCd > 0) portalCd -= subDt
      const a1 = computeAcceleration(px, pz, field)
      const mx = px + vx * subDt * 0.5
      const mz = pz + vz * subDt * 0.5
      const a2 = computeAcceleration(mx, mz, field)
      vx += a2.ax * subDt
      vz += a2.az * subDt
      px += vx * subDt + 0.5 * a1.ax * subDt * subDt * 0.25
      pz += vz * subDt + 0.5 * a1.az * subDt * subDt * 0.25

      if (portalCd <= 0) {
        for (const pt of portals) {
          const dA = Math.hypot(px - pt.ax, pz - pt.az)
          const dB = Math.hypot(px - pt.bx, pz - pt.bz)
          if (dA < pt.radius) {
            const spd = Math.hypot(vx, vz) || 1
            px = pt.bx + (vx / spd) * (pt.radius + 0.35)
            pz = pt.bz + (vz / spd) * (pt.radius + 0.35)
            portalCd = 0.55
            break
          } else if (dB < pt.radius) {
            const spd = Math.hypot(vx, vz) || 1
            px = pt.ax + (vx / spd) * (pt.radius + 0.35)
            pz = pt.az + (vz / spd) * (pt.radius + 0.35)
            portalCd = 0.55
            break
          }
        }
      }

      for (const r of repulsors) {
        const rx = px - r.x
        const rz = pz - r.z
        const dist = Math.hypot(rx, rz)
        if (dist < r.radius + 0.32 && dist > 1e-4) {
          const nx = rx / dist
          const nz = rz / dist
          const vn = vx * nx + vz * nz
          if (vn < 0) {
            vx -= 2.04 * vn * nx
            vz -= 2.04 * vn * nz
          }
          px = r.x + nx * (r.radius + 0.34)
          pz = r.z + nz * (r.radius + 0.34)
        }
      }

      for (let ci = 0; ci < crystals.length; ci++) {
        const c = crystals[ci]
        if (Math.hypot(px - c.x, pz - c.z) < 1.12) {
          willHitCrystal = true
          hitCrystalIndices.add(ci)
        }
      }
    }

    points.push([px, pz])
  }

  return { points, willHitCrystal, hitCrystalIndices }
}
