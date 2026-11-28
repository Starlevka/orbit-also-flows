import { AudioEngine } from "./src/audioEngine"
import { createHud } from "./src/hud"
import { OrbitalSimulation } from "./src/simulation"

app.setKeepAwake(true)

const audioEngine = new AudioEngine()
const sim = new OrbitalSimulation(audioEngine)
const hudWidgets = createHud(sim)

sim.scene.widgets(...hudWidgets)
sim.scene.open()

void audioEngine.init()
sim.start()
