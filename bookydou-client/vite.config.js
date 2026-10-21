import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src/services/pwa',
      // Le nom source détermine aussi le fichier distribué. Il doit rester
      // identique à l'URL enregistrée dans main.tsx et configurée par Nginx.
      filename: 'sw.ts',
      injectRegister: false,
      manifest: false,
      injectManifest: {
        globPatterns: ['**/*.{css,html,js,png,svg,webmanifest,webp,woff2,ttf}'],
        globIgnores: ['configuration-runtime.js'],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
