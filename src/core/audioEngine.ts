// Spatial stereo audio engine with reverb, volume persistence, and overlap control

import { COSMIC_SCALES, scaleNoteName, scalePitch, type CosmicScale } from "./scales"

const STORAGE_VOLUME = "orbit_flows_vol_v1"

export class AudioEngine {
  private bell: Sound | null = null
  private harp: Sound | null = null
  private crystal: Sound | null = null
  private launch: Sound | null = null
  private victory: Sound | null = null
  private pad: Sound | null = null
  private padVoice: Voice | null = null
  private victoryVoice: Voice | null = null

  private _volume = 0.85
  private _muted = false
  private _ready = false
  private _loading: Promise<void> | null = null
  private lastBellAt = 0
  private lastHarpAt = 0
  private lastCrystalAt = 0
  private lastLaunchAt = 0
  private scaleIndex = 0

  constructor() {
    try {
      const saved = localStorage.getItem(STORAGE_VOLUME)
      if (saved !== null) {
        const v = Number(saved)
        if (Number.isFinite(v)) {
          this._volume = Math.max(0, Math.min(1, v))
          this._muted = this._volume <= 0.005
        }
      }
    } catch {
      // ignore
    }
  }

  get volume(): number {
    return this._volume
  }

  get muted(): boolean {
    return this._muted || this._volume <= 0.005
  }

  get scale(): CosmicScale {
    return COSMIC_SCALES[this.scaleIndex]
  }

  get scaleIdx(): number {
    return this.scaleIndex
  }

  setScale(index: number): CosmicScale {
    this.scaleIndex = ((index % COSMIC_SCALES.length) + COSMIC_SCALES.length) % COSMIC_SCALES.length
    if (this.padVoice) {
      this.padVoice.pitch = this.scale.dronePitch
    }
    return this.scale
  }

  nextScale(): CosmicScale {
    return this.setScale(this.scaleIndex + 1)
  }

  setVolume(value: number): void {
    const clamped = Math.max(0, Math.min(1, Math.round(value * 100) / 100))
    this._volume = clamped
    this._muted = clamped <= 0.005
    try {
      localStorage.setItem(STORAGE_VOLUME, String(clamped))
    } catch {
      // ignore
    }
    this.applyBusLevels()
  }

  setMuted(muted: boolean): void {
    this._muted = muted
    if (!muted && this._volume <= 0.005) {
      this._volume = 0.85
    }
    this.applyBusLevels()
  }

  private applyBusLevels(): void {
    if (!audio.supported) return
    const isSilent = this._muted || this._volume <= 0.005
    audio.master.muted = false
    audio.master.volume = 1.0
    const sfx = audio.bus("sfx")
    const music = audio.bus("music")
    sfx.muted = isSilent
    music.muted = isSilent
    sfx.volume = 1.0 * this._volume
    music.volume = 0.32 * this._volume
  }

  toggleMute(): boolean {
    this.setMuted(!this._muted)
    return this._muted
  }

  stopSfx(fade = 0.1): void {
    if (!audio.supported || !this._ready) return
    if (this.victoryVoice && this.victoryVoice.playing) {
      this.victoryVoice.stop({ fade: Math.min(0.08, fade) })
      this.victoryVoice = null
    }
    audio.bus("sfx").stopAll(fade)
  }

  init(): Promise<void> {
    if (this._ready) {
      this.applyBusLevels()
      this.ensurePadRunning()
      return Promise.resolve()
    }
    if (this._loading) return this._loading
    if (!audio.supported) return Promise.resolve()

    this._loading = this.loadAll().finally(() => {
      this._loading = null
    })
    return this._loading
  }

