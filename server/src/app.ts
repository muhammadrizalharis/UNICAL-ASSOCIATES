/** Merakit aplikasi dari bagian dasar dan fitur-fiturnya. */
import type { Server } from 'node:http'
import { Database } from './base/database.ts'
import { createApp, route, type Route } from './base/http.ts'
import { authRoutes } from './base/routes/auth.ts'
import { manageRoutes } from './base/routes/manage.ts'
import { BASE_SCHEMA } from './base/schema.ts'
import { Assets } from './base/static.ts'
import { journalRoutes } from './catalog/manage.ts'
import { pages } from './catalog/pages.ts'
import { catalogRoutes } from './catalog/routes.ts'
import { manuscriptRoutes } from './manuscripts/routes.ts'
import { SCHEMA } from './schema.ts'
import type { Settings } from './settings.ts'

export const openDatabase = (path: string) => new Database(path, BASE_SCHEMA, SCHEMA)

export interface App {
  server: Server
  db: Database
  routes: Route[]
  close(): void
}

export function build(settings: Settings): App {
  const db = openDatabase(settings.databasePath)
  const routes = [
    route({
      method: 'GET',
      path: '/api/health',
      access: 'public',
      summary: 'Tanda bahwa aplikasi berjalan.',
      handle: () => ({ ok: true }),
    }),
    ...catalogRoutes(db, settings),
    ...authRoutes(db, settings),
    ...manuscriptRoutes(db),
    ...manageRoutes(db),
    ...journalRoutes(db),
  ]
  const assets = new Assets(settings.assetsPath)
  const server = createApp({ settings, db, routes, assets, page: pages(db, assets.template, settings.publicUrl) })
  return {
    server,
    db,
    routes,
    close() {
      server.close(() => db.close())
      server.closeIdleConnections()
    },
  }
}
