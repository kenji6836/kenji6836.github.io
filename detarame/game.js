'use strict'
const $ = s => document.querySelector(s), W = [, 'pawn', 'lance', 'knight', 'silver', 'gold', 'bishop', 'rook', 'king']
const NAME = [, '歩', '香', '桂', '銀', '金', '角', '飛', '玉'], UP = [, 'と', '成香', '成桂', '成銀', , '馬', '竜'], KAN = '一二三四五六七八九'
const pic = p => `url(art/${p > 16 ? 'g' : 's'}_${W[E.KIND[p]]}${(p & 15) > 8 ? '_up' : ''}.webp)`, nameOf = p => ((p & 15) > 8 ? UP : NAME)[E.KIND[p]], sq = s => 9 - s % 9 + KAN[s / 9 | 0]
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('detarame.' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('detarame.' + k, JSON.stringify(v)) } catch { } } }
const Q = new URLSearchParams(location.search), DAY = 864e5
const today = () => { const n = new Date(), s = Date.parse(CONF.start + 'T00:00:00Z'); return Math.max(0, Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - s) / DAY)) }
const BOX = !!CONF.box   // ゲームの置き場（PLiCy など）に zip で置く形。頁は1枚だけで、盤の番号は ?b= で受ける
const asked = BOX && /^\d+$/.test(Q.get('b') || '') && +Q.get('b') < BOARDS.length ? +Q.get('b') : null
const no = BOARD ?? asked ?? today() % BOARDS.length, B = BOARDS[no]          // BOARD は、リンクの頁だけが持つ番号
const gen = Math.min(9, +Q.get('g') || 0), foe = /^([WLD])(\d{1,3})$/.exec(Q.get('r') || '')   // 送ってくれた人の結果
const fromApp = Q.get('from') === 'app' || !!CONF.box && !CONF.boxApp   // 将棋アプリの中から来た人。別に数え、アプリの宣伝は出さない
const first = !store.get('met', false); store.set('met', true)
// 数えるのは回数だけ。人を見分ける番号は送らない
// GoatCounter の「Sessions」は切って使う（住所と機種が同じ2台を1人にまとめるため）。代わりに、初めての人の同じ出来事は、ここで1回だけ送る
const sent = new Set, track = e => { const p = `${e}-${first ? 'new' : 'again'}-g${gen}-b${no}${fromApp ? '-app' : ''}`; if (!CONF.count || first && sent.has(p)) return; sent.add(p); new Image().src = `${CONF.count}?e=1&p=${p}&rnd=${Math.random()}` }
let P, moves, sel = null, dest = [], busy = false, over = null, seen, hist, graph, undo, lose = 0, tick = 0, ask = null
const slot = 'b' + no, rec = store.get(slot, { tries: 0, best: null })

let ac, wav = {}, mute = store.get('mute', false)
function sound(n) { if (!ac || mute || !wav[n]) return; const s = ac.createBufferSource(); s.buffer = wav[n]; s.connect(ac.destination); s.start() }
addEventListener('pointerdown', () => { if (ac) { if (ac.state !== 'running') ac.resume(); return } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A; for (const n of ['koma-1', 'koma-2', 'koma-3', 'win']) fetch(`art/${n}.wav`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b, x => wav[n] = x)).catch(() => { }) })

const cells = [...Array(81)].map((_, s) => { const b = document.createElement('button'); b.onclick = () => tap(s); $('#g').append(b); return b })
// 升の幅を1px 単位にそろえる（端数があると、盤の線が二重になる）
function fit() { const r = document.documentElement.style; r.removeProperty('--c'); r.setProperty('--c', Math.floor(cells[0].getBoundingClientRect().width) + 'px') }
addEventListener('resize', fit); fit()
for (const x of [3, 6]) for (const y of [3, 6]) { const d = document.createElement('div'); d.className = 'star'; d.style.left = `calc(var(--c)*${x})`; d.style.top = `calc(var(--c)*${y})`; $('#g').append(d) }
for (const g of 'sg') for (const k of W.slice(1)) for (const u of ['', '_up']) if (!(u && (k === 'gold' || k === 'king'))) new Image().src = `art/${g}_${k}${u}.webp`

