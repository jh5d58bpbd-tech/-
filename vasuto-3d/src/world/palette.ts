import { Color } from 'three'
import { U } from './material'
/** 夕暮れの街。藍と紫を地に、灯りの橙、桜の桃、水の青緑をのせる */
const TONE = { uFogA: '#19134c', uFogB: '#74488c', uLow: '#2a1c74', uHigh: '#5a58c4', uKey: '#ffd9b0', uA: '#6f74ff', uB: '#ff7fb0', uC: '#7fe0e6', uG: '#ffb066' }
export const applyTone = () => { for (const [k, v] of Object.entries(TONE)) (U[k].value as Color).set(v) }
