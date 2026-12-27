// 猫の1部屋（台所）の決まり。画面(app.js)と全数の確かめ(tools/check.js)が同じ物を使う。
// 筋: ~/Documents/Claude/outputs/harness/2026-12-23_plausible/rules5.md（現実でそうなるかを、絵を描く前に聞いて決めた）
// act は {s: 次の状態, k: 文の名前} を返す。文そのものは src/text/*.json
(function (g) {
  const start = () => ({ at: 'floor', mouth: '', human: 'garden', lock: 1, keys: { red: 'hook', blue: 'hook', green: 'hook' }, mug: 1, plant: 1, pen: 1, books: 0, eye: '', won: 0 });
  const REACH = { floor: ['vac', 'chair', 'flap', 'bowl', 'fridgedoor', 'door', 'gap'], chair: ['pen'], counter: ['mug', 'plant', 'tap', 'books'], sill: ['window'], fridge: ['hookred', 'hookblue', 'hookgreen'] };
  const SEE = ['vac', 'chair', 'flap', 'bowl', 'counter', 'books', 'mug', 'sill', 'fridge', 'hookred', 'hookblue', 'hookgreen', 'window', 'plant', 'pen', 'tap', 'door', 'gap'];
  const JUMP = { floor: ['chair', 'counter'], chair: ['floor'], counter: ['floor', 'sill', 'fridge'], sill: ['counter', 'floor', 'fridge'], fridge: ['counter', 'floor', 'sill'] };
  const VERBS = ['jump', 'push', 'sit', 'mouth', 'stare', 'go'];
  const colOf = x => (/^(hook|key)(red|blue|green)$/.test(x) ? x.replace(/^(hook|key)/, '') : '');
  const inGap = s => Object.keys(s.keys).find(k => s.keys[k] === 'gap') || '';
  const reach = (s, a, x) => x === 'books' && s.books ? a === 'sill' : colOf(x) ? a === (s.keys[colOf(x)] === 'hook' ? 'fridge' : 'floor') : REACH[a].includes(x);
  function act(s0, verb, x) {
    const s = JSON.parse(JSON.stringify(s0)); if (verb !== 'stare') s.eye = '';
    const near = reach(s, s.at, x), say = k => ({ s, k, p: {} }), key = colOf(x);
    if (s.won) return say('won');
    // 落とすと割れる音がして、外の飼い主が窓まで来る
    const crash = k => { if (s.human === 'window') return say(k + '.seen'); s.human = 'window'; return say(k); };
    // くわえた鍵を、窓の飼い主に見せる（初めて遊ぶ役が6人とも試した）。緑なら、猫ドアを開けてくれる
    const show = () => { if (s.mouth !== 'green') return 'show.' + s.mouth; const l = s.lock; s.lock = 0; return l ? 'show.green' : 'show.green.open'; };
    if (verb === 'jump') { if (!JUMP[s.at].includes(x)) return say('far'); s.at = x; return say(x === 'sill' && s.human === 'window' ? 'at.sill.human' : 'at.' + x); }
    if (verb === 'push') {
      if (!near) return say('far');
      if (key) { const w = s.keys[key]; if (w === 'gap') return say('push.gap'); if (w !== 'hook') return say('push.key'); s.keys[key] = key === 'green' ? 'gap' : 'floor'; s.at = 'floor'; return say(key === 'green' ? 'push.hook.gap' : 'push.hook'); }  // 冷蔵庫から飛びついて、鍵といっしょに床へ
      switch (x) {
        case 'mug': case 'plant': if (!s[x]) return say('push.gone'); s[x] = 0; return crash('push.' + x);
        case 'books': if (s.books) return say('push.books2'); s.books = 1; return say(s.human === 'window' ? 'push.books.seen' : 'push.books');  // 倒れるだけでは、外まで聞こえない
        case 'pen': if (!s.pen) return say('push.gone'); s.pen = 0; return say('push.pen');
        case 'flap': return say(s.lock ? (s.human === 'window' ? 'push.flap.seen' : 'push.flap') : 'push.flap.open');
        // 飼い主の前で触った物は、1つ目に見せた物になる（2つ目は、じっと見る）
        case 'gap': if (inGap(s) && s.human === 'window') s.eye = 'gap'; return say(inGap(s) ? (s.human === 'window' ? 'push.gap.seen' : 'push.gap') : 'push.gap0');
        case 'vac': if (s.human === 'window') s.eye = 'vac'; return say(s.human === 'window' ? 'push.vac.seen' : 'push.vac');
        case 'window': return say(s.human !== 'window' ? 'push.window.none' : s.mouth ? show() : 'push.window');
        default: return say('push.' + x);
      }
    }
    if (verb === 'sit') { if (!near) return say('far'); return say(x === 'vac' && inGap(s) ? 'sit.vac.gap' : x === 'vac' && s.human === 'window' ? 'sit.vac.seen' : ['vac', 'bowl', 'books'].includes(x) ? 'sit.' + x : 'sit.other'); }
    if (verb === 'mouth') {
      if (x === 'drop') { if (!s.mouth) return say('mouth.empty'); s.keys[s.mouth] = 'floor'; s.mouth = ''; return say('mouth.drop'); }
      if (!near) return say('far');
      if (key) { if (s.keys[key] === 'hook') return say('far'); if (s.keys[key] === 'gap') return say('push.gap'); const had = s.mouth; if (had) s.keys[had] = 'floor'; s.keys[key] = 'mouth'; s.mouth = key; return say(had ? 'mouth.swap' : 'mouth.key'); }
      return say('push.other');
    }
    if (verb === 'go') { // 猫ドアをくぐって、庭の飼い主の所へ
      if (x !== 'flap' || !near) return say('far'); if (s.lock) return say('push.flap'); if (!s.mouth) return say('go.empty');
      if (s.mouth === 'green') { s.won = 1; return say('go.win'); } const c = s.mouth; s.keys[c] = 'floor'; s.mouth = ''; return say('go.' + c);
    }
    if (verb === 'stare') {
      if (s.human === 'garden') return say('stare.nobody');
      if (x === 'window' && s.mouth) { s.eye = ''; return say(show()); }
      const e = s.eye; s.eye = x; if (x === 'flap' && s.lock) { s.lock = 0; s.eye = ''; return say('stare.flap'); }
      const both = (p, q) => (e === p && x === q) || (e === q && x === p);
      if (e && e !== x) {
        const k = colOf(e) || colOf(x), other = colOf(e) ? x : e;
        if (both('vac', 'gap')) { const c = inGap(s); if (!c) return say('two.gap0'); s.keys[c] = 'floor'; s.eye = ''; return say('two.gap'); }
        if (k && other === 'door') return say('two.door.' + k); if (k && other === 'flap') return say(k === 'green' ? 'two.key.flap' : 'two.key.wrong'); if (both('vac', 'bowl')) return say('two.vac.bowl'); if ([['vac', 'mug'], ['vac', 'plant']].some(([p, q]) => both(p, q) && !s[q])) return say('two.vac.mess'); if (k && other === 'window') return say('two.key.window'); if (both('bowl', 'fridge')) return say('two.bowl.fridge'); if (both('flap', 'door')) return say('two.flap.door');
        // つながらない2つ目は、それ1つを見せたとして返す（1つ目として覚える）。大事な手がかりの返事が「わかんない」に隠れないように
      }
      if (colOf(x)) return say('stare.key'); const v = { flap: 'flap.open', gap: inGap(s) ? 'gap' : 'gap0', mug: s.mug ? 'mug' : 'mug.gone', plant: s.plant ? 'plant' : 'plant.gone', books: s.books ? 'books' : 'other' }[x] || x;
      return say(['flap.open', 'gap', 'gap0', 'mug', 'mug.gone', 'plant', 'plant.gone', 'books', 'vac', 'door', 'bowl', 'fridge', 'window'].includes(v) ? 'stare.' + v : e && e !== x ? 'two.no' : 'stare.other');
    }
    return say('push.other');
  }
  // 離れた物を押した時に、猫が自分で行く道
  function hops(goal, from) { const q = [[from]], seen = new Set([from]); while (q.length) { const p = q.shift(), a = p[p.length - 1]; if (goal(a)) return p.slice(1); for (const n of JUMP[a]) if (!seen.has(n)) { seen.add(n); q.push(p.concat(n)); } } return null; }
  function plan(s, verb, x) {
    if (verb === 'jump') { const p = hops(a => a === x, s.at); return p && p.length ? p.map(n => ['jump', n]) : [['jump', x]]; }
    const goal = verb === 'stare' ? () => true : x === 'drop' ? a => a === 'floor' : a => reach(s, a, x);
    return (hops(goal, s.at) || []).map(n => ['jump', n]).concat([[verb, x]]);
  }
  // 今どこで詰まっているか（ヒントの名前）
  function stuck(s) { const g = s.keys.green; return s.won ? '' : s.human === 'garden' ? 'noise' : s.lock ? 'flap' : g === 'hook' ? 'key' : g === 'gap' ? 'gap' : g === 'floor' ? 'take' : 'go'; }
  g.ROOM = { start, act, plan, stuck, colOf, inGap, REACH, SEE, JUMP, VERBS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
