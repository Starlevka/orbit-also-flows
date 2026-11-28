// Musical scales, note names, and pitch math

export interface CosmicScale {
  id: string
  name: string
  subtitle: string
  /** Semitone offsets relative to D4 (base of chime_bell.wav & harp_pluck.wav). */
  semitones: number[]
  /** Pitch multiplier for ambient_pad.wav (base D) to match this scale's root. */
  dronePitch: number
  /** Accent palette [R, G, B] for planets launched in this scale. */
  palette: [number, number, number][]
  /** Matching hex colors for UI accents and trails. */
  hexColors: string[]
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

export const COSMIC_SCALES: CosmicScale[] = [
  {
    id: "cosmos",
    name: "Космос",
    subtitle: "D Пентатоника",
    semitones: [-12, -5, 0, 2, 4, 7, 9, 12, 14, 16, 19],
    dronePitch: 1.0,
    palette: [
      [0.35, 0.88, 1.0],
      [0.68, 0.45, 1.0],
      [1.0, 0.62, 0.35],
      [0.32, 0.96, 0.72],
      [1.0, 0.42, 0.76],
    ],
    hexColors: ["#59e0ff", "#ad73ff", "#ff9e59", "#52f5b8", "#ff6bc2"],
  },
  {
    id: "crystal",
    name: "Кристалл",
    subtitle: "F Лидийский",
    semitones: [-9, -2, 3, 5, 7, 9, 10, 15, 17, 19, 21],
    dronePitch: Math.pow(2, 3 / 12),
    palette: [
      [0.45, 0.95, 1.0],
      [0.52, 0.68, 1.0],
      [0.95, 0.85, 0.42],
      [0.72, 0.52, 1.0],
      [0.38, 1.0, 0.86],
    ],
    hexColors: ["#73f2ff", "#85adff", "#f2d96b", "#b885ff", "#61ffdb"],
  },
  {
    id: "nebula",
    name: "Туманность",
    subtitle: "A Минор",
    semitones: [-5, 0, 2, 5, 7, 10, 12, 14, 17, 19, 22],
    dronePitch: Math.pow(2, -5 / 12),
    palette: [
      [1.0, 0.48, 0.66],
      [0.78, 0.42, 1.0],
      [1.0, 0.74, 0.38],
      [0.42, 0.78, 1.0],
      [0.98, 0.42, 0.42],
    ],
    hexColors: ["#ff7aa8", "#c76bff", "#ffbd61", "#6bc7ff", "#fa6b6b"],
  },
]

export function semitoneToPitch(semitones: number): number {
  return Math.pow(2, semitones / 12)
}

/** Pick a musical pitch ratio from the active scale for a given index (wraps gracefully). */
export function scalePitch(scale: CosmicScale, index: number, baseOffsetSemitones = 0): number {
  const n = scale.semitones.length
  const safeIdx = ((index % n) + n) % n
  return semitoneToPitch(scale.semitones[safeIdx] + baseOffsetSemitones)
}

/** Convert a scale note index into a human-readable musical note label like "D4" or "F#5". */
export function scaleNoteName(scale: CosmicScale, index: number): string {
  const n = scale.semitones.length
  const safeIdx = ((index % n) + n) % n
  // D4 = MIDI 62
  const midi = 62 + scale.semitones[safeIdx]
  const name = NOTE_NAMES[((midi % 12) + 12) % 12]
  const octave = Math.floor(midi / 12) - 1
  return `${name}${octave}`
}