function start(list = []) {
  tick++; P = E.fromSfen(B.sfen); moves = []; seen = {}; hist = []; graph = [0]; undo = 0; lose = 0; sel = null; dest = []; over = null; busy = false; closeAsk(); document.body.classList.remove('end'); note()
  for (const m of list) { if (!E.legal(P).includes(m)) break; put(m) }
  draw(); foot(); if (!over && P.t) reply()
}
function note() { const k = E.key(P); seen[k] = (seen[k] || 0) + 1; hist.push([k, E.inCheck(P, P.t), P.t]) }
function put(m) { E.make(P, m); moves.push(m); note(); if (!P.t || moves.length < 2) graph.push(Math.round(E.judge(P, 1)) * (P.t ? -1 : 1)); finish() }
function finish() {
  if (P.t) lose = E.judge(P, 1) < -4000 ? lose + 1 : 0   // 相手の番で、相手が大差で負けている事が続いた数（自分が指した直後の盤で見る）。記録から作り直しても同じになる
  const k = E.key(P), n = moves.length
  if (!E.legal(P).length) over = { r: P.t ? 'W' : 'L', why: E.inCheck(P, P.t) ? '詰み' : '指せる手なし' }
  else if (seen[k] > 3) {
    const i = hist.findIndex(h => h[0] === k), span = hist.slice(i), all = t => { const a = span.filter(h => h[2] === t); return a.length && a.every(h => h[1]) }
    over = all(0) ? { r: 'W', why: '相手の連続王手' } : all(1) ? { r: 'L', why: '連続王手は反則' } : { r: 'D', why: '同じ局面が4回' }
  } else if (n >= 320) over = { r: 'D', why: '320手' }
}

function draw() {
  const last = moves.length ? moves[moves.length - 1] >> 7 & 127 : -1, chk = E.inCheck(P, P.t) ? P.k[P.t] : -1
  cells.forEach((b, s) => {
    const p = P.b[s], on = dest.includes(s)
    b.innerHTML = p ? `<i style="background-image:${pic(p)}"></i>` : ''
    b.className = [s === last && 'last', s === sel && 'sel', s === chk && 'chk', on && (p ? 'cap' : 'to')].filter(Boolean).join(' ')
    b.setAttribute('aria-label', sq(s) + (p ? (p > 16 ? '相手の' : 'あなたの') + nameOf(p) : '') + (on ? '、動かせます' : ''))
  })
  for (const t of [0, 1]) {
    let o = ''
    for (let k = 7; k; k--) { const n = P.h[t * 8 + k]; if (n) o += `<button data-k="${k}" ${t ? 'tabindex="-1"' : ''} class="${!t && sel === 81 + k ? 'on' : ''}" aria-label="${NAME[k]}${n}枚"><i style="background-image:${pic(k + t * 16)}"></i>${n > 1 ? `<b>${n}</b>` : ''}</button>` }
    $('#h' + t).innerHTML = o || `<span>${t ? (moves.length ? '相手の駒台' : '並びだけ、でたらめ。動き方は普通の将棋') : '取った駒はここに入り、また使えます'}</span>`
  }
}
$('#h0').onclick = e => { const b = e.target.closest('button'); if (b) tap(81 + +b.dataset.k) }

