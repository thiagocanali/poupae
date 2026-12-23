import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// v0 serves the preview through its own *.v0.build host, which Vite blocks by default.
const allowedHosts = new Set<string>(['.v0.build'])
for (const name of ['V0_RUNTIME_URL', 'V0_DEV_APP_URL', 'V0_PREVIEW_URL']) {
  const value = process.env[name]
  if (!value) continue
  try {
    allowedHosts.add(new URL(value).hostname)
  } catch {
    // Ignore env values that are not absolute URLs.
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    allowedHosts: [...allowedHosts],
    proxy: {
      '/api': 'http://localhost:3333',
    },
  },
})
