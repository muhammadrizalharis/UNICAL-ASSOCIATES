import { openDatabase } from './app.ts'
import { runCli } from './base/cli.ts'
import { loadSettings } from './settings.ts'

const { databasePath } = loadSettings()
await runCli(databasePath, () => openDatabase(databasePath))
