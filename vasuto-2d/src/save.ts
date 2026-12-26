/** 進み具合。端末の中だけに残す */
export type Save = { q: number; room: number; area: string; x: number; who: string; mate: string; open: string[]; bits: string[]; lit: Record<string, number>; music: number; sound: number; mute: boolean; tips: string[]; said: Record<string, number>; sharp: number }
const KEY = 'vasuto-2d-save', base = (): Save => ({ q: 0, room: 0, area: 'eki', x: 2330, who: 'yuki', mate: 'moku', open: ['yuki', 'moku'], bits: [], lit: { eki: 0, syo: 0, oku: 0 }, music: 0.7, sound: 0.8, mute: false, tips: [], said: {}, sharp: 0 })
const read = (): Save => { const b = base(); try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Save>; for (const k of Object.keys(b) as (keyof Save)[]) if (typeof s[k] === typeof b[k] && Array.isArray(s[k]) === Array.isArray(b[k])) Object.assign(b, { [k]: s[k] }) } catch { /* 読めなければ、はじめから */ } return b }
export const save = read()
export const keep = (p: Partial<Save> = {}) => { Object.assign(save, p); try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* 覚えられない環境でも続ける */ } }
export const wipe = () => { const { music, sound, mute } = save; Object.assign(save, base(), { music, sound, mute }); keep() }
export const started = () => save.q > 0 || save.bits.length > 0 || Object.keys(save.said).length > 0
