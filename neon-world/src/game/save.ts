/** 端末の中だけに残す記録。遊んだ人の情報は入れない */
export type Save = { who: string; best: number; total: number; clear: boolean; clears: number; mate: string }
const KEY = 'neon-kagura-2', OLD = 'neon-kagura-1', NEW: Save = { who: 'yuki', best: 0, total: 0, clear: false, clears: 0, mate: 'moku' }
const read = (): Save => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null; if (s && typeof s === 'object') return { who: typeof s.who === 'string' ? s.who : 'yuki', best: Number(s.best) || 0, total: Number(s.total) || 0, clear: s.clear === true, clears: Number(s.clears) || (s.clear === true ? 1 : 0), mate: typeof s.mate === 'string' ? s.mate : 'moku' }; if (Number(localStorage.getItem(OLD))) return { ...NEW, clear: true, best: 8, total: 8, clears: 1 } } catch { /* 記録できない環境でも遊べる */ } return { ...NEW } }
export const save = read()
export const keep = (p: Partial<Save>) => { Object.assign(save, p); try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* 続ける */ } }
export const forget = () => { try { localStorage.removeItem(OLD) } catch { /* 続ける */ } keep({ ...NEW }) }
