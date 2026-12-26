import { defineConfig } from 'vite'

/** `--mode zukan` は、怨霊の図鑑だけを dist-zukan へ作る */
export default defineConfig(({ mode }) => ({ base: './', assetsInclude: ['**/*.bin', '**/*.glb'], build: { chunkSizeWarningLimit: 6000, ...(mode === 'zukan' ? { outDir: 'dist-zukan', rollupOptions: { input: 'zukan.html' } } : {}) } }))
