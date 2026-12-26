import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 4000, assetsInlineLimit: 0 },
  plugins: [VitePWA({
    registerType: 'autoUpdate',
    workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,webp}'], maximumFileSizeToCacheInBytes: 6_000_000 },
    manifest: { name: 'VASUTO 灯りを届ける', short_name: 'VASUTO', lang: 'ja', display: 'fullscreen', orientation: 'any', background_color: '#0b0a2a', theme_color: '#0b0a2a', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] },
  })],
})