  private async loadAll(): Promise<void> {
    try {
      audio.master.muted = false
      audio.master.volume = 1.0

      const sfx = audio.bus("sfx")
      sfx.reverb = "room"

      const music = audio.bus("music")
      music.reverb = "hall"

      const settled = await Promise.allSettled([
        Sound.load(asset("../../assets/audio/chime_bell.wav")),
        Sound.load(asset("../../assets/audio/harp_pluck.wav")),
        Sound.load(asset("../../assets/audio/crystal_ring.wav")),
        Sound.load(asset("../../assets/audio/launch_whoosh.wav")),
        Sound.load(asset("../../assets/audio/victory_chord.wav")),
        Sound.load(asset("../../assets/audio/ambient_pad.wav")),
      ])

      const pick = (i: number): Sound | null =>
        settled[i].status === "fulfilled" ? settled[i].value : null

      this.bell = pick(0)
      this.harp = pick(1)
      this.crystal = pick(2)
      this.launch = pick(3)
      this.victory = pick(4)
      this.pad = pick(5)
      this._ready = Boolean(this.bell || this.harp || this.crystal || this.pad)

      this.applyBusLevels()
      this.ensurePadRunning()
    } catch (e) {
      console.warn("Audio load skipped:", e)
    }
  }

  private ensurePadRunning(): void {
    if (!this._ready || !this.pad || !audio.supported || this.muted) return
    if (this.padVoice && this.padVoice.playing) return
    this.padVoice = audio.play(this.pad, {
      bus: "music",
      loop: true,
      volume: 0.72,
      pitch: this.scale.dronePitch,
      fade: 1.0,
    })
  }

  private panFromPos(pos: [number, number, number]): number {
    return Math.max(-0.75, Math.min(0.75, pos[0] / 11))
  }

  playLaunch(powerNorm: number, pos: [number, number, number]): string {
    const noteIdx = 2 + Math.floor(powerNorm * 6)
    const label = scaleNoteName(this.scale, noteIdx)
    if (this.muted || !this._ready || !audio.supported) return label
    const now = Date.now()
    if (now - this.lastLaunchAt < 80) return label
    this.lastLaunchAt = now
    const pan = this.panFromPos(pos)
    if (this.launch) {
      audio.play(this.launch, {
        bus: "sfx",
        pan,
        volume: 0.42 + powerNorm * 0.24,
        pitch: 0.85 + powerNorm * 0.45,
      })
    }
    if (this.harp) {
      audio.play(this.harp, {
        bus: "sfx",
        pan,
        volume: 0.36,
        pitch: scalePitch(this.scale, noteIdx),
      })
    }
    return label
  }

  playCrystal(noteIdx: number, pos: [number, number, number], firstLit: boolean): string {
    const label = scaleNoteName(this.scale, noteIdx + 2)
    if (this.muted || !this._ready || !audio.supported || !this.crystal) return label
    const now = Date.now()
    if (!firstLit && now - this.lastCrystalAt < 105) return label
    this.lastCrystalAt = now
    const pitch = scalePitch(this.scale, noteIdx + 2, -7)
    audio.play(this.crystal, {
      bus: "sfx",
      pan: this.panFromPos(pos),
      volume: firstLit ? 0.76 : 0.48,
      pitch,
      priority: firstLit ? 4 : 2,
    })
    return label
  }

  playHarp(noteIdx: number, pos: [number, number, number], volume = 0.56): string {
    const label = scaleNoteName(this.scale, noteIdx)
    if (this.muted || !this._ready || !audio.supported || !this.harp) return label
    const now = Date.now()
    if (now - this.lastHarpAt < 90) return label
    this.lastHarpAt = now
    audio.play(this.harp, {
      bus: "sfx",
      pan: this.panFromPos(pos),
      volume,
      pitch: scalePitch(this.scale, noteIdx),
    })
    return label
  }

  playBell(noteIdx: number, pos: [number, number, number], volume = 0.5): string {
    const label = scaleNoteName(this.scale, noteIdx)
    if (this.muted || !this._ready || !audio.supported || !this.bell) return label
    const now = Date.now()
    if (now - this.lastBellAt < 120) return label
    this.lastBellAt = now
    audio.play(this.bell, {
      bus: "sfx",
      pan: this.panFromPos(pos),
      volume,
      pitch: scalePitch(this.scale, noteIdx),
    })
    return label
  }

  playVictory(): void {
    if (this.muted || !this._ready || !audio.supported || !this.victory) return
    if (this.victoryVoice && this.victoryVoice.playing) {
      this.victoryVoice.stop({ fade: 0.08 })
    }
    this.victoryVoice = audio.play(this.victory, {
      bus: "sfx",
      volume: 0.46,
      priority: 10,
      fade: 0.04,
    })
  }
}
