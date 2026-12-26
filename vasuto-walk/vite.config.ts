import { defineConfig } from 'vite'
export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 } })
