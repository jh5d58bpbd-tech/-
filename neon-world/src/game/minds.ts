/** 人の中で固まってしまった思い。名と、ほどけたときに思い出す言葉 */
export type Mind = { name: string; line: string; tint: string; hp: number }
export const MINDS: Mind[] = [
  { name: '焦り', line: '急がなくても、夕焼けは待っていた', tint: '#ff7a3c', hp: 62 },
  { name: 'さみしさ', line: '窓の明かりは、ずっとついていた', tint: '#4fb4ff', hp: 90 },
  { name: 'あきらめ', line: 'あの日の続きを、まだ描いていい', tint: '#8a6cff', hp: 100 },
  { name: 'ねたみ', line: 'きれいだねと、言いたかっただけ', tint: '#ff5a9e', hp: 96 },
  { name: '見栄', line: 'ほんとうは、手をつないで帰りたかった', tint: '#ffb04a', hp: 100 },
  { name: '自責', line: 'もう、自分を許していい', tint: '#ff5a78', hp: 100 },
  { name: '後悔', line: 'ごめんねは、今からでも届く', tint: '#5ad2ff', hp: 100 },
  { name: '未練', line: 'さようなら。また、夢で', tint: '#b08cff', hp: 116 },
]
