import { ClampToEdgeWrapping, MirroredRepeatWrapping, NoColorSpace, Texture } from 'three'
import moon from '../town/moon_a.webp?url'
import sky from '../town/sky_eki.webp?url'
import far from '../town/far_eki.webp?url'
import far2 from '../town/far_syo.webp?url'
import hill from '../town/mid_eki.webp?url'
import train from '../town/train.webp?url'
import yuka from '../town/yuka.webp?url'
import props from '../town/props.webp?url'

/** 絵を一枚読む。色の変換は描く側でそろえる */
/** 起伏の面と人物は、上から数える位置で絵を引く */
export const picture = async (url: string, wrap = false, down = false) => { const m = new Image(); m.src = url; await m.decode(); const t = new Texture(m); t.colorSpace = NoColorSpace; t.flipY = !down; t.anisotropy = 8; t.wrapS = t.wrapT = wrap ? MirroredRepeatWrapping : ClampToEdgeWrapping; t.needsUpdate = true; return t }
export const ART = {} as Record<'moon' | 'sky' | 'far' | 'far2' | 'hill' | 'train' | 'yuka' | 'props', Texture>
/** 空と床と小物の絵。題字の前に読んでおく */
export const loadArt = () => Promise.all((Object.entries({ moon, sky, far, far2, hill, train, yuka, props }) as [keyof typeof ART, string][]).map(async ([k, u]) => { ART[k] = await picture(u, k !== 'moon' && k !== 'train' && k !== 'props', k === 'props') }))

const text = (u: string) => { const s = atob(u.slice(u.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b }
/** まとめて縮めた形のデータを開く。先頭に説明、うしろに点と面 */
export const unpack = async <T>(uri: string) => { const b = text(uri), n = new DataView(b.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))) as T; const st = new Blob([b.slice(4 + n)]).stream().pipeThrough(new DecompressionStream('deflate')); return { head, body: await new Response(st).arrayBuffer() } }