let hush
function say(t, ms = 2200) { const e = $('#say'); if (!e) return; clearTimeout(hush); e.textContent = t; if (ms) hush = setTimeout(() => { if (!over && $('#say')) $('#say').textContent = turn() }, ms) }
const turn = () => busy ? '相手が考えています' : E.inCheck(P, 0) ? '王手！ 玉を守ってください' : moves.length ? 'あなたの番' : '手前の駒があなた。先に指します'
function foot() {
  if (over) return ending()
  const top = `<div class="say"><span id="say">${turn()}</span><em>${moves.length ? moves.length + '手' : ''}</em></div>`, snd = `<button id="snd">${mute ? '音 なし' : '音 あり'}</button>`
  if (moves.length < 2) { $('#foot').innerHTML = top + `<div class="bar"><button id="show" style="flex:2.4">この盤を人に見せる</button>${snd}</div>`; $('#show').onclick = show; return sndOn() }
  $('#foot').innerHTML = top + `<div class="bar"><button id="undo" ${busy || moves.length < 2 ? 'disabled' : ''}>待った</button><button id="quit" ${moves.length < 2 ? 'disabled' : ''}>投了</button>${snd}</div>`
  $('#undo').onclick = () => { if (busy || moves.length < 2) return; const u = undo + 1, l = moves.slice(0, -2); start(l); undo = u; save(); foot(); say('1手戻しました（結果に「待った」の数が出ます）') }
  $('#quit').onclick = e => { const b = e.target; if (b.dataset.y) { tick++; busy = false; over = { r: 'L', why: '投了' }; closeAsk(); sel = null; dest = []; draw(); foot() } else { b.dataset.y = 1; b.textContent = '本当に投了'; b.style.borderColor = 'var(--shuG)'; setTimeout(() => { if (b.isConnected) { delete b.dataset.y; b.textContent = '投了'; b.style.borderColor = '' } }, 2500) } }
  sndOn()
}
function sndOn() {
  $('#snd').onclick = e => { mute = !mute; store.set('mute', mute); e.target.textContent = mute ? '音 なし' : '音 あり' }
}
const save = () => store.set('now' + no, over ? null : { m: moves, u: undo })

function why(s) {   // 行けない升を押した時の訳
  if (sel === 82) { for (let r = 0; r < 9; r++)if (P.b[r * 9 + s % 9] === 1) return '二歩: この筋には、もうあなたの歩があります' }
  if (E.inCheck(P, 0)) return '王手です。玉を守る手だけ指せます'
  if (sel === 82 && !P.b[s] && P.k[1] === s - 9 && E.pawnMate(P, 82 | s << 7)) return '打ち歩詰め: 歩を打って詰ますのは反則です'
  if (sel > 81 && P.b[s]) return '駒のある升には打てません'
  return sel > 81 ? 'そこに打つと、駒の行き先が無くなります' : 'その駒は、そこへ動けません'
}
function tap(s) {
  if (busy || over || P.t) return
  if (ask) { closeAsk(); return }
  if (sel !== null && s < 81 && dest.includes(s)) {
    const both = E.legal(P).filter(m => (m & 127) === sel && (m >> 7 & 127) === s)
    if (both.length > 1) return askUp(both, s)
    return go(both[0])
  }
  const mine = s > 80 ? P.h[s - 81] > 0 : P.b[s] && P.b[s] < 16
  if (!mine) { if (sel !== null) say(why(s)); sel = null; dest = []; return draw() }
  if (sel === s) { sel = null; dest = [] } else { sel = s; dest = E.legal(P).filter(m => (m & 127) === s).map(m => m >> 7 & 127); if (!dest.length) say(E.inCheck(P, 0) ? '王手です。この駒では守れません' : '今は、この駒を動かせません') }
  draw()
}
function askUp(both, s) {
  const p = P.b[sel], d = document.createElement('div'); d.id = 'pro'
  for (const m of both.sort((a, b) => b - a)) { const u = m >> 14, b = document.createElement('button'); b.innerHTML = `<i style="background-image:${pic(p + u * 8)}"></i>${u ? '成る' : '成らない'}`; b.onclick = () => { closeAsk(); go(m) }; d.append(b) }
  $('#ban').append(d); ask = d
  const c = cells[0].offsetWidth, w = d.offsetWidth, x = Math.max(4, Math.min(c * 9 - w + 4, (s % 9 + .5) * c - w / 2)), r = s / 9 | 0; d.style.left = x + 'px'; d.style.top = (r < 4 ? (r + 1) * c + 10 : r * c - d.offsetHeight) + 'px'
}
function closeAsk() { if (ask) ask.remove(); ask = null }

