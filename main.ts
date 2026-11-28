import { AudioEngine } from "./src/core/audioEngine"
import { OrbitalSimulation } from "./src/sim/simulation"
import { createHud } from "./src/ui/hud"

app.setKeepAwake(true)
// Request full native panel refresh rate (90/120 Hz on supported phones)
try {
  device.setFrameRate(0)
} catch {
  // ignore on hosts without frame pacing control
}

const audioEngine = new AudioEngine()
const sim = new OrbitalSimulation(audioEngine)
const hud = createHud(sim)

sim.scene.widgets(...hud.widgets)
sim.scene.open()
hud.onSceneOpened()

sim.start()

// Precompile shaders and initialize audio after scene.open()
setTimeout(() => {
  void sim.scene.warmRender()
  void audioEngine.init()
}, 80)
