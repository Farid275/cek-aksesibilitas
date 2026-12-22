import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'test/e2e',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  workers: 3,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'line',
  use: { baseURL: 'http://localhost:4177', locale: 'id-ID', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'hp', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    { command: 'node test/e2e/server.ts', url: 'http://localhost:8799/api/siap' },
    {
      command: 'npx vite build && npx vite preview --port 4177 --strictPort',
      url: 'http://localhost:4177',
      env: { API_PORT: '8799', BASE_PATH: '/' },
    },
  ],
})
