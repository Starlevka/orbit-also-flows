// Spatial audio engine, reverb, and voice overlap control

import { COSMIC_SCALES, scaleNoteName, scalePitch, type CosmicScale } from "./scales"

export class AudioEngine {
  private bell: Sound | null = null
  private harp: Sound | null = null
  private crystal: Sound | null = null
  private launch: Sound | null = null
  private victory: Sound | null = null
  private padVoice: Voice | null = null
  private victoryVoice: Voice | null = null

  private _muted = false
  private _ready = false
  private lastBellAt = 0
  private lastHarpAt = 0
  private lastCrystalAt = 0
  private lastLaunchAt = 0
  private scaleIndex = 0

  get muted(): boolean {
    return this._muted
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

  setMuted(muted: boolean): void {
    this._muted = muted
    if (audio.supported) {
      audio.bus("sfx").muted = muted
      audio.bus("music").muted = muted
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this._muted)
    return this._muted
  }

  /** Cleanly fade out active SFX & victory tails on level switch/reset so sounds never pile up. */
  stopSfx(fade = 0.12): void {
    if (!audio.supported) return
    if (this.victoryVoice && this.victoryVoice.playing) {
      this.victoryVoice.stop({ fade: Math.min(0.1, fade) })
      this.victoryVoice = null
    }
    audio.bus("sfx").stopAll(fade)
  }

  async init(): Promise<void> {
    if (!audio.supported) return
    try {
      const sfx = audio.bus("sfx")
      sfx.volume = 0.86
      sfx.reverb = {
        roomSize: 0.78,
        damping: 0.36,
        width: 0.9,
        mix: 0.34,
        preDelay: 0.025,
      }
      sfx.echo = {
        delay: 0.34,
        decay: 0.36,
        mix: 0.2,
      }

      const music = audio.bus("music")
      music.volume = 0.2
      music.reverb = "hall"

      const [bell, harp, crystal, launch, victory, pad] = await Promise.all([
        Sound.load(asset("../../assets/audio/chime_bell.wav")),
        Sound.load(asset("../../assets/audio/harp_pluck.wav")),
        Sound.load(asset("../../assets/audio/crystal_ring.wav")),
        Sound.load(asset("../../assets/audio/launch_whoosh.wav")),
        Sound.load(asset("../../assets/audio/victory_chord.wav")),
        Sound.load(asset("../../assets/audio/ambient_pad.wav")),
      ])
      this.bell = bell
      this.harp = harp
      this.crystal = crystal
      this.launch = launch
      this.victory = victory
      this._ready = true

      this.padVoice = audio.play(pad, {
        bus: "music",
        loop: true,
        volume: 0.7,
        pitch: this.scale.dronePitch,
        fade: 1.5,
      })
    } catch (e) {
      console.warn("Audio load skipped:", e)
    }
  }

  playLaunch(powerNorm: number, pos: [number, number, number]): string {
    const noteIdx = 2 + Math.floor(powerNorm * 6)
    const label = scaleNoteName(this.scale, noteIdx)
    if (this._muted || !this._ready || !audio.supported) return label
    const now = Date.now()
    if (now - this.lastLaunchAt < 80) return label
    this.lastLaunchAt = now
    if (this.launch) {
      audio.playAt(this.launch, pos, {
        volume: 0.36 + powerNorm * 0.22,
        pitch: 0.85 + powerNorm * 0.45,
        minDistance: 6,
        maxDistance: 45,
      })
    }
    if (this.harp) {
      audio.playAt(this.harp, pos, {
        volume: 0.3,
        pitch: scalePitch(this.scale, noteIdx),
        minDistance: 6,
        maxDistance: 45,
      })
    }
    return label
  }

  playCrystal(noteIdx: number, pos: [number, number, number], firstLit: boolean): string {
    const label = scaleNoteName(this.scale, noteIdx + 2)
    if (this._muted || !this._ready || !audio.supported || !this.crystal) return label
    const now = Date.now()
    if (!firstLit && now - this.lastCrystalAt < 105) return label
    this.lastCrystalAt = now
    const pitch = scalePitch(this.scale, noteIdx + 2, -7)
    audio.playAt(this.crystal, pos, {
      volume: firstLit ? 0.72 : 0.44,
      pitch,
      priority: firstLit ? 4 : 2,
      minDistance: 7,
      maxDistance: 50,
    })
    return label
  }

  playHarp(noteIdx: number, pos: [number, number, number], volume = 0.5): string {
    const label = scaleNoteName(this.scale, noteIdx)
    if (this._muted || !this._ready || !audio.supported || !this.harp) return label
    const now = Date.now()
    if (now - this.lastHarpAt < 90) return label
    this.lastHarpAt = now
    audio.playAt(this.harp, pos, {
      volume,
      pitch: scalePitch(this.scale, noteIdx),
      minDistance: 6,
      maxDistance: 48,
    })
    return label
  }

  playBell(noteIdx: number, pos: [number, number, number], volume = 0.44): string {
    const label = scaleNoteName(this.scale, noteIdx)
    if (this._muted || !this._ready || !audio.supported || !this.bell) return label
    const now = Date.now()
    if (now - this.lastBellAt < 120) return label
    this.lastBellAt = now
    audio.playAt(this.bell, pos, {
      volume,
      pitch: scalePitch(this.scale, noteIdx),
      minDistance: 6,
      maxDistance: 50,
    })
    return label
  }

  playVictory(): void {
    if (this._muted || !this._ready || !audio.supported || !this.victory) return
    if (this.victoryVoice && this.victoryVoice.playing) {
      this.victoryVoice.stop({ fade: 0.08 })
    }
    this.victoryVoice = audio.play(this.victory, {
      volume: 0.46,
      priority: 10,
      fade: 0.04,
    })
  }
}
