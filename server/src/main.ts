import { build } from './app.ts'
import { loadSettings } from './settings.ts'

const settings = loadSettings()
const app = build(settings)
app.server.listen(settings.port, settings.host, () => console.log(`UNICAL ASSOCIATES berjalan di port ${settings.port}`))

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => app.close())
