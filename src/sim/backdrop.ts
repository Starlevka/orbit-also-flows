// Cosmic backdrop: Canvas nebula clouds, astrolabe rings, and instanced starfield

import { createCompassCrossGeometry, createTorusGeometry } from "./geometry"
import { COSMIC_THEMES } from "./themes"

export class CosmicBackdrop {
  private readonly scene: Scene
  private readonly nebulaRoot: Node
  private readonly ringRoot: Node
  private readonly nebulaMats: Material[] = []
  private readonly nebulaPlanes: Mesh[] = []
  private currentThemeIdx = -1

  constructor(scene: Scene) {
    this.scene = scene
    this.nebulaRoot = new Node()
    this.ringRoot = new Node()
    scene.add(this.nebulaRoot, this.ringRoot)

    this.buildNebulaLayers()
    this.buildAstrolabeRings()
    this.buildInstancedStars()
    this.applyTheme(0)
  }

  private buildNebulaLayers(): void {
    const nebCanvas = new Canvas(256, 256)
    const grad = nebCanvas.createRadialGradient(128, 128, 6, 128, 128, 124)
    grad.addColorStop(0.0, "rgba(255, 255, 255, 1.0)")
    grad.addColorStop(0.32, "rgba(255, 255, 255, 0.52)")
    grad.addColorStop(0.68, "rgba(255, 255, 255, 0.14)")
    grad.addColorStop(1.0, "rgba(255, 255, 255, 0.0)")
    nebCanvas.fillStyle = grad
    nebCanvas.fillRect(0, 0, 256, 256)

    const planeGeo = Geometry.plane({ normal: [0, 1, 0] })
    const layouts: Array<{ pos: [number, number, number]; scale: [number, number, number] }> = [
      { pos: [-7, -14, -6], scale: [46, 1, 38] },
      { pos: [9, -18, 7], scale: [44, 1, 40] },
      { pos: [0, -23, 0], scale: [64, 1, 56] },
    ]
    for (const nl of layouts) {
      const mat = Material.unlit({
        color: [0.2, 0.4, 0.85, 0.35],
        map: nebCanvas,
        transparent: true,
        depthWrite: false,
        doubleSided: true,
      })
      const m = Mesh.from(planeGeo, { material: mat, position: nl.pos, scale: nl.scale })
      this.nebulaRoot.add(m)
      this.nebulaMats.push(mat)
      this.nebulaPlanes.push(m)
    }
  }

  private buildAstrolabeRings(): void {
    const ringConfigs = [
      { r: 4.0, tube: 0.022, emissive: [0.22, 0.42, 0.95] as [number, number, number] },
      { r: 7.4, tube: 0.024, emissive: [0.25, 0.34, 0.82] as [number, number, number] },
      { r: 10.8, tube: 0.02, emissive: [0.18, 0.24, 0.62] as [number, number, number] },
    ]
    for (const rc of ringConfigs) {
      const geo = createTorusGeometry(rc.r, rc.tube, 72, 6)
      const mat = Material.lit({
        color: "#1b2852",
        roughness: 0.4,
        metallic: 0.3,
        emissive: rc.emissive,
      })
      const ring = Mesh.from(geo, { material: mat, position: [0, -0.22, 0] })
      this.ringRoot.add(ring)
    }

    const compassMat = Material.lit({
      color: "#1a2548",
      roughness: 0.5,
      metallic: 0.2,
      emissive: [0.14, 0.22, 0.52],
      doubleSided: true,
    })
    const compass = Mesh.from(createCompassCrossGeometry(2.1, 11.2, 0.024), {
      material: compassMat,
      position: [0, -0.24, 0],
    })
    this.ringRoot.add(compass)
  }

  private buildInstancedStars(): void {
    const starGeo = Geometry.sphere({ radius: 0.11, widthSegments: 6, heightSegments: 5 })
    const starMats = [
      Material.lit({ color: "#ffffff", emissive: [1.9, 2.1, 2.8] }),
      Material.lit({ color: "#ffe7c2", emissive: [2.4, 1.8, 1.1] }),
      Material.lit({ color: "#b5dcff", emissive: [1.2, 2.0, 3.0] }),
      Material.lit({ color: "#e5c2ff", emissive: [2.0, 1.2, 2.8] }),
    ]

    let seed = 1337
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }

    const perBatch = 40
    for (let b = 0; b < starMats.length; b++) {
      const inst = new InstancedMesh(starGeo, perBatch, { material: starMats[b] })
      inst.setShadows(false, false)
      for (let i = 0; i < perBatch; i++) {
        const theta = rand() * Math.PI * 2
        const phi = Math.acos(2 * rand() - 1)
        const dist = 36 + rand() * 44
        const sx = dist * Math.sin(phi) * Math.cos(theta)
        const sy = dist * Math.cos(phi) - 6
        const sz = dist * Math.sin(phi) * Math.sin(theta)
        const sc = 0.5 + rand() * 1.45
        inst.setAt(i, { position: [sx, sy, sz], scale: sc })
      }
      inst.commit()
      this.scene.add(inst)
    }
  }

  applyTheme(themeIdx: number): void {
    const safeIdx = ((themeIdx % COSMIC_THEMES.length) + COSMIC_THEMES.length) % COSMIC_THEMES.length
    if (this.currentThemeIdx === safeIdx) return
    this.currentThemeIdx = safeIdx
    const th = COSMIC_THEMES[safeIdx]
    this.scene.skybox = th.skybox
    if (this.nebulaMats.length >= 3) {
      this.nebulaMats[0].color = th.nebulaA
      this.nebulaMats[1].color = th.nebulaB
      this.nebulaMats[2].color = th.nebulaC
    }
  }

  update(elapsed: number, arenaScale: number): void {
    this.ringRoot.scale = [arenaScale, 1, arenaScale]
    this.nebulaRoot.scale = [arenaScale, 1, arenaScale]
    if (this.nebulaPlanes.length >= 3) {
      this.nebulaPlanes[0].eulerAngles = [0, elapsed * 1.4, 0]
      this.nebulaPlanes[1].eulerAngles = [0, -elapsed * 1.1, 0]
      this.nebulaPlanes[2].eulerAngles = [0, elapsed * 0.6, 0]
    }
  }
}
