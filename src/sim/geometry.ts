// Procedural 3D geometries: torus rings, faceted crystals, and compass cross

export function createTorusGeometry(
  majorRadius: number,
  minorRadius: number,
  radialSegments = 48,
  tubularSegments = 12,
): Geometry {
  const verts: number[] = []
  const norms: number[] = []
  const uvs: number[] = []
  const idx: number[] = []

  for (let i = 0; i <= radialSegments; i++) {
    const u = (i / radialSegments) * Math.PI * 2
    const cu = Math.cos(u)
    const su = Math.sin(u)

    for (let j = 0; j <= tubularSegments; j++) {
      const v = (j / tubularSegments) * Math.PI * 2
      const cv = Math.cos(v)
      const sv = Math.sin(v)

      const r = majorRadius + minorRadius * cv
      const x = r * cu
      const y = minorRadius * sv
      const z = r * su

      verts.push(x, y, z)
      norms.push(cv * cu, sv, cv * su)
      uvs.push(i / radialSegments, j / tubularSegments)
    }
  }

  const stride = tubularSegments + 1
  for (let i = 0; i < radialSegments; i++) {
    for (let j = 0; j < tubularSegments; j++) {
      const a = i * stride + j
      const b = (i + 1) * stride + j
      const c = (i + 1) * stride + (j + 1)
      const d = i * stride + (j + 1)
      idx.push(a, d, b, b, d, c)
    }
  }

  return new Geometry(
    new Float32Array(verts),
    new Float32Array(norms),
    new Uint16Array(idx),
    new Float32Array(uvs),
  )
}

/** Sharply faceted double-pyramid crystal (6-sided bipyramid) with crisp flat face normals. */
export function createCrystalGeometry(radius = 0.45, halfHeight = 0.85, sides = 6): Geometry {
  const verts: number[] = []
  const norms: number[] = []
  const uvs: number[] = []
  const idx: number[] = []

  const top: [number, number, number] = [0, halfHeight, 0]
  const bot: [number, number, number] = [0, -halfHeight, 0]
  const ring: [number, number, number][] = []
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2
    ring.push([Math.cos(a) * radius, 0, Math.sin(a) * radius])
  }

  let vi = 0
  const pushTri = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
  ) => {
    const ux = p1[0] - p0[0]
    const uy = p1[1] - p0[1]
    const uz = p1[2] - p0[2]
    const vx = p2[0] - p0[0]
    const vy = p2[1] - p0[1]
    const vz = p2[2] - p0[2]
    let nx = uy * vz - uz * vy
    let ny = uz * vx - ux * vz
    let nz = ux * vy - uy * vx
    const len = Math.hypot(nx, ny, nz) || 1
    nx /= len
    ny /= len
    nz /= len

    verts.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2])
    norms.push(nx, ny, nz, nx, ny, nz, nx, ny, nz)
    uvs.push(0.5, 1, 0, 0, 1, 0)
    idx.push(vi, vi + 1, vi + 2)
    vi += 3
  }

  for (let i = 0; i < sides; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % sides]
    // Top facet (outward normal)
    pushTri(top, b, a)
    // Bottom facet (outward normal)
    pushTri(bot, a, b)
  }

  return new Geometry(
    new Float32Array(verts),
    new Float32Array(norms),
    new Uint16Array(idx),
    new Float32Array(uvs),
  )
}

/** Flat astrolabe spoke ticks ring for depth cues on the orbital plane. */
export function createCompassCrossGeometry(innerR: number, outerR: number, halfWidth = 0.028): Geometry {
  const verts: number[] = []
  const norms: number[] = []
  const uvs: number[] = []
  const idx: number[] = []
  let vi = 0

  const addSpoke = (angle: number) => {
    const ca = Math.cos(angle)
    const sa = Math.sin(angle)
    const px = -sa * halfWidth
    const pz = ca * halfWidth

    const x0 = ca * innerR
    const z0 = sa * innerR
    const x1 = ca * outerR
    const z1 = sa * outerR

    verts.push(
      x0 - px, 0, z0 - pz,
      x0 + px, 0, z0 + pz,
      x1 + px, 0, z1 + pz,
      x1 - px, 0, z1 - pz,
    )
    for (let k = 0; k < 4; k++) norms.push(0, 1, 0)
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1)
    idx.push(vi, vi + 2, vi + 1, vi, vi + 3, vi + 2)
    vi += 4
  }

  for (let i = 0; i < 8; i++) {
    addSpoke((i / 8) * Math.PI * 2)
  }

  return new Geometry(
    new Float32Array(verts),
    new Float32Array(norms),
    new Uint16Array(idx),
    new Float32Array(uvs),
  )
}
