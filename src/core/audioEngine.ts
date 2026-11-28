// Hybrid audio engine: game mixer (Sound/audio.play) on desktop + native AudioPlayer bank on mobile
// Uses equal-power A/B overlapping pad decks to eliminate Android MediaPlayer loop gaps

import { COSMIC_SCALES, scaleNoteName, scalePitch, type CosmicScale } from "./scales"

const STORAGE_VOLUME = "orbit_flows_vol_v1"
const STORAGE_MUSIC_VOLUME = "orbit_flows_music_vol_v1"
const MAX_MEDIA_VOICES = 4
const MEDIA_PAD_GAIN = 0.72
const PAD_STEP_MS = 9300
const PAD_CLEANUP_MS = 13200

const NOTE_SEMITONES = [0, 2, 3, 4, 5, 7, 9, 10, 12, 14, 15, 16, 17, 19, 21, 22] as const

interface ActiveMediaVoice {
  player: AudioPlayer
  timer: number
}

export class AudioEngine {
  // Desktop / game-audio backend (miniaudio)
  private bell: Sound | null = null
  private harp: Sound | null = null
  private crystal: Sound | null = null
  private launch: Sound | null = null
  private victory: Sound | null = null
  private pads: Array<Sound | null> = [null, null, null]
  private padVoices: Voice[] = []
  private victoryVoice: Voice | null = null

  // Mobile / platform-media backend (AudioPlayer via _creatorMedia)
  private mediaMode = false
  private mediaUrlsReady = false
  private padUrls: string[] = []
  private launchUrl = ""
  private victoryUrl = ""
  private noteUrls: string[] = []
  private padDecks: ActiveMediaVoice[] = []
  private victoryPlayer: AudioPlayer | null = null
  private activeMediaVoices: ActiveMediaVoice[] = []

  // Shared A/B ambient pad loop scheduler
  private padTimer = 0
  private padRunningScaleIdx = -1
  private appPaused = false

