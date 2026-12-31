// 将棋の決まりと相手の読み。画面からも Worker からも試験（jsc）からも同じ物を使う。
// 決まり・点の付け方は iPhone 版（Shogi-1.2.1 の MoveGenerator・Evaluator・SearchEngine）と同じ。tools/check.sh が手の数を突き合わせる
// 升: 0〜80 = 段*9+列（左上が 0。筋は 9-列）。駒: 0=空、1歩2香3桂4銀5金6角7飛8玉、成り+8、相手(後手)+16
// 手: from | to<<7 | 成り<<14。打つ手の from は 81+駒(1〜7)
const E = (() => {
  const BASE = [0, 100, 350, 450, 550, 600, 900, 1000, 0], PRO = [0, 630, 620, 640, 670, 0, 1150, 1300, 0]
  const F = [0, -1], GOLD = [[0, -1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1]]
  const ORT = [[0, -1], [0, 1], [1, 0], [-1, 0]], DIA = [[1, -1], [-1, -1], [1, 1], [-1, 1]]
  const ST = [[], [F], [], [[1, -2], [-1, -2]], [F, ...DIA], GOLD, [], [], [...ORT, ...DIA], GOLD, GOLD, GOLD, GOLD, [], ORT, DIA, []]
  const RA = [[], [], [F], [], [], [], DIA, ORT, [], [], [], [], [], [], DIA, ORT, []]
  const kind = p => ((p & 15) - 1 & 7) + 1, pro = p => (p & 15) > 8, val = p => pro(p) ? PRO[kind(p)] : BASE[kind(p)]
  const steps = [], rays = [], score = new Int32Array(32 * 81), VAL = new Int32Array(32), KIND = new Uint8Array(32)
  const near = [...Array(81)].map((_, s) => { const o = []; for (const [x, y] of ST[8]) { const c = s % 9 + x, r = (s / 9 | 0) + y; if (c >= 0 && c < 9 && r >= 0 && r < 9) o.push(r * 9 + c) } return o })
  for (let p = 1; p < 32; p++) {
    if (p === 16) continue
    const k = p & 15, g = p > 16, sg = g ? -1 : 1; KIND[p] = kind(p); VAL[p] = kind(p) === 8 ? 100000 : val(p)
    for (let s = 0; s < 81; s++) {
      const c = s % 9, r = s / 9 | 0, st = [], ra = []
      for (const [x, y] of ST[k]) { const a = c + x, b = r + y * sg; if (a >= 0 && a < 9 && b >= 0 && b < 9) st.push(b * 9 + a) }
      for (const [x, y] of RA[k]) { const l = []; let a = c + x, b = r + y * sg; while (a >= 0 && a < 9 && b >= 0 && b < 9) { l.push(b * 9 + a); a += x; b += y * sg } if (l.length) ra.push(l) }
      steps[p * 81 + s] = st; rays[p * 81 + s] = ra
      const rank = g ? 9 - r : r + 1   // 自分から見た段（9=一番手前）
      let v = val(p)
      if (k === 1) v += Math.max(0, 7 - rank) * 4
      if (k === 8) v += (rank === 9 ? 24 : rank === 8 ? 18 : rank === 7 ? 4 : -16) + Math.abs(c - 4) * 3
      score[p * 81 + s] = g ? -v : v
    }
  }
  const last = (k, r, g) => { const n = g ? 8 - r : r; return k === 3 ? n < 2 : k < 3 && n < 1 }
  const zone = (r, g) => g ? r > 5 : r < 3
  // 局面: b 盤、h 持ち駒 [先手8][後手8]、t 手番(0/1)、k 玉の升、sc 点
  const make0 = (b, h, t) => { const P = { b: Uint8Array.from(b), h: Uint8Array.from(h || new Array(16).fill(0)), t: t || 0, k: [-1, -1], sc: 0 }; for (let s = 0; s < 81; s++) { const p = P.b[s]; if (!p) continue; P.sc += score[p * 81 + s]; if ((p & 15) === 8) P.k[p >> 4] = s } for (let i = 1; i < 8; i++)P.sc += (P.h[i] - P.h[8 + i]) * BASE[i] * .9; return P }
  const copy = P => ({ b: P.b.slice(), h: P.h.slice(), t: P.t, k: P.k.slice(), sc: P.sc })
  function make(P, m) {
    const f = m & 127, to = m >> 7 & 127, t = P.t, g = t << 4, b = P.b
    if (f > 80) { const k = f - 81; P.h[t * 8 + k]--; b[to] = k + g; P.sc += score[(k + g) * 81 + to] - (t ? -1 : 1) * BASE[k] * .9; P.t = 1 - t; return 0 }
    const p = b[f], q = m >> 14 ? p + 8 : p, c = b[to]
    b[f] = 0; b[to] = q; P.sc += score[q * 81 + to] - score[p * 81 + f]
    if (c) { P.sc -= score[c * 81 + to]; const k = KIND[c]; if (k < 8) { P.h[t * 8 + k]++; P.sc += (t ? -1 : 1) * BASE[k] * .9 } else P.k[1 - t] = -1 }
    if ((p & 15) === 8) P.k[t] = to
    P.t = 1 - t; return c
  }
  function unmake(P, m, c) {
    const f = m & 127, to = m >> 7 & 127, t = P.t = 1 - P.t, b = P.b
    if (f > 80) { const k = f - 81, p = b[to]; P.h[t * 8 + k]++; b[to] = 0; P.sc -= score[p * 81 + to] - (t ? -1 : 1) * BASE[k] * .9; return }
    const q = b[to], p = m >> 14 ? q - 8 : q
    b[f] = p; b[to] = c; P.sc -= score[q * 81 + to] - score[p * 81 + f]
    if (c) { P.sc += score[c * 81 + to]; const k = KIND[c]; if (k < 8) { P.h[t * 8 + k]--; P.sc -= (t ? -1 : 1) * BASE[k] * .9 } else P.k[1 - t] = to }
    if ((p & 15) === 8) P.k[t] = f
  }
  // s が、t の側の駒に利かされているか（逆向きに見る）
  function hit(P, s, t) {
    const b = P.b, g = t << 4, o = 1 - t << 4
    for (let k = 1; k < 16; k++) { if (k === 13) continue; const a = steps[(k + o) * 81 + s], w = k + g; for (let i = 0; i < a.length; i++)if (b[a[i]] === w) return true }
    for (const k of [2, 6, 7]) for (const l of rays[(k + o) * 81 + s]) for (let i = 0; i < l.length; i++) { const p = b[l[i]]; if (p) { if (p === k + g || k > 2 && p === k + 8 + g) return true; break } }
    return false
  }
  const inCheck = (P, t) => P.k[t] >= 0 && hit(P, P.k[t], 1 - t)
  // 疑似合法手。玉が取れるなら null
  function gen(P, caps) {
    const b = P.b, t = P.t, g = t << 4, o = []
    const put = (p, f, to) => { const k = p & 15, r = to / 9 | 0; if (k < 8 && k !== 5 && (zone(r, t) || zone(f / 9 | 0, t))) { o.push(f | to << 7 | 16384); if (last(k, r, t)) return } o.push(f | to << 7) }
    for (let f = 0; f < 81; f++) {
      const p = b[f]; if (!p || p >> 4 !== t) continue
      const a = steps[p * 81 + f], R = rays[p * 81 + f]
      for (let i = 0; i < a.length; i++) { const c = b[a[i]]; if (c ? c >> 4 === t : caps) continue; if ((c & 15) === 8) return null; put(p, f, a[i]) }
      for (let j = 0; j < R.length; j++) { const l = R[j]; for (let i = 0; i < l.length; i++) { const c = b[l[i]]; if (!c) { if (!caps) put(p, f, l[i]); continue } if (c >> 4 !== t) { if ((c & 15) === 8) return null; put(p, f, l[i]) } break } }
    }
    if (caps) return o
    for (let k = 1; k < 8; k++) {
      if (!P.h[t * 8 + k]) continue
      let fu = 0; if (k === 1) for (let s = 0; s < 81; s++)if (b[s] === 1 + g) fu |= 1 << s % 9
      for (let s = 0; s < 81; s++)if (!b[s] && !last(k, s / 9 | 0, t) && !(fu >> s % 9 & 1)) o.push(81 + k | s << 7)
    }
    return o
  }
  const safe = (P, m) => { const t = P.t, c = make(P, m), ok = !inCheck(P, t); unmake(P, m, c); return ok }
  // 打ち歩詰め
  function pawnMate(P, m) { make(P, m); const x = !(gen(P) || []).some(y => safe(P, y)); unmake(P, m, 0); return x }
  function legal(P) {
    return (gen(P) || genAll(P)).filter(m => {
      const f = m & 127, to = m >> 7 & 127; if ((P.b[to] & 15) === 8) return false
      if (!safe(P, m)) return false
      return !(f === 82 && P.k[1 - P.t] === to + (P.t ? 9 : -9) && pawnMate(P, m))
    })
  }
  const genAll = P => []
  const evaluate = P => { let s = P.sc; for (let t = 0; t < 2; t++) { const k = P.k[t]; if (k < 0) continue; let n = 0; for (const q of near[k]) { const p = P.b[q]; if (p && p >> 4 === t && (p & 15) !== 8) { const d = p & 15; if (d === 4 || d === 5 || d > 8) n++ } } s += (t ? -12 : 12) * n } return P.t ? -s : s }
  const INF = 1e6, MATE = 1e5
  let nodes = 0, limit = Infinity, dead = false
  const mvv = (P, m) => { const f = m & 127, c = P.b[m >> 7 & 127]; return (c ? VAL[c] * 10 - VAL[P.b[f]] / 10 : 0) + (m >> 14) * 400 }
  const order = (P, l) => { const w = l.map(m => mvv(P, m)); return l.map((m, i) => i).sort((a, b) => w[b] - w[a] || a - b).map(i => l[i]) }
  function quies(P, a, b, ply, q) {
    if (++nodes > limit) { dead = true; return 0 }
    const l = gen(P, true); if (!l) return MATE - ply
    let best = evaluate(P); if (best >= b || q <= 0) return best
    if (best > a) a = best
    for (const m of order(P, l)) { const c = make(P, m), s = -quies(P, -b, -a, ply + 1, q - 1); unmake(P, m, c); if (dead) return 0; if (s > best) { best = s; if (s > a) a = s; if (a >= b) break } }
    return best
  }
  function nega(P, d, a, b, ply) {
    if (d <= 0) return quies(P, a, b, ply, 4)
    if (++nodes > limit) { dead = true; return 0 }
    const l = gen(P); if (!l) return MATE - ply
    let best = -INF
    for (const m of order(P, l)) { if ((m & 127) === 82 && P.k[1 - P.t] === (m >> 7 & 127) + (P.t ? 9 : -9) && pawnMate(P, m)) continue; const c = make(P, m), s = -nega(P, d - 1, -b, -a, ply + 1); unmake(P, m, c); if (dead) return 0; if (s > best) { best = s; if (s > a) a = s; if (a >= b) break } }
    return best === -INF ? ply - MATE : best
  }
  function root(P, l, d, win) {
    const o = []; let best = -INF
    for (const m of l) { const c = make(P, m), s = -nega(P, d - 1, -INF, -(best - win - 1), 1); unmake(P, m, c); if (dead) return null; o.push([m, s]); if (s > best) best = s }
    return o.sort((x, y) => y[1] - x[1])
  }
  // 32ビットの乱数。同じ種なら、どの端末でも同じ手になる
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const hash = a => { let h = 2166136261; for (const x of a) { h = Math.imul(h ^ x, 16777619) } return h >>> 0 }
  const key = P => hash([...P.b, ...P.h, P.t])
  // その手で、動かした駒がただ同然で取られるか（取り合いの読み）
  const net = (P, m) => { const before = P.t ? -P.sc : P.sc, c = make(P, m); const s = -quies(P, -INF, INF, 1, 4); unmake(P, m, c); return s - before }
  // 段: [深さ, 1つ深く読む割合, 抽選の幅, 見落とす割合]
  const LV = { 15: [1, 0, 800, .43], 14: [1, 0, 800, .27], 13: [1, 0, 700, .2], 12: [1, 0, 560, .09], 11: [1, 0, 430, .04], 10: [1, 0, 270, 0], 9: [1, .04, 180, 0], 8: [1, .2, 150, 0], 7: [1, .45, 150, 0], 6: [1, .9, 150, 0], 5: [2, .35, 140, 0], 4: [2, .8, 110, 0], 3: [3, .35, 100, 0] }
  // seen: 前に出た局面の key → 回数。avoid: 直前に自分が離れた升へ戻す手
  function think(P, lv, seed, seen, recent, cap) {
    const [d0, deeper, win, blind] = LV[lv], R = rng(seed); let l = legal(P)
    if (!l.length) return null
    nodes = 0; limit = Infinity; dead = false
    const m1 = mate1(P, l); if (m1 && (blind < .1 || R() > blind)) return m1
    if (seen) { const k = l.filter(m => { const c = make(P, m), n = seen[key(P)] || 0; unmake(P, m, c); return n < 2 }); if (k.length) l = k }
    const back = m => recent && recent.some(r => (r & 127) < 81 && (r >> 7 & 127) === (m & 127) && (r & 127) === (m >> 7 & 127) && !P.b[m >> 7 & 127])
    let d = R() < deeper ? d0 + 1 : d0
    if (blind || d === 1 && !inCheck(P, P.t)) { const k = l.filter(m => net(P, m) > -550); if (k.length) l = k }
    if (blind && R() < blind) { const k = l.filter(m => !P.b[m >> 7 & 127] || VAL[P.b[m >> 7 & 127]] < 550); if (k.length) l = k; return l[R() * l.length | 0] }
    limit = nodes + (cap || 400000)
    let done = null, ord = order(P, l)
    for (let i = 1; i <= d; i++) { const r = root(P, ord, i, win); if (!r) break; done = r; ord = r.map(x => x[0]) }
    dead = false; limit = Infinity
    if (!done) return l[0]
    for (const x of done) if (Math.abs(x[1]) < 9e4 && back(x[0])) x[1] -= win + 60
    done.sort((a, b) => b[1] - a[1])
    const th = done[0][1] - win, pool = done.filter(x => x[1] >= th), W = pool.map(x => x[1] - th + 25); let t = R() * W.reduce((a, b) => a + b, 0)
    for (let i = 0; i < pool.length; i++) { t -= W[i]; if (t < 0) return pool[i][0] }
    return pool[0][0]
  }
  // 相手の段。ふだんは一番弱い15級、はっきり勝っている時だけ10級で早く決める。強さの比べは tools/foe.js
  const FOE = [15, 10], foe = P => judge(P, 1) > 2500 ? FOE[1] : FOE[0]
  function mate1(P, l) { const t = P.t; for (const m of l || legal(P)) { const c = make(P, m); const w = inCheck(P, 1 - t) && !legal(P).length; unmake(P, m, c); if (w) return m } return 0 }
  // 点（手番から見て）。深さ d の読み
  const judge = (P, d) => { nodes = 0; limit = Infinity; dead = false; return nega(P, d, -INF, INF, 0) }
  const best = (P, d) => { nodes = 0; limit = Infinity; dead = false; const l = legal(P); if (!l.length) return null; const m = mate1(P, l); return m ? [m, MATE] : root(P, order(P, l), d, 0)[0] }
  const perft = (P, d) => { const l = legal(P); if (d <= 1) return l.length; let n = 0; for (const m of l) { const c = make(P, m); n += perft(P, d - 1); unmake(P, m, c) } return n }
  const LET = ' plnsgbrk'
  const fromSfen = s => { const [b, t, h] = s.split(' '), B = new Array(81).fill(0), H = new Array(16).fill(0); let i = 0, up = 0; for (const c of b) { if (c === '/') continue; if (c === '+') { up = 8; continue } if (c > '0' && c <= '9') { i += +c; continue } const l = c.toLowerCase(); B[i++] = LET.indexOf(l) + up + (l === c ? 16 : 0); up = 0 } let n = ''; if (h && h !== '-') for (const c of h) { if (c >= '0' && c <= '9') { n += c; continue } const l = c.toLowerCase(); H[(l === c ? 8 : 0) + LET.indexOf(l)] += +(n || 1); n = '' } return make0(B, H, t === 'w' ? 1 : 0) }
  const toSfen = P => { let o = ''; for (let r = 0; r < 9; r++) { let n = 0; for (let c = 0; c < 9; c++) { const p = P.b[r * 9 + c]; if (!p) { n++; continue } if (n) o += n; n = 0; const l = LET[KIND[p]]; o += (pro(p) ? '+' : '') + (p > 16 ? l : l.toUpperCase()) } if (n) o += n; if (r < 8) o += '/' } let h = ''; for (let t = 0; t < 2; t++)for (let k = 7; k; k--) { const n = P.h[t * 8 + k]; if (n) h += (n > 1 ? n : '') + (t ? LET[k] : LET[k].toUpperCase()) } return o + (P.t ? ' w ' : ' b ') + (h || '-') }
  return { make0, copy, make, unmake, hit, inCheck, legal, think, foe, FOE, pawnMate, mate1, judge, best, perft, fromSfen, toSfen, key, rng, hash, evaluate, KIND, VAL, LV, nodes: () => nodes }
})()
if (typeof globalThis !== 'undefined') globalThis.E = E
