import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url))
/** 人物は vasuto-3d（@hito）、国・光・布・小物は vasuto-tomori（@tomori）のものを、そのまま読む */
export default defineConfig({ base: './', assetsInclude: ['**/*.bin', '**/*.glb'], resolve: { alias: { '@hito': at('../vasuto-3d/src'), '@tomori': at('../vasuto-tomori/src') }, dedupe: ['three', 'postprocessing'] }, server: { fs: { allow: ['..'] } }, build: { chunkSizeWarningLimit: 6000 } })