  private _volume = 0.85
  private _musicVolume = 0.75
  private _muted = false
  private _ready = false
  private _loading: Promise<void> | null = null
  private lastBellAt = 0
  private lastHarpAt = 0
  private lastCrystalAt = 0
  private lastLaunchAt = 0
  private scaleIndex = 0
  private lifecycleBound = false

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
      const savedMusic = localStorage.getItem(STORAGE_MUSIC_VOLUME)
      if (savedMusic !== null) {
        const mv = Number(savedMusic)
        if (Number.isFinite(mv)) {
          this._musicVolume = Math.max(0, Math.min(1, mv))
        }
      }
    } catch {
      // ignore
    }
  }

  get volume(): number {
    return this._volume
  }

  get musicVolume(): number {
    return this._musicVolume
  }

  get muted(): boolean {
    return this._muted || this._volume <= 0.005
  }

  private get musicMuted(): boolean {
    return this._musicVolume <= 0.005
  }

  get scale(): CosmicScale {
    return COSMIC_SCALES[this.scaleIndex]
  }

  get scaleIdx(): number {
    return this.scaleIndex
  }

  setScale(index: number): CosmicScale {
    const next = ((index % COSMIC_SCALES.length) + COSMIC_SCALES.length) % COSMIC_SCALES.length
    const changed = next !== this.scaleIndex
    this.scaleIndex = next
    if (changed && this._ready && !this.musicMuted && !this.appPaused) {
      this.restartAmbientForScale()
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
    this.applyLevels()
  }

  setMusicVolume(value: number): void {
    const clamped = Math.max(0, Math.min(1, Math.round(value * 100) / 100))
    this._musicVolume = clamped
    try {
      localStorage.setItem(STORAGE_MUSIC_VOLUME, String(clamped))
    } catch {
      // ignore
    }
    this.applyLevels()
  }

  setMuted(muted: boolean): void {
    this._muted = muted
    if (!muted && this._volume <= 0.005) {
      this._volume = 0.85
    }
    this.applyLevels()
  }

  private applyLevels(): void {
    const isSfxSilent = this._muted || this._volume <= 0.005
    const isMusicSilent = this.musicMuted

    if (audio.supported) {
      audio.master.muted = false
      audio.master.volume = 1.0
      const sfx = audio.bus("sfx")
      const music = audio.bus("music")
      sfx.muted = isSfxSilent
      music.muted = isMusicSilent
      sfx.volume = 1.0 * this._volume
      music.volume = 0.56 * this._musicVolume
      if (isMusicSilent) {
        this.stopAmbientScheduler(0.12)
      } else if (this._ready && !this.appPaused) {
        this.ensureAmbientRunning()
      }
      return
    }

    if (this.mediaMode) {
      if (isMusicSilent) {
        this.stopAmbientScheduler(0)
      } else {
        const targetVol = MEDIA_PAD_GAIN * this._musicVolume
        for (const deck of this.padDecks) {
          try {
            deck.player.volume = targetVol
          } catch {
            // ignore
          }
        }
        if (this._ready && !this.appPaused) {
          this.ensureAmbientRunning()
        }
      }
      if (isSfxSilent) {
        this.stopSfx(0)
      }
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this._muted)
    return this._muted
  }

  stopSfx(fade = 0.1): void {
    if (audio.supported && this._ready) {
      if (this.victoryVoice && this.victoryVoice.playing) {
        this.victoryVoice.stop({ fade: Math.min(0.08, fade) })
        this.victoryVoice = null
      }
      audio.bus("sfx").stopAll(fade)
      return
    }

    if (this.mediaMode) {
      if (this.victoryPlayer) {
        try {
          this.victoryPlayer.stop()
        } catch {
          // ignore
        }
        this.victoryPlayer = null
      }
      const list = this.activeMediaVoices.splice(0, this.activeMediaVoices.length)
      for (const item of list) {
        clearTimeout(item.timer)
        try {
          item.player.stop()
        } catch {
          // ignore
        }
      }
    }
  }

  private stopAmbientScheduler(fade = 0.25): void {
    if (this.padTimer) {
      clearTimeout(this.padTimer)
      this.padTimer = 0
    }
    this.padRunningScaleIdx = -1

    if (audio.supported) {
      const voices = this.padVoices.splice(0, this.padVoices.length)
      for (const v of voices) {
        if (v.playing) v.stop({ fade })
      }
      return
    }

    const decks = this.padDecks.splice(0, this.padDecks.length)
    for (const d of decks) {
      clearTimeout(d.timer)
      try {
        d.player.stop()
      } catch {
        // ignore
      }
    }
  }

  private restartAmbientForScale(): void {
    this.stopAmbientScheduler(0.6)
    this.ensureAmbientRunning()
  }

  private ensureAmbientRunning(): void {
    if (!this._ready || this.musicMuted || this.appPaused) return
    if (this.padRunningScaleIdx === this.scaleIndex && this.padTimer !== 0) {
      if (audio.supported && this.padVoices.some((v) => v.playing)) return
      if (this.mediaMode && this.padDecks.length > 0) return
    }
    this.padRunningScaleIdx = this.scaleIndex
    this.spawnPadDeck()
    this.scheduleNextPadDeck()
  }

  private scheduleNextPadDeck(): void {
    if (this.padTimer) clearTimeout(this.padTimer)
    this.padTimer = setTimeout(() => {
      this.padTimer = 0
      if (!this._ready || this.musicMuted || this.appPaused) return
      this.spawnPadDeck()
      this.scheduleNextPadDeck()
    }, PAD_STEP_MS)
  }

  private spawnPadDeck(): void {
    if (audio.supported) {
      const padSound = this.pads[this.scaleIndex] ?? this.pads[0]
      if (!padSound) return
      this.padVoices = this.padVoices.filter((v) => v.playing)
      const voice = audio.play(padSound, {
        bus: "music",
        loop: false,
        volume: 0.85,
      })
      this.padVoices.push(voice)
      return
    }

    if (this.mediaMode) {
      const url = this.padUrls[this.scaleIndex] ?? this.padUrls[0]
      if (!url) return
      try {
        while (this.padDecks.length >= 2) {
          const oldest = this.padDecks.shift()!
          clearTimeout(oldest.timer)
          try {
            oldest.player.stop()
          } catch {
            // ignore
          }
        }
        const player = new AudioPlayer(url)
        player.loop = false
        player.volume = MEDIA_PAD_GAIN * this._musicVolume

        const entry: ActiveMediaVoice = { player, timer: 0 }
        const cleanup = () => {
          clearTimeout(entry.timer)
          const idx = this.padDecks.indexOf(entry)
          if (idx >= 0) this.padDecks.splice(idx, 1)
        }
        player.addEventListener("completed", cleanup)
        entry.timer = setTimeout(cleanup, PAD_CLEANUP_MS)
        this.padDecks.push(entry)
        player.play()
      } catch {
        // ignore on hosts without media bridge
      }
    }
  }

  private bindLifecycle(): void {
    if (this.lifecycleBound) return
    this.lifecycleBound = true
    try {
      if (typeof app !== "undefined" && typeof app.addEventListener === "function") {
        app.addEventListener("pause", () => {
          this.appPaused = true
          this.stopAmbientScheduler(0.1)
          this.stopSfx(0.05)
        })
        app.addEventListener("resume", () => {
          this.appPaused = false
          if (!this.musicMuted) {
            this.ensureAmbientRunning()
          }
        })
      }
    } catch {
      // ignore
    }
  }

  init(): Promise<void> {
    this.bindLifecycle()

    if (audio.supported) {
      if (this._ready) {
        this.applyLevels()
        return Promise.resolve()
      }
      if (this._loading) return this._loading
      this._loading = this.loadGameAudio().finally(() => {
        this._loading = null
      })
      return this._loading
    }

    // Fallback to native AudioPlayer (_creatorMedia) on Android / iOS hosts
    this.initMediaBackend()
    return Promise.resolve()
  }

  private initMediaBackend(): void {
    this.mediaMode = true
    if (!this.mediaUrlsReady) {
      this.mediaUrlsReady = true
      this.padUrls = [
        asset("../../assets/audio/ambient_pad.wav"),
        asset("../../assets/audio/ambient_crystal.wav"),
        asset("../../assets/audio/ambient_nebula.wav"),
      ]
      this.launchUrl = asset("../../assets/audio/launch_whoosh.wav")
      this.victoryUrl = asset("../../assets/audio/victory_chord.wav")
      this.noteUrls = [
        asset("../../assets/audio/notes/n0.wav"),
        asset("../../assets/audio/notes/n1.wav"),
        asset("../../assets/audio/notes/n2.wav"),
        asset("../../assets/audio/notes/n3.wav"),
        asset("../../assets/audio/notes/n4.wav"),
        asset("../../assets/audio/notes/n5.wav"),
        asset("../../assets/audio/notes/n6.wav"),
        asset("../../assets/audio/notes/n7.wav"),
        asset("../../assets/audio/notes/n8.wav"),
        asset("../../assets/audio/notes/n9.wav"),
        asset("../../assets/audio/notes/n10.wav"),
        asset("../../assets/audio/notes/n11.wav"),
        asset("../../assets/audio/notes/n12.wav"),
        asset("../../assets/audio/notes/n13.wav"),
        asset("../../assets/audio/notes/n14.wav"),
        asset("../../assets/audio/notes/n15.wav"),
      ]
    }
    this._ready = true
    this.ensureAmbientRunning()
  }

  private pickNoteUrl(noteIdx: number): string {
    const scale = this.scale
    const n = scale.semitones.length
    const safeIdx = ((noteIdx % n) + n) % n
    let target = scale.semitones[safeIdx]
    while (target < 0) target += 12
    while (target > 22) target -= 12

    let bestIdx = 0
    let bestDiff = 999
    for (let i = 0; i < NOTE_SEMITONES.length; i++) {
      const diff = Math.abs(NOTE_SEMITONES[i] - target)
      if (diff < bestDiff) {
        bestDiff = diff
        bestIdx = i
      }
    }
    return this.noteUrls[bestIdx] ?? ""
  }

  private playMediaOneShot(url: string, volume: number, maxDurationMs = 1500): void {
    if (!this.mediaMode || this.muted || !url) return
    this.ensureAmbientRunning()
    try {
      while (this.activeMediaVoices.length >= MAX_MEDIA_VOICES) {
        const oldest = this.activeMediaVoices.shift()!
        clearTimeout(oldest.timer)
        try {
          oldest.player.stop()
        } catch {
          // ignore
        }
      }

      const player = new AudioPlayer(url)
      player.volume = Math.max(0.04, Math.min(1, volume * this._volume))

      const entry: ActiveMediaVoice = {
        player,
        timer: 0,
      }
      const cleanup = () => {
        clearTimeout(entry.timer)
        const idx = this.activeMediaVoices.indexOf(entry)
        if (idx >= 0) this.activeMediaVoices.splice(idx, 1)
      }
      player.addEventListener("completed", cleanup)
      entry.timer = setTimeout(cleanup, maxDurationMs)
      this.activeMediaVoices.push(entry)
      player.play()
    } catch {
      // ignore on hosts without media bridge
    }
  }

  private async loadGameAudio(): Promise<void> {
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
        Sound.load(asset("../../assets/audio/ambient_crystal.wav")),
        Sound.load(asset("../../assets/audio/ambient_nebula.wav")),
      ])

      const pick = (i: number): Sound | null =>
        settled[i].status === "fulfilled" ? settled[i].value : null

      this.bell = pick(0)
      this.harp = pick(1)
      this.crystal = pick(2)
      this.launch = pick(3)
      this.victory = pick(4)
      this.pads = [pick(5), pick(6), pick(7)]
      this._ready = Boolean(this.bell || this.harp || this.crystal || this.pads[0])

      this.applyLevels()
    } catch (e) {
      console.warn("Audio load skipped:", e)
    }
  }

  private panFromPos(pos: [number, number, number]): number {
    return Math.max(-0.75, Math.min(0.75, pos[0] / 11))
  }

  playLaunch(powerNorm: number, pos: [number, number, number]): string {
    const noteIdx = 2 + Math.floor(powerNorm * 6)
    const label = scaleNoteName(this.scale, noteIdx)
    if (this.muted || !this._ready) return label
    const now = Date.now()
    if (now - this.lastLaunchAt < 85) return label
    this.lastLaunchAt = now

    if (audio.supported) {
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
    } else if (this.mediaMode) {
      this.playMediaOneShot(this.launchUrl, 0.34 + powerNorm * 0.18, 900)
      this.playMediaOneShot(this.pickNoteUrl(noteIdx), 0.45, 1100)
    }
    return label
  }

  playCrystal(noteIdx: number, pos: [number, number, number], firstLit: boolean): string {
    const label = scaleNoteName(this.scale, noteIdx + 2)
    if (this.muted || !this._ready) return label
    const now = Date.now()
    if (!firstLit && now - this.lastCrystalAt < 110) return label
    this.lastCrystalAt = now

    if (audio.supported && this.crystal) {
      const pitch = scalePitch(this.scale, noteIdx + 2, -7)
      audio.play(this.crystal, {
        bus: "sfx",
        pan: this.panFromPos(pos),
        volume: firstLit ? 0.76 : 0.48,
        pitch,
        priority: firstLit ? 4 : 2,
      })
    } else if (this.mediaMode) {
      this.playMediaOneShot(this.pickNoteUrl(noteIdx + 2), firstLit ? 0.82 : 0.54, 1200)
    }
    return label
  }

  playHarp(noteIdx: number, pos: [number, number, number], volume = 0.56): string {
    const label = scaleNoteName(this.scale, noteIdx)
    if (this.muted || !this._ready) return label
    const now = Date.now()
    if (now - this.lastHarpAt < 95) return label
    this.lastHarpAt = now

    if (audio.supported && this.harp) {
      audio.play(this.harp, {
        bus: "sfx",
        pan: this.panFromPos(pos),
        volume,
        pitch: scalePitch(this.scale, noteIdx),
      })
    } else if (this.mediaMode) {
      this.playMediaOneShot(this.pickNoteUrl(noteIdx), volume * 0.95, 1100)
    }
    return label
  }

  playBell(noteIdx: number, pos: [number, number, number], volume = 0.5): string {
    const label = scaleNoteName(this.scale, noteIdx)
    if (this.muted || !this._ready) return label
    const now = Date.now()
    if (now - this.lastBellAt < 120) return label
    this.lastBellAt = now

    if (audio.supported && this.bell) {
      audio.play(this.bell, {
        bus: "sfx",
        pan: this.panFromPos(pos),
        volume,
        pitch: scalePitch(this.scale, noteIdx),
      })
    } else if (this.mediaMode) {
      this.playMediaOneShot(this.pickNoteUrl(noteIdx), volume * 0.92, 1100)
    }
    return label
  }

  playVictory(): void {
    if (this.muted || !this._ready) return

    if (audio.supported && this.victory) {
      if (this.victoryVoice && this.victoryVoice.playing) {
        this.victoryVoice.stop({ fade: 0.08 })
      }
      this.victoryVoice = audio.play(this.victory, {
        bus: "sfx",
        volume: 0.46,
        priority: 10,
        fade: 0.04,
      })
      return
    }

    if (this.mediaMode && this.victoryUrl) {
      try {
        if (this.victoryPlayer) {
          this.victoryPlayer.stop()
        }
        const p = new AudioPlayer(this.victoryUrl)
        p.volume = Math.max(0.05, Math.min(1, 0.56 * this._volume))
        p.addEventListener("completed", () => {
          if (this.victoryPlayer === p) this.victoryPlayer = null
        })
        this.victoryPlayer = p
        p.play()
      } catch {
        // ignore
      }
    }
  }
}
