import { mergeConfig } from 'vite'
import base from './vite.config'
/** 五人の見くらべだけを組む: npx vite build -c vite.gonin.ts --outDir … */
export default mergeConfig(base, { build: { rollupOptions: { input: 'gonin.html' } } })
