import { Color } from 'three'
import { U } from './material'
/** 月夜の神域。深い藍を地に、水色・桃色・橙だけを灯す。影は紫 */
const TONE = { uFogA: '#060a2e', uFogB: '#3a48c8', uLow: '#170c46', uHigh: '#1f3f9e', uKey: '#ffd9c4', uA: '#4a4cff', uB: '#ff5590', uC: '#4fd4ff', uG: '#ff9238' }
export const applyTone = () => { for (const [k, v] of Object.entries(TONE)) (U[k].value as Color).set(v) }
