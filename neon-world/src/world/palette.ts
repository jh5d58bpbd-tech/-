import { Color } from 'three'
import { U } from './material'
/** 神域零区の光。紫・マゼンタ・シアンを柱に、金は「神のもの」、虹は「刃と術」だけに使う */
const TONE = { uFogA: '#07042a', uFogB: '#8f2ad6', uLow: '#2a0c58', uHigh: '#2c2fa8', uKey: '#ffc3e4', uA: '#7a30ff', uB: '#ff2499', uC: '#22e2ff', uG: '#ffab3d' }
export const applyTone = () => { for (const [k, v] of Object.entries(TONE)) (U[k].value as Color).set(v) }