// 駒を滑らせてから置く
function slide(m, then) {
  const f = m & 127, to = m >> 7 & 127, t = P.t, my = tick, c = cells[0].offsetWidth, d = document.createElement('div'); d.className = 'fly'
  const xy = s => [(s % 9 + .5) * c - c * .63, ((s / 9 | 0) + .5) * c - c * .63], A = f > 80 ? [xy(to)[0], t ? -c * 1.4 : c * 9.2] : xy(f), Z = xy(to)
  d.style.backgroundImage = pic(f > 80 ? f - 81 + t * 16 : P.b[f]); d.style.transform = `translate(${A[0]}px,${A[1]}px)`; if (f > 80) d.style.opacity = .3
  if (f < 81) cells[f].innerHTML = ''; $('#g').append(d); d.offsetWidth; d.style.transform = `translate(${Z[0]}px,${Z[1]}px)`; d.style.opacity = 1
  setTimeout(() => { d.remove(); if (my !== tick) return; const cap = P.b[to]; put(m); save(); sound(cap ? 'koma-2' : t ? 'koma-3' : 'koma-1'); if (navigator.vibrate && cap) navigator.vibrate(12); draw(); then() }, 225)
}
function go(m) { busy = true; sel = null; dest = []; draw(); if (moves.length === 0) track('first'); slide(m, () => { if (moves.length === 9) track('five'); if (over) return finale(); foot(); reply() }) }
function reply() {
  busy = true; foot(); const my = tick, t0 = performance.now()
  setTimeout(() => {
    if (my !== tick) return
    const mine = moves.filter((_, i) => i % 2).slice(-3)
    if (lose > 7) { over = { r: 'W', why: '相手が投了' }; busy = false; return finale() }
    const m = E.think(P, E.foe(P), E.hash([no, moves.length, E.key(P) & 65535, E.key(P) >>> 16]), seen, mine)
    setTimeout(() => { if (my === tick) slide(m, () => { busy = false; if (over) return finale(); foot(); if (E.inCheck(P, 0)) say(turn(), 0) }) }, Math.max(0, 520 - performance.now() + t0))
  }, 30)
}
// 詰みの形を見せてから、下に結果を出す。盤は隠さない
function finale() { busy = true; draw(); record(); for (const b of document.querySelectorAll('.bar button')) b.disabled = true; const my = tick; say(over.r === 'W' ? (over.why === '詰み' ? '詰み！' : over.why) : over.why === '詰み' ? '詰まされました' : over.why, 0); if (over.r === 'W') sound('win'); setTimeout(() => { if (my === tick) { busy = false; foot() } }, 1500) }

