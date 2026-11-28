// Skybox and nebula palettes

export interface CosmicTheme {
  skybox: string
  nebulaA: [number, number, number, number]
  nebulaB: [number, number, number, number]
  nebulaC: [number, number, number, number]
}

export const COSMIC_THEMES: CosmicTheme[] = [
  // 0: sapphire indigo (levels 1..10)
  {
    skybox: "#040717",
    nebulaA: [0.16, 0.34, 0.85, 0.42],
    nebulaB: [0.44, 0.18, 0.76, 0.34],
    nebulaC: [0.1, 0.56, 0.74, 0.24],
  },
  // 1: amethyst nebula (levels 11..20)
  {
    skybox: "#09051a",
    nebulaA: [0.58, 0.18, 0.86, 0.42],
    nebulaB: [0.22, 0.28, 0.82, 0.34],
    nebulaC: [0.82, 0.26, 0.58, 0.26],
  },
  // 2: aurora teal (levels 21..28)
  {
    skybox: "#030f18",
    nebulaA: [0.08, 0.64, 0.68, 0.4],
    nebulaB: [0.14, 0.32, 0.78, 0.34],
    nebulaC: [0.24, 0.74, 0.54, 0.24],
  },
  // 3: deep plum space (levels 29..39)
  {
    skybox: "#110516",
    nebulaA: [0.76, 0.2, 0.52, 0.4],
    nebulaB: [0.34, 0.14, 0.68, 0.36],
    nebulaC: [0.9, 0.48, 0.24, 0.24],
  },
  // 4: golden supernova (levels 40..49 and secrets)
  {
    skybox: "#090818",
    nebulaA: [0.86, 0.54, 0.18, 0.38],
    nebulaB: [0.2, 0.34, 0.82, 0.34],
    nebulaC: [0.64, 0.24, 0.84, 0.28],
  },
]

export function themeIndexForLevel(levelNumber: number, secretIdx: number | null): number {
  if (secretIdx !== null) return 4
  if (levelNumber <= 10) return 0
  if (levelNumber <= 20) return 1
  if (levelNumber <= 28) return 2
  if (levelNumber <= 39) return 3
  return 4
}
