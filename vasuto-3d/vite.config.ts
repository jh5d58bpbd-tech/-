import { defineConfig } from 'vite'

/** `--mode zukan` は怨霊の図鑑を dist-zukan へ、`--mode kao` は人物の図鑑を dist-kao へ作る */
const PAGE: Record<string, string> = { zukan: 'zukan.html', kao: 'kao.html' }
export default defineConfig(({ mode }) => ({ base: './', assetsInclude: ['**/*.bin', '**/*.glb'], build: { chunkSizeWarningLimit: 6000, ...(PAGE[mode] ? { outDir: `dist-${mode}`, rollupOptions: { input: PAGE[mode] } } : {}) } }))
