// 3D entity factory with shared geometries and pooled materials

import type { CosmicScale } from "../core/scales"
import { createCrystalGeometry, createTorusGeometry } from "./geometry"
import type {
  ConstellationEdge,
  CrystalBody,
  PlanetBody,
  PortalPairBody,
  RepulsorBody,
  Shockwave,
  StarBody,
  WellBody,
} from "./types"

export class EntityFactory {
  readonly crystalGeo: Geometry
  readonly crystalHaloGeo: Geometry
  readonly shockwaveGeo: Geometry
  readonly wellRingGeo: Geometry
  readonly repulsorRingGeo: Geometry
  readonly starRingGeo: Geometry
  readonly planetRingGeo: Geometry
  readonly portalRingGeo: Geometry
  readonly beamGeo: Geometry

  readonly crystalDormantMat: Material
  readonly crystalLitMat: Material
  readonly haloDormantMat: Material
  readonly haloLitMat: Material
  readonly edgeDormantMat: Material
  readonly edgeLitMat: Material
  private readonly isMobile: boolean

  constructor(isMobile = false) {
    this.isMobile = isMobile
    const segT = isMobile ? 22 : 32
    this.crystalGeo = createCrystalGeometry(0.44, 0.92, 6)
    this.crystalHaloGeo = createTorusGeometry(0.72, 0.026, segT, 6)
    this.shockwaveGeo = createTorusGeometry(1.0, 0.045, isMobile ? 24 : 36, 6)
    this.wellRingGeo = createTorusGeometry(1.05, 0.032, segT, 6)
    this.repulsorRingGeo = createTorusGeometry(0.88, 0.045, segT, 6)
    this.starRingGeo = createTorusGeometry(1.48, 0.03, isMobile ? 28 : 40, 6)
    this.planetRingGeo = createTorusGeometry(0.56, 0.026, isMobile ? 18 : 26, 6)
    this.portalRingGeo = createTorusGeometry(0.9, 0.055, segT, 6)
    this.beamGeo = Geometry.box([1, 1, 1])

    this.crystalDormantMat = Material.lit({
      color: "#3f9cff",
      roughness: 0.14,
      metallic: 0.38,
      emissive: [0.35, 0.95, 2.25],
    })
    this.crystalLitMat = Material.lit({
      color: "#fff5d1",
      roughness: 0.1,
      metallic: 0.25,
      emissive: [3.8, 2.85, 1.15],
    })
    this.haloDormantMat = Material.lit({
      color: "#6ec8ff",
      roughness: 0.2,
      metallic: 0.5,
      emissive: [0.45, 1.35, 2.6],
    })
    this.haloLitMat = Material.lit({
      color: "#ffe69e",
      roughness: 0.16,
      metallic: 0.4,
      emissive: [3.6, 2.7, 1.0],
    })
    this.edgeDormantMat = Material.lit({
      color: "#15254d",
      roughness: 0.5,
      metallic: 0.2,
      emissive: [0.1, 0.24, 0.58],
    })
    this.edgeLitMat = Material.lit({
      color: "#fff4cc",
      roughness: 0.12,
      metallic: 0.2,
      emissive: [3.5, 2.65, 0.92],
    })
  }

  createBurstEmitter(colorHex: string, emissive: number): Particles {
    return new Particles({
      maxParticles: this.isMobile ? 120 : 360,
      rate: 0,
      space: "world",
      blend: "add",
      emissive,
      soft: !this.isMobile,
      shape: { type: "sphere", radius: 0.22 },
      startVelocity: { speed: { min: 1.8, max: 6.0 } },
      drag: 2.1,
      lifetime: { min: 0.42, max: 1.05 },
      size: curve(0.32).to(0.02),
      opacity: curve(1).to(0),
      color: colorCurve(colorHex).from("#ffffff").to(colorHex),
    })
  }

