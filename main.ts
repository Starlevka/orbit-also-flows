import { AudioEngine } from "./src/core/audioEngine"
import { OrbitalSimulation } from "./src/sim/simulation"
import { createHud } from "./src/ui/hud"

app.setKeepAwake(true)

const audioEngine = new AudioEngine()
const sim = new OrbitalSimulation(audioEngine)
const hud = createHud(sim)

sim.scene.widgets(...hud.widgets)
sim.scene.open()
hud.onSceneOpened()

sim.start()

// Initialize audio after scene.open() so world teardown cannot free audio resources
setTimeout(() => {
  void audioEngine.init()
}, 80)
