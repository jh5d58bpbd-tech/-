import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
/** 人物の体と絵は vasuto-3d のものをそのまま読む（@hito）。人物の直しは向こうで一度すればよい */
export default defineConfig({ base: './', assetsInclude: ['**/*.bin', '**/*.glb'], resolve: { alias: { '@hito': fileURLToPath(new URL('../vasuto-3d/src', import.meta.url)) }, dedupe: ['three', 'postprocessing'] }, server: { fs: { allow: ['..'] } }, build: { chunkSizeWarningLimit: 6000 } })