const R = { W: 'で勝ち', L: 'で負け', D: 'で引き分け' }, line = r => r[2] + '手' + R[r[1]]
function strip() {   // 形勢の流れ。8つに分け、あなた=青、五分=白、相手=橙
  const n = Math.min(8, graph.length), o = []
  for (let i = 0; i < n; i++) { const a = graph.slice(Math.floor(i * graph.length / n), Math.floor((i + 1) * graph.length / n)), v = a.reduce((x, y) => x + Math.max(-3000, Math.min(3000, y)), 0) / a.length; o.push(v > 350 ? '🟦' : v < -350 ? '🟧' : '⬜') }
  if (over.r !== 'D') o[n - 1] = over.r === 'W' ? '🟦' : '🟧'; return o.join('')
}
function record() {
  const n = moves.length
  if (!over.done) { over.done = true; rec.tries++; if (over.r === 'W' && (!rec.best || n < rec.best)) rec.best = n; store.set(slot, rec); save(); track(over.r === 'W' ? 'win' : 'end'); track('done') }   // done は勝ち負け共通。初めての人は1回だけ＝1局終えた人の数
}
function ending() {
  record(); const n = moves.length
  document.body.classList.add('end')
  const vs = foe ? versus(over.r, n) : over.r === 'W' ? (rec.tries > 1 ? rec.tries + '回目で' : '1回目で！') : over.why
  $('#foot').innerHTML = `<div class="res"><strong class="min">${n}手${R[over.r]}</strong><div><span>${vs}</span><u aria-label="形勢の流れ。青があなた、橙が相手">形勢${[...strip()].map(c => `<i class="${c === '🟦' ? 'a' : c === '🟧' ? 'z' : ''}"></i>`).join('')}</u></div></div><div class="bar"><button class="main" id="send">${over.r === 'W' ? '同じ盤を人に送る' : '同じ盤で「勝てる？」と送る'}</button><button id="again">もう1回</button></div><div class="more"><a id="other" href="${BOX ? `index.html?b=${(no + BOARDS.length - 1) % BOARDS.length}` : `${CONF.base}${(no + BOARDS.length - 1) % BOARDS.length}/${fromApp ? '?from=app' : ''}`}">別の盤で指す</a>${fromApp ? '' : `<a id="app" href="${CONF.app}">ふつうの将棋アプリ（無料）</a>`}</div>`
  $('#again').onclick = () => { store.set('now' + no, null); start(); track('again') }; $('#send').onclick = send; if (!fromApp) $('#app').onclick = () => track('app')
}
function versus(r, n) {
  const f = foe[1], m = +foe[2]
  if (r === 'W' && f !== 'W') return '送り主に勝った！'
  if (r === 'W') return n < m ? `送り主は${m}手。あなたが早い！` : n === m ? '送り主と同じ手数' : `送り主は${m}手。早さで負け`
  return f === 'W' ? `送り主は${m}手で勝ち` : r === f ? '送り主と引き分け' : '送り主は' + line(foe)
}
// 送る文。題を使って、1行で笑える形にする
const [mineT, foeT] = B.name.split(' 対 '), got = foeT ? `${mineT}対${foeT}の将棋で、` : B.name.startsWith('相手は') ? `${B.name}の将棋で、` : /枚$/.test(B.name) ? `${B.name}もらって、` : `${B.name}将棋で、`
const link = q => new URL(`${no}/?${q}g=${gen + 1}`, BOX ? CONF.site : new URL(CONF.base, location.href)).href   // 置き場の中の住所は、人に送っても開けないことがあるので、元の頁を送る
function send() {
  const n = moves.length
  const head = over.r === 'W' ? `${got}${n}手で勝った！${rec.tries > 1 ? `（${rec.tries}回目）` : ''}もっと早く勝てる？` : over.r === 'L' ? `${got}${n}手で負けた…。勝てる？` : `${got}${n}手で引き分け。勝てる？`
  track('send'); share(`${head}${undo ? `（待った${undo}回）` : ''}\n${strip()}（🟦が自分）`, link(`r=${over.r}${n}&`), '#send')
}
function show() { track('show'); share(foeT ? `${mineT}と${foeT}、将棋ならどっちが勝つと思う？` : `${B.name}の将棋。これ、勝てると思う？`, link(''), '#show') }
async function share(text, url, id) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text, url }); return } catch (e) { if (e.name === 'AbortError') return } }
  try { await navigator.clipboard.writeText(text + '\n' + url); $(id).textContent = 'コピーしました。貼って送れます' } catch { if (!BOX) return prompt('この文を送ってください', text + ' ' + url); const t = document.querySelector('#copy') || $(id).parentNode.insertAdjacentElement('afterend', Object.assign(document.createElement('textarea'), { id: 'copy', readOnly: true, rows: 4 })); t.value = text + '\n' + url; t.select(); let done = false; try { done = document.execCommand('copy') } catch { } if (done) { t.remove(); $(id).textContent = 'コピーしました。貼って送れます' } else { $(id).textContent = '下の文を写して送れます'; t.scrollIntoView({ block: 'end' }) } }
}

$('#t').textContent = B.name; const D = new Date; $('#day').textContent = (BOARD ?? asked) === null ? `今日のでたらめ将棋 ${D.getMonth() + 1}/${D.getDate()}・全員が同じ盤` : 'でたらめ将棋'
if (foe) { $('#foe').hidden = false; $('#foe').innerHTML = `<span class="l">送ってくれた人は</span><span class="s">送り主は</span><b class="min">${line(foe)}</b><br>この盤、勝てる？` }
const now = store.get('now' + no, null); start(now ? now.m : []); if (now) { undo = now.u; if (now.m.length) say('前の続きから') }
track('open')
