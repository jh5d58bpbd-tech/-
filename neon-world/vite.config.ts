import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  assetsInclude: ['**/*.bin'],
  build: { chunkSizeWarningLimit: 4000 },
  plugins: [VitePWA({
    registerType: 'autoUpdate',
    workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,webp}'], maximumFileSizeToCacheInBytes: 6_000_000 },
    manifest: { name: 'NEON KAGURA 神域零区', short_name: 'NEON KAGURA', lang: 'ja', display: 'fullscreen', orientation: 'any', background_color: '#0a0424', theme_color: '#0a0424', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] },
  })],
})