  createShockwavePool(scene: Scene, count = 6): Shockwave[] {
    const pool: Shockwave[] = []
    for (let i = 0; i < count; i++) {
      const mat = Material.unlit({
        color: [1, 0.88, 0.55, 0.9],
        transparent: true,
        depthWrite: false,
      })
      const mesh = Mesh.from(this.shockwaveGeo, { material: mat })
      mesh.visible = false
      scene.add(mesh)
      pool.push({
        mesh,
        mat,
        rgb: [1, 0.88, 0.55],
        age: 0,
        duration: 0.58,
        maxScale: 3.1,
        active: false,
      })
    }
    return pool
  }

  createStar(
    worldRoot: Node,
    x: number,
    z: number,
    mass: number,
    radius: number,
    color?: [number, number, number],
  ): StarBody {
    const root = new Node()
    root.position = [x, 0, z]
    worldRoot.add(root)

    const em = color ?? [4.8, 2.7, 1.05]
    const isBlue = Boolean(color && color[2] > color[0])
    const coreMat = Material.lit({
      color: "#fff4d6",
      roughness: 0.15,
      metallic: 0.1,
      emissive: em,
    })
    const core = Mesh.sphere({ radius, widthSegments: 22, heightSegments: 14, material: coreMat })
    root.add(core)

    const ringMatA = Material.lit({
      color: "#ffdf9e",
      roughness: 0.2,
      metallic: 0.6,
      emissive: [em[0] * 0.55, em[1] * 0.55, em[2] * 0.55],
    })
    const ringA = Mesh.from(this.starRingGeo, { material: ringMatA, scale: radius / 1.15 })
    ringA.eulerAngles = [24, 0, 12]
    root.add(ringA)

    const ringMatB = Material.lit({
      color: "#9fd8ff",
      roughness: 0.2,
      metallic: 0.6,
      emissive: [em[0] * 0.35, em[1] * 0.45, em[2] * 0.7],
    })
    const ringB = Mesh.from(this.starRingGeo, {
      material: ringMatB,
      scale: (radius / 1.15) * 1.24,
    })
    ringB.eulerAngles = [-34, 40, -18]
    root.add(ringB)

    const wind = new Particles({
      maxParticles: this.isMobile ? 16 : 48,
      rate: this.isMobile ? 4 : 8,
      space: "world",
      blend: "add",
      emissive: 2.3,
      soft: !this.isMobile,
      shape: { type: "sphere", radius: radius * 1.12, thickness: 0.25 },
      startVelocity: { speed: { min: 0.22, max: 0.65 } },
      drag: 0.4,
      lifetime: { min: 1.4, max: 2.5 },
      size: curve(0.2).to(0.01),
      opacity: curve(0.65).fade(0.15, 0.55),
      color: colorCurve(isBlue ? "#7fd8ff" : "#ffd685")
        .from("#ffffff")
        .to(isBlue ? "#5895ff" : "#ff8c42"),
    })
    root.add(wind)

    const light = Light.point({
      intensity: 58000,
      range: 42,
      color: isBlue ? "#9ad4ff" : "#ffd8a4",
    })
    light.position = [0, 1.2, 0]
    root.add(light)

    return {
      x,
      z,
      mass,
      radius,
      root,
      ringA,
      ringB,
      core,
      light,
      wind,
      flare: 0,
      lastLightIntensity: 58000,
    }
  }

  createCrystal(
    worldRoot: Node,
    x: number,
    z: number,
    noteIdx: number,
    orbitSpeed = 0,
    orbitCx = 0,
    orbitCz = 0,
  ): CrystalBody {
    const root = new Node()
    root.position = [x, 0, z]
    worldRoot.add(root)

    const mesh = Mesh.from(this.crystalGeo, { material: this.crystalDormantMat })
    const halo = Mesh.from(this.crystalHaloGeo, { material: this.haloDormantMat })
    halo.eulerAngles = [18, 0, 0]
    root.add(mesh, halo)

    const dx = x - orbitCx
    const dz = z - orbitCz
    return {
      x,
      z,
      noteIdx,
      orbitSpeed,
      orbitRadius: Math.hypot(dx, dz),
      orbitAngle: Math.atan2(dz, dx),
      orbitCx,
      orbitCz,
      lit: false,
      previewTarget: false,
      cooldown: 0,
      pulse: 0,
      phase: noteIdx * 0.9,
      root,
      mesh,
      halo,
    }
  }

