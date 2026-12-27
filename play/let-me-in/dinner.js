// 続きの場面「もう食べたでしょ？」の決まり。正本は ~/Documents/Claude/outputs/kenji-apps/cat-room/dinner/dinner.js。違いは、置き場の無い掃除機といすを外した事だけ。画面(app.js)と確かめ(tools/)が同じ物を使う
(function (g) {
  const start = () => ({ at: 'floor', flyer: 1, spoon: 0, tin: 0, bag: 0, eye: '', won: 0, askedBin: 0 });
  const JUMP = { floor: ['counter', 'pedal'], pedal: ['floor'], counter: ['floor', 'fridge'], fridge: ['counter', 'floor'] };
  const SEE = ['bowl', 'spoon', 'bin', 'sack', 'chart', 'sun', 'moon', 'flyer', 'cans', 'fridge', 'tap', 'door', 'human'];
  const can = (s, x) => (x === 'sun' || x === 'moon' ? !s.flyer : x === 'chart' || x === 'flyer' ? x === 'chart' ? !!s.flyer : !!s.flyer : true);
  const tick = x => ['chart', 'sun', 'moon'].includes(x);
  const REACH = { bowl: 'floor', bin: 'floor', sack: 'floor', door: 'floor', human: 'floor', spoon: 'counter', cans: 'counter', tap: 'counter', flyer: 'fridge', chart: 'fridge', sun: 'fridge', moon: 'fridge', fridge: 'floor' };
  function act(s0, v, x) {
    const s = JSON.parse(JSON.stringify(s0)), say = k => ({ s, k }); if (s.won) return say('won');
    if (v === 'jump') { if (!JUMP[s.at].includes(x)) return say('far'); s.at = x; s.eye = ''; if (x === 'pedal') { const was = s.tin; s.tin = 1; s.eye = 'bin'; return say(s.bag ? 'at.pedal3' : was ? 'at.pedal2' : 'at.pedal'); } return say('at.' + x); }
    if (!can(s, x)) return say('far');
    if (v === 'push') {
      if (s.at !== REACH[x] && !(x === 'bin' && s.at === 'pedal')) return say('far');
      if (x === 'flyer') { s.eye = ''; if (!(s.spoon && s.bag)) { const n = s.bat; s.bat = 1; return say(n ? 'push.flyer.back2' : 'push.flyer.back'); } s.flyer = 0; s.eye = 'moon'; return say('push.flyer'); }  // 落ちたら飼い主はもう夜の印を見ている。朝の印を見つめれば決まる
       // 証拠がそろうまでは、飼い主がすぐ貼り直す
      s.eye = ['spoon', 'bowl', 'sack', 'bin'].includes(x) ? x : ''; if (x === 'bin' && s.at === 'pedal') return say(s.bag ? 'at.pedal3' : 'at.pedal2');  // ふたが開いている時
      return say('push.' + x + (x === 'human' && s.spoon && s.bag || x === 'bowl' && s.spoon ? '2' : ''));  // 疑い始めた後に「もう食べたでしょ」へ戻さない
    }
    if (v === 'stare') {
      const e = s.eye, both = (p, q) => (e === p && x === q) || (e === q && x === p); s.eye = x; const open = s.at === 'pedal';
      if (e && e !== x) {
        const other = tick(e) ? x : e, t = tick(e) || tick(x);
        if (both('bowl', 'spoon') || both('tap', 'spoon')) { const was = s.spoon; s.spoon = 1; s.eye = ''; return say((was ? 'two.bowl.spoon2' : 'two.bowl.spoon') + next(s)); }
        if (both('bin', 'sack')) { if (!s.tin) return say('two.bin.sack0'); const was = s.bag; s.bag = 1; s.eye = ''; return say((was ? 'two.bin.sack2' : 'two.bin.sack') + next(s)); }
        if (both('sun', 'moon')) { s.eye = ''; s.won = 1; return say('win'); }
        if (t && other === 'bowl') return say(s.spoon ? 'two.bowl.chart2' : 'two.bowl.chart'); if (t && other === 'spoon') return say(s.spoon ? 'two.spoon.chart2' : 'two.spoon.chart');
        if (t && other === 'bin' || both('bowl', 'bin') || both('cans', 'bin')) { if (!open && !s.tin) return say('two.bin.shut'); s.tin = 1; return say(s.bag ? 'two.bin.sack2' + next(s) : 'two.bin.open'); }  // 袋は今朝の物、と分かった後は、話を戻さない

        if (t && other === 'sack') return say('two.sack.chart'); if (both('cans', 'bowl')) return say(s.spoon && s.bag ? 'two.cans.bowl2' : 'two.cans.bowl'); if (t && other === 'cans') return say(s.spoon || s.bag ? 'two.cans.chart2' : 'two.cans.chart'); if (both('cans', 'spoon')) return say('two.cans.spoon');
        if (both('bowl', 'fridge')) return say('two.bowl.fridge'); if (both('bowl', 'human')) return say(s.spoon && s.bag ? 'two.bowl.human2' : 'two.bowl.human'); if (t && other === 'flyer') return say('two.flyer.chart'); if (both('spoon', 'bin') || both('spoon', 'sack')) return say('two.spoon.bin'); if (both('tap', 'bowl')) return say(s.spoon ? 'two.tap.bowl2' : 'two.tap.bowl'); if (both('cans', 'sack')) return say('two.cans.sack'); if (both('bowl', 'sack')) return say('two.bowl.sack'); if (t && other === 'human') return say('two.human.chart'); const cue = { spoon: ['spoon'], bin: ['bin'], sack: ['bin', 'sack'], flyer: ['sun', 'moon', 'chart', 'flyer'], ticks: ['sun', 'moon'] }[stuck(s)]; return say(cue.includes(e) || cue.includes(x) ? 'two.near.' + stuck(s) : 'two.no' + (s.no = (s.no || 0) % 3 + 1));
      }
      if (x === 'bin') { if (open || s.tin) { s.tin = 1; return say('stare.bin.open'); } return say('stare.bin'); }
      if (x === 'bowl' && s.spoon || ['cans', 'human', 'moon', 'chart'].includes(x) && s.spoon && s.bag || x === 'sack' && s.bag || x === 'spoon' && s.spoon) return say('stare.' + x + '2');
      if (x === 'human') { s.look = ((s.look || 0) + 1) % 3; return say('stare.human' + ['c', '', 'b'][s.look]); }
      return say('stare.' + x);
    }
    return say('far');
  }
  const stuck = s => s.won ? '' : !s.spoon ? 'spoon' : !s.tin ? 'bin' : !s.bag ? 'sack' : s.flyer ? 'flyer' : 'ticks';
  // 気づいた後に、まだ引っかかっている事を言う（次に見る所が分かる）
  const next = s => s.spoon && s.bag ? '.both' : '';
  function hops(goal, from) { const q = [[from]], seen = new Set([from]); while (q.length) { const p = q.shift(), a = p[p.length - 1]; if (goal(a)) return p.slice(1); for (const n of JUMP[a]) if (!seen.has(n)) { seen.add(n); q.push(p.concat(n)); } } return null; }
  const plan = (s, v, x) => { if (v === 'jump') return hops(a => a === x, s.at).map(n => ['jump', n]); const h = v === 'stare' ? [] : x === 'bin' && s.at === 'pedal' ? [] : hops(a => a === REACH[x], s.at); return h.map(n => ['jump', n]).concat([[v, x]]); };
  g.DINNER = { start, act, plan, stuck, can, SEE, JUMP };
})(typeof globalThis !== 'undefined' ? globalThis : this);
