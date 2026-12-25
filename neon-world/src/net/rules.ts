/** 会話の決まり。画面とサーバーの両方が、この同じ表で確かめる */
export const LIMIT = { chars: 80, room: 8, gapMs: 1500, strikes: 3, windowMin: 10, muteMin: [10, 60, 1440], reporters: 3, reportDays: 30 } as const
export type Verdict = { ok: true; text: string } | { ok: false; why: 'empty' | 'personal' | 'abuse' | 'meet'; strike: boolean }
export const WHY: Record<string, string> = {
  empty: '文字を入れてください。', long: `${LIMIT.chars}文字までです。`, fast: '少し間をあけて送ってください。', same: '同じ文が続いています。',
  personal: '住所、電話番号、IDなどは送れません。あなたと相手を守るためです。',
  abuse: '相手を傷つける言葉は送れません。くり返すと、しばらく送れなくなります。',
  meet: '会う約束や連絡先の交換は、ここではできません。くり返すと、しばらく送れなくなります。',
  mute: 'いまは送れません。',
}
const KANJI = '〇一二三四五六七八九'
/** 表記のゆれをそろえる：全角、かな、すき間、伏せ字の記号 */
export const flat = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s\u200b-\u200f\u2060\ufeff・.,、。_*~|/\\'"`^!?！？…-]/g, '').replace(/ー+/g, 'ー')
const digits = (s: string) => s.normalize('NFKC').replace(/[零〇一二三四五六七八九]/g, (c) => (c === '零' ? '0' : String(KANJI.indexOf(c)))).replace(/[\s\-‐‑–—ー−.()・,、_の]/g, '')
const PERSONAL = [/(らいん|line)(の)?(id|あいでぃ|交換|おしえ|教え|やって|追加)/, /(id|あいでぃ)(交換|おしえ|教え|は|:|：|=)/, /(いんすた|instagram|insta|かかお|kakao|でぃすこ|discord|てれぐらむ|telegram|すなちゃ|snapchat|tiktok|ついった|twitter)(の)?(id|垢|交換|おしえ|教え|やって|dm|は|:|：|@)/, /(電話|でんわ|携帯|けいたい)(番号)?(おしえ|教え|は[0-9])/, /(住所|本名|学校名|めーるあど|めあど)(は|を|:|：|おしえ|教え)/, /(都|道|府|県)[^のはがをにで]{1,8}(市|区|町|村|郡)[^はがをに]{0,14}[0-9]/, /[0-9]+丁目|[0-9]+番地/]
const RAW = [/[\w.+-]+\s*(@|＠|\(at\)|あっと)\s*[\w-]+\s*(\.|どっと)\s*\w+/i, /https?:|www\.|\b[\w-]+\.(com|net|jp|me|gg|io|link|ly|app|xyz)\b/i, /[@＠][\w.]{3,}/, /〒|\b\d{3}-\d{4}\b/]
const ABUSE = [/死ね|しね(?!ま)|氏ね|殺す|ころす|殺して|ころして|消えろ|きえろ|くたばれ|自殺しろ/, /きもい|きもっ|うざい|ぶす(?!け)|でぶ|ごみくず|くず(?=が|やろう|野郎|$)|かす(?=が|野郎|$)|ばか(?=が|やろう|野郎|じゃ|か|$)|馬鹿(?=が|野郎|か|$)|あほ(?=が|か|$)|まぬけ|ちしょう|がいじ|きちがい/, /fuck|bitch|killyou|kys|nigg|faggot/]
const MEET = [/(会|あ)(お|い|え)(う|おう|たい|ない|ません|ませんか|る)?.{0,6}(りある|駅|家|うち|ほてる|今日|明日|週末|ふたり|二人)|りある(で)?(会|あお|あい|あえ)|(実際|直接)(に)?(会|あお|あい|あえ)/, /出会い|であい(もと|ちゅう|けい)|彼氏(募集|いる)|彼女(募集|いる)|ぱぱ活|まま活|援(交|助交際)|割り切り|せふれ|えっち|せっくす|おなに|ちんこ|まんこ|おっぱい|裸|下着/, /(どこ|何処)(に)?(住み|住んで|ずみ|すみ)|何歳|なんさい|歳いくつ|年(れい|齢)(おしえ|教え|は)|(顔|自撮り|じどり)?(写真|写め|しゃめ|自撮り)(を)?(送|おく|ちょうだい|見せ|みせ)|(二人|ふたり)きり/]
export const check = (input: string): Verdict => {
  const text = input.normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim(); if (!text) return { ok: false, why: 'empty', strike: false }
  const f = flat(text), n = text.normalize('NFKC')
  if (ABUSE.some((r) => r.test(f))) return { ok: false, why: 'abuse', strike: true }
  if (MEET.some((r) => r.test(f))) return { ok: false, why: 'meet', strike: true }
  if (/(^|\D)(\+?81|0)\d{8,10}(?!\d)/.test(digits(text)) || RAW.some((r) => r.test(n)) || PERSONAL.some((r) => r.test(f))) return { ok: false, why: 'personal', strike: false }
  return { ok: true, text }
}
/** 名前は自由入力にせず、組み合わせから選ぶ。名前で連絡先を渡せないようにするため */
export const NAMES_A = ['藍の', '月夜の', '灯の', '雨あがりの', '夕焼けの', '霧の', '蓮の', '星待ちの', '帰り道の', '風鈴の', '縁側の', '銀河の'], NAMES_B = ['きつね', 'うさぎ', 'こいぬ', 'ほたる', 'すずめ', 'くらげ', 'ねこ', 'かえる', 'つばめ', 'こぐま', 'しか', 'ふくろう']
export const named = (i: number) => NAMES_A[Math.floor(i / 12) % 12] + NAMES_B[i % 12]
/** やりとりの形 */
export type Msg = { id: string; who: string; name: number; text: string; at: number; sig: string }
export type Up = { t: 'say'; text: string } | { t: 'report'; msg: Msg; kind: 'abuse' | 'meet' | 'personal' | 'other' } | { t: 'name'; name: number }
export type Down = { t: 'hello'; who: string; n: number; mute: number } | { t: 'msg'; msg: Msg } | { t: 'no'; why: string; left?: number; until?: number } | { t: 'n'; n: number } | { t: 'thanks' }