  createConstellationEdge(
    worldRoot: Node,
    crystals: CrystalBody[],
    a: number,
    b: number,
  ): ConstellationEdge | null {
    const ca = crystals[a]
    const cb = crystals[b]
    if (!ca || !cb) return null

    const dx = cb.x - ca.x
    const dz = cb.z - ca.z
    const length = Math.hypot(dx, dz)
    if (length < 0.1) return null

    const midX = (ca.x + cb.x) * 0.5
    const midZ = (ca.z + cb.z) * 0.5
    const yawDeg = (Math.atan2(dx, dz) * 180) / Math.PI

    const mesh = Mesh.from(this.beamGeo, {
      material: this.edgeDormantMat,
      position: [midX, -0.05, midZ],
      eulerAngles: [0, yawDeg, 0],
      scale: [0.032, 0.02, length],
    })
    worldRoot.add(mesh)

    return { a, b, lit: false, pulse: 0, length, midX, midZ, mesh }
  }

  createPortalPair(
    worldRoot: Node,
    ax: number,
    az: number,
    bx: number,
    bz: number,
    radius: number,
  ): PortalPairBody {
    const buildEnd = (
      x: number,
      z: number,
      primaryEm: [number, number, number],
      secondaryEm: [number, number, number],
      coreHex: string,
    ) => {
      const root = new Node()
      root.position = [x, 0, z]
      worldRoot.add(root)

      const mat1 = Material.lit({
        color: coreHex,
        roughness: 0.14,
        metallic: 0.45,
        emissive: primaryEm,
      })
      const mat2 = Material.lit({
        color: "#ffffff",
        roughness: 0.15,
        metallic: 0.35,
        emissive: secondaryEm,
      })
      const coreMat = Material.lit({
        color: "#09081a",
        roughness: 0.08,
        metallic: 0.9,
        emissive: [primaryEm[0] * 0.3, primaryEm[1] * 0.3, primaryEm[2] * 0.3],
      })

      const sc = radius / 0.9
      const ring1 = Mesh.from(this.portalRingGeo, { material: mat1, scale: sc })
      const ring2 = Mesh.from(this.portalRingGeo, { material: mat2, scale: sc * 0.68 })
      ring2.eulerAngles = [38, 0, 22]
      const core = Mesh.sphere({
        radius: radius * 0.34,
        widthSegments: 14,
        heightSegments: 10,
        material: coreMat,
      })
      root.add(ring1, ring2, core)
      return { root, ring1, ring2 }
    }

    const endA = buildEnd(ax, az, [0.4, 3.6, 4.2], [1.2, 4.2, 4.5], "#45f0ff")
    const endB = buildEnd(bx, bz, [3.8, 0.7, 4.2], [4.2, 1.5, 4.5], "#f066ff")

    return {
      ax,
      az,
      bx,
      bz,
      radius,
      pulseA: 0,
      pulseB: 0,
      rootA: endA.root,
      rootB: endB.root,
      ringA1: endA.ring1,
      ringA2: endA.ring2,
      ringB1: endB.ring1,
      ringB2: endB.ring2,
    }
  }

