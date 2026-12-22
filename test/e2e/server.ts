// Server pemeriksa yang sama dengan produksi, hanya ditambah satu situs rekaan yang boleh dibuka.
import { serve } from '@hono/node-server'
import { createApp } from '../../server/app.ts'
import { createChecker } from '../../server/checker.ts'
import { startSite, testAccess } from '../halaman/server.ts'

await startSite(4901)
const checker = await createChecker(testAccess)
serve({ fetch: createApp({ checker, parse: testAccess.parse, perHour: 1000, workers: 2 }).fetch, port: 8799 })
