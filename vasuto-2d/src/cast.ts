/** 人物の表。強さは足し引きでそろえ、だれを選んでも最後まで行ける */
export type Cast = { id: string; name: string; role: string; line: string; lock?: string; walk: number; h: number; ring: number; heal: number; guard: number; untie: number; see: boolean; hear: number; heart: number; mate?: boolean }
const c = (p: Partial<Cast> & Pick<Cast, 'id' | 'name' | 'role' | 'line'>): Cast => ({ walk: 250, h: 430, ring: 1, heal: 1, guard: 1, untie: 0, see: false, hear: 0, heart: 100, ...p })
export const CAST: Cast[] = [
  c({ id: 'yuki', name: 'ユキ', role: 'まんなか', line: 'くせのない足どりで、どの気持ちにも向きあえる。', ring: 1.1, heal: 1.1 }),
  c({ id: 'neo', name: '夜灯の少女', role: '速さ', line: '足が速い。光の輪を合わせやすい。そのぶん、心の灯は小さい。', lock: '第1章の「水の駅」で、はじめて思いを鎮める', walk: 320, h: 425, ring: 1.6, heart: 80 }),
  c({ id: 'sora', name: '星を編むひと', role: '寄りそい', line: '聞くたびに、心の灯が少し戻る。ほどく手は、ゆっくり。', lock: '第1章「夕方の駅」を、最後まで届ける', h: 440, hear: 9, ring: 0.85 }),
  c({ id: 'aya', name: '青い髪のひと', role: '範囲', line: '合った気持ちにふれると、となりの結び目までほどける。守りはうすい。', lock: '第2章で、灯りの消えた店の人と話す', walk: 220, h: 445, untie: 1, guard: 1.35 }),
  c({ id: 'matsu', name: '松のひと', role: '回復', line: '許すとき、心の灯が大きく戻る。歩みは静か。', lock: '第2章「雨上がりの商店街」を、最後まで届ける', walk: 210, h: 440, heal: 1.9, ring: 0.8 }),
  c({ id: 'machi', name: '街をのせたひと', role: '守り', line: 'ため息を受けても、灯がゆれにくい。輪を合わせるのは苦手。', lock: '思い出のかけらを、八つ集める', walk: 215, h: 455, guard: 0.55, ring: 0.7, heart: 110 }),
  c({ id: 'oto', name: '音のひと', role: '探索', line: '次にくる気持ちが、先に聞こえる。隠れたかけらの方角もわかる。', lock: '商店街の音の店で、耳をすます', walk: 275, h: 440, see: true, heart: 85 }),
  c({ id: 'hoshi', name: '星の旅人', role: '粘り', line: '灯が消えそうになると、一度だけもちなおす。足はいちばん遅い。', lock: '屋上の望遠鏡で、月をのぞく', walk: 190, h: 460, guard: 0.9 }),
]
export const MATES: Cast[] = [
  c({ id: 'moku', name: 'モク', role: '相棒', line: '一度だけほえて、次のため息を止める。', mate: true, h: 170, walk: 330 }),
  c({ id: 'cat', name: '額に石の猫', role: '相棒', line: '一度だけ石をともし、心の灯を分けてくれる。', mate: true, lock: '第3章「屋上の月」を、最後まで届ける', h: 185, walk: 330 }),
]
export const who = (id: string) => CAST.find((x) => x.id === id) ?? CAST[0], mate = (id: string) => MATES.find((x) => x.id === id) ?? MATES[0]