  createWell(worldRoot: Node, x: number, z: number, mass: number, fixed: boolean): WellBody {
    const root = new Node()
    root.position = [x, 0, z]
    worldRoot.add(root)

    const coreMat = Material.lit({
      color: "#12082b",
      roughness: 0.08,
      metallic: 0.9,
      emissive: [0.75, 0.28, 2.4],
    })
    const core = Mesh.sphere({
      radius: 0.52,
      widthSegments: 16,
      heightSegments: 12,
      material: coreMat,
    })

    const ringMatA = Material.lit({
      color: "#b784ff",
      roughness: 0.18,
      metallic: 0.5,
      emissive: [1.6, 0.72, 3.8],
    })
    const ringA = Mesh.from(this.wellRingGeo, { material: ringMatA })
    ringA.eulerAngles = [28, 0, 0]

    const ringMatB = Material.lit({
      color: "#6ea4ff",
      roughness: 0.18,
      metallic: 0.5,
      emissive: [0.75, 1.15, 3.2],
    })
    const ringB = Mesh.from(this.wellRingGeo, { material: ringMatB, scale: 0.72 })
    ringB.eulerAngles = [-42, 30, 0]

    root.add(core, ringA, ringB)
    return { x, z, mass, fixed, root, ringA, ringB }
  }

  createRepulsor(
    worldRoot: Node,
    x: number,
    z: number,
    radius: number,
    fixed: boolean,
  ): RepulsorBody {
    const root = new Node()
    root.position = [x, 0, z]
    worldRoot.add(root)

    const coreMat = Material.lit({
      color: "#4bf5b8",
      roughness: 0.15,
      metallic: 0.55,
      emissive: [0.45, 2.6, 1.85],
    })
    const core = Mesh.sphere({
      radius: radius * 0.62,
      widthSegments: 16,
      heightSegments: 12,
      material: coreMat,
    })

    const ringMat = Material.lit({
      color: "#b3ffe0",
      roughness: 0.15,
      metallic: 0.4,
      emissive: [0.9, 3.3, 2.3],
    })
    const ring = Mesh.from(this.repulsorRingGeo, { material: ringMat, scale: radius / 0.85 })
    root.add(core, ring)

    return { x, z, radius, fixed, pulse: 0, root, core, ring }
  }

  createPlanet(
    worldRoot: Node,
    x: number,
    z: number,
    vx: number,
    vz: number,
    colorIdx: number,
    scale: CosmicScale,
  ): { body: PlanetBody; rgb: [number, number, number] } {
    const ci = ((colorIdx % scale.palette.length) + scale.palette.length) % scale.palette.length
    const rgb = scale.palette[ci]
    const hex = scale.hexColors[ci]

    const node = new Node()
    node.position = [x, 0, z]
    worldRoot.add(node)

    const mat = Material.lit({
      color: hex,
      roughness: 0.16,
      metallic: 0.62,
      emissive: [rgb[0] * 2.4, rgb[1] * 2.4, rgb[2] * 2.4],
    })
    const radius = 0.31 + (ci % 3) * 0.035
    const mesh = Mesh.sphere({ radius, widthSegments: 16, heightSegments: 12, material: mat })
    node.add(mesh)

    let ring: Mesh | undefined
    if (ci % 2 === 1) {
      const rMat = Material.lit({
        color: "#ffffff",
        roughness: 0.2,
        metallic: 0.4,
        emissive: [rgb[0] * 2.0, rgb[1] * 2.0, rgb[2] * 2.0],
      })
      ring = Mesh.from(this.planetRingGeo, { material: rMat, scale: radius / 0.33 })
      ring.eulerAngles = [26, 0, -18]
      node.add(ring)
    }

    const trail = new Trail({
      time: this.isMobile ? 1.85 : 2.4,
      width: curve(0.24).to(0.01),
      minDistance: this.isMobile ? 0.16 : 0.09,
      maxPoints: this.isMobile ? 64 : 148,
      smooth: !this.isMobile,
      blend: "add",
      emissive: 2.35,
      color: colorCurve(hex).from("#ffffff").to(hex),
      opacity: curve(0.92).to(0),
    })
    node.add(trail)

    return {
      rgb,
      body: {
        x,
        z,
        vx,
        vz,
        radius,
        age: 0,
        phase: ci * 1.3 + x * 0.25,
        colorIdx: ci,
        starCooldown: 0.6,
        conjunctionCooldown: 0.5,
        portalCooldown: 0.25,
        resumeTrailFrames: 0,
        crystalsLitCount: 0,
        node,
        mesh,
        ring,
        trail,
      },
    }
  }
}
