import { AudioEngine } from "./src/core/audioEngine"
import { OrbitalSimulation } from "./src/sim/simulation"
import { createHud } from "./src/ui/hud"

app.setKeepAwake(true)

const audioEngine = new AudioEngine()
void audioEngine.init()

const sim = new OrbitalSimulation(audioEngine)
const hudWidgets = createHud(sim)

sim.scene.widgets(...hudWidgets)
sim.scene.open()

sim.start()
