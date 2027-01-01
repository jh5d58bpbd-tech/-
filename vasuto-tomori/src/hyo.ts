// 会話の表情。元のイラストの顔だけを差しかえる。絵は tools/hyo/hyo.py で作る
import ba from './hyo/ba.json'
const E = import.meta.glob<string>('./hyo/*.webp', { eager: true, import: 'default', query: '?url' })
export type Hyo = 'ureshii' | 'kanashii' | 'bikkuri' | 'ketsui' | 'nemui'
/** せりふの出だしと表情。ここに無いせりふは、自然（元の絵のまま） */
const SAY: Record<string, [string, Hyo][]> = {
  rino: [['……うん。', 'ureshii'], ['お母さん、灯りを', 'kanashii'], ['お母さんの、', 'bikkuri'], ['帰ってきたら', 'ureshii'], ['待ちながら', 'ketsui'], ['待っているだけ', 'ketsui'], ['配達の人', 'kanashii']],
  ena: [['……はい', 'ureshii'], ['ここに、書いて', 'ureshii'], ['余白', 'ureshii'], ['増えるほど', 'nemui'], ['消えかけた', 'ketsui'], ['記録の一部', 'ureshii'], ['記録を失えば', 'kanashii']],
  ren: [['……もう、これで', 'kanashii'], ['……城の将軍', 'kanashii'], ['いつか、戦う', 'ureshii'], ['俺は残る', 'ureshii'], ['守るために、斬った', 'kanashii'], ['故郷は', 'kanashii'], ['止まれ', 'ketsui'], ['鉄の鳥が', 'ketsui'], ['鎧は', 'ketsui']],
  mayoi: [['……おかえり、って', 'kanashii'], ['こわく、ないの', 'bikkuri'], ['……いいの？', 'bikkuri'], ['糸の先を', 'ketsui'], ['ここまでは、', 'ureshii'], ['迷ったら、', 'ureshii'], ['帰り道は', 'ureshii'], ['……なんだ。', 'ureshii'], ['忘れたのは', 'kanashii'], ['わたし、', 'kanashii'], ['行こう。', 'ketsui'], ['まぶしい国', 'ureshii'], ['いちばん', 'nemui']],
  mori: [['……守りは', 'ketsui'], ['割れた所は', 'ureshii'], ['苗が待って', 'ureshii']],
}
export const hyo = (id: string, t = ''): Hyo | '' => SAY[id]?.find(([h]) => t.startsWith(h))?.[1] ?? ''
const done = new Map<string, Promise<string>>(), pic = async (u: string) => { const i = new Image(); i.src = u; await i.decode(); return i }
/** 元の絵に、表情の顔を重ねた一枚。失敗したら元の絵のまま */
export const face = (id: string, h: Hyo | '', art: string): Promise<string> => {
  const u = h && E[`./hyo/${id}_${h}.webp`], b = (ba as Record<string, number[]>)[id]; if (!u || !b) return Promise.resolve(art)
  const k = `${id}_${h}`; let p = done.get(k)
  if (!p) done.set(k, (p = (async () => { const [a, f] = await Promise.all([pic(art), pic(u)]), c = document.createElement('canvas'), s = a.naturalWidth / b[4]; c.width = a.naturalWidth; c.height = a.naturalHeight; const g = c.getContext('2d')!; g.drawImage(a, 0, 0); g.clearRect(b[0] * s, b[1] * s, b[2] * s, b[3] * s); g.drawImage(f, b[0] * s, b[1] * s, b[2] * s, b[3] * s); const o = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.95)); return o ? URL.createObjectURL(o) : art })().catch(() => art)))
  return p
}
/** その人が話しはじめたら、使う表情を先に作っておく */
export const ready = (id: string, art: string) => { for (const h of new Set((SAY[id] ?? []).map((q) => q[1]))) void face(id, h, art) }
