// 遊びの規則。iPhone 版の EscapeKit（Game.swift・Shots.swift・Hints.swift）と同じ動き。
// 画面を持たない。tools/check.sh が、Swift と同じ操作の列を流して1手ずつ比べる。
// 規則を変える時は、先に Swift を直し、ここを合わせて、check.sh を通す。
(function (root) {
  'use strict';
  const opt = { web: true };   // ブラウザ版だけの足し物。tools/check.js は false にして iPhone 版と比べる
  const range = (a, b, p) => Array.from({ length: b - a + 1 }, (_, i) => p + (a + i));
  const D = 'datsuijo', B = 'bath', K = 'boiler';
  const S = (room, parent, left, right, hotspots, titleKey) => ({ room, parent, left, right, hotspots, titleKey });
  const SHOTS = {
    dz_N: S(D, null, 'dz_W', 'dz_E', ['door', 'scale', 'pricelist'], 'room.datsuijo'),
    dz_E: S(D, null, 'dz_N', 'dz_S', [...range(1, 12, 'basket_'), 'fan', 'yunomi_3'], 'room.datsuijo'),
    dz_S: S(D, null, 'dz_E', 'dz_W', ['bandai_drawer_l', 'bandai_drawer_r', 'ledger', 'bandai_step', 'corridor_door', 'teacup'], 'room.datsuijo'),
    dz_W: S(D, null, 'dz_S', 'dz_N', ['faucet', 'mirror', 'bench', 'coolbox', 'window', 'poster', 'yunomi_2'], 'room.datsuijo'),
    cu_sink: S(D, 'dz_W', null, null, ['faucet', 'mirror'], 'shot.sink'),
    cu_basket8: S(D, 'dz_E', null, null, ['item_iron_key', 'basket'], 'shot.basket8'),
    cu_drawers: S(D, 'dz_S', null, null, ['drawer_l', 'drawer_r', 'item_kanjo', 'item_futaake', 'item_chain_key'], 'shot.bandai'),
    cu_pricelist: S(D, 'dz_N', null, null, ['pricelist'], 'shot.pricelist'),
    cu_shelf_top: S(D, 'dz_S', null, null, ['towels'], 'shot.shelftop'),
    cu_coolbox: S(D, 'dz_W', null, null, ['lock', 'plate', 'lid', 'bottle_1', 'bottle_2', 'bottle_key', 'item_brass_key'], 'shot.coolbox'),
    cu_bench: S(D, 'dz_W', null, null, ['yukata_l', 'yukata_m', 'yukata_s', 'item_fuda4'], 'shot.bench'),
    yb_N: S(B, null, 'yb_W', 'yb_E', ['tub', 'clock', 'fuda', 'cupboard', 'kokoroe', 'poster', 'window', 'yunomi_4', 'note', 'irondoor'], 'room.bath'),
    yb_E: S(B, null, 'yb_N', 'yb_S', ['stools', 'okestack', 'faucets', 'mirrors', 'yunomi_5'], 'room.bath'),
    yb_S: S(B, null, 'yb_E', 'yb_W', ['door', 'kakeyu', 'soap', 'tub', 'yunomi_7'], 'room.bath'),
    yb_W: S(B, null, 'yb_S', 'yb_N', ['yuguchi', 'note', 'tempsign', 'irondoor', 'tub', 'yunomi_6'], 'room.bath'),
    yb_tub_in: S(B, 'cu_tub', null, null, ['bottom4', 'item_neji_key'], 'shot.tub_in'),
    cu_tub: S(B, 'yb_N', null, null, ['water', 'bottom', 'glint', 'lock', 'padlock', 'chain'], 'shot.tub'),
    cu_stools: S(B, 'yb_E', null, null, [...range(1, 6, 'stool_'), ...range(1, 6, 'oke_'), 'yunomi_5'], 'shot.stools'),
    cu_oke: S(B, 'yb_E', null, null, ['okestack', 'item_kakera_c'], 'shot.oke'),
    cu_kakeyu: S(B, 'yb_S', null, null, ['trough', 'item_hishaku'], 'shot.kakeyu'),
    cu_soap: S(B, 'yb_S', null, null, ['soap', 'basket', 'item_kakera_b'], 'shot.soap'),
    cu_fuda: S(B, 'yb_N', null, null, [...range(1, 6, 'fuda_'), 'cupboard', 'item_kakera_a'], 'shot.fuda'),
    cu_clock: S(B, 'yb_N', null, null, [...range(1, 12, 'num_'), 'hand_long', 'hand_short', 'pendulum', 'keyhole', 'face'], 'shot.clock'),
    bo_N: S(K, null, 'bo_W', 'bo_E', ['firebox', 'damper', 'gauge', 'kama_top', 'kama_paper', 'yunomi_8'], 'room.boiler'),
    bo_E: S(K, null, 'bo_N', 'bo_S', ['valves', 'pipes', 'yunomi_9'], 'room.boiler'),
    bo_S: S(K, null, 'bo_E', 'bo_W', ['door', 'toolboard', 'desk'], 'room.boiler'),
    bo_W: S(K, null, 'bo_S', 'bo_N', ['backdoor', 'chalk', 'bricks', 'bracket', 'coalbox', 'woodpile', 'blackboard', 'gotoku', 'item_juno', 'item_hibasami'], 'room.boiler'),
    cu_bricks: S(K, 'bo_W', null, null, ['brick', 'wall', 'item_valve_handle'], 'shot.bricks'),
    cu_firebox: S(K, 'bo_N', null, null, ['firebox', 'damper'], 'shot.firebox'),
    cu_gauge: S(K, 'bo_N', null, null, ['notch_38', 'notch_40', 'notch_42', 'notch_44', 'notch_46', 'thermo'], 'shot.gauge'),
    cu_valves: S(K, 'bo_E', null, null, ['valve_l', 'valve_m', 'valve_r', 'holes', 'pipes'], 'shot.valves'),
    cu_tools: S(K, 'bo_S', null, null, ['poker', 'saw', 'board'], 'shot.tools'),
    cu_desk: S(K, 'bo_S', null, null, ['desk', 'yunomi_10', 'item_kantera', 'item_kan'], 'shot.desk'),
  };
  // その場所で出しうる下地の絵（既定は場所の名前だけ）
  const BASES = {
    dz_W: ['dz_W', 'dz_W_fog', 'dz_W_open', 'dz_W_fog_open'], dz_N: ['dz_N', 'dz_N_open'], cu_sink: ['cu_sink', 'cu_sink_fog'],
    cu_drawers: ['cu_drawers', 'cu_drawers_L', 'cu_drawers_R', 'cu_drawers_LR'], cu_coolbox: ['cu_coolbox', 'cu_coolbox_open', 'cu_coolbox_bottle'],
    cu_bench: ['cu_bench', 'cu_bench_sleeve'], yb_N: ['yb_N', 'yb_N_empty'], yb_S: ['yb_S', 'yb_S_empty'], yb_W: ['yb_W', 'yb_W_empty'],
    cu_tub: ['cu_tub', 'cu_tub_empty'], cu_stools: ['cu_stools', 'cu_stools_clean'], cu_soap: ['cu_soap', 'cu_soap_up'], cu_fuda: ['cu_fuda', 'cu_fuda_open'],
    cu_clock: ['cu_clock', 'cu_clock_run', 'cu_clock_open'], bo_N: ['bo_N', 'bo_N_fire', 'bo_N_hot'], bo_W: ['bo_W', 'bo_W_lamp'],
    cu_bricks: ['cu_bricks', 'cu_bricks_lit', 'cu_bricks_out'], cu_firebox: ['cu_firebox', 'cu_firebox_coal', 'cu_firebox_fire'],
  };
  const allBases = (shot) => BASES[shot] || [shot];
  const STOOL = [3, 1, 5, 2, 6, 4], OKE_DOWN = [2, 4, 5];
  const DOC_OF = { kanjo: 'kanjo', techou1: 'techou1', techou2: 'techou2', techou3: 'techou3', etile: 'etile' };
  const SYMBOLS = ['○', '△', '□', '━'], COOLBOX = '△○━□', BACKDOOR = ['しあわせ', '442'];
  const KANA = [['し', 'ち', 'ぬ', 'へ', 'ほ', 'ゆ'], ['あ', 'け', 'そ', 'ね', 'む', 'り'], ['わ', 'こ', 'す', 'つ', 'ふ', 'も'], ['せ', 'え', 'お', 'た', 'ま', 'ら']];
  const YUNOMI_TOTAL = 10;
  const TAKEN = {
    iron_key: 'ironKeyTaken', futaake: 'futaakeTaken', kanjo: 'kanjoTaken', chain_key: 'chainKeyTaken', brass_key: 'brassKeyTaken', fuda4: 'fuda4Taken',
    hishaku: 'hishakuTaken', hishaku_full: 'hishakuTaken', neji_key: 'nejiKeyTaken', kakera_a: 'kakeraATaken', kakera_b: 'kakeraBTaken', kakera_c: 'kakeraCTaken',
    etile: 'etileMade', kama_key: 'kamaKeyTaken', kantera: 'kanteraTaken', hibasami: 'hibasamiTaken', juno: 'junoTaken', juno_coal: 'junoTaken',
    valve_handle: 'valveHandleTaken', kan: 'kanTaken',
  };
  const READ = {
    ledger: 'readLedger', pricelist: 'readPricelist', kanjo: 'readKanjo', kokoroe: 'readKokoroe', yuguchi: 'readYuguchi', techou2: 'readTechou2',
    etile: 'readEtile', blackboard: 'readBlackboard', kama_paper: 'readKamaPaper', techou3: 'readTechou3',
  };

  const fresh = () => ({
    shot: 'dz_W', flags: [], items: [], hints: [], memo: '', waterEmpty: false, clockLong: 2, clockShort: 10, clockPick: 0,
    fudaBack: [], valves: [true, true, false], lever: 38, yunomi: [],
  });
  const msg = (k) => ['message', k], snd = (k) => ['sound', k], go = (k) => ['go', k], gain = (k) => ['gain', k], use = (k) => ['consume', k];
  const read = (k) => ['read', k], solved = (k) => ['solved', k], lock = (k) => ['openLock', k];

  class Game {
    constructor(saved) {
      const f = fresh();
      this.s = f;
      if (saved && typeof saved === 'object') {
        for (const k of Object.keys(f)) if (saved[k] !== undefined && saved[k] !== null && typeof saved[k] === typeof f[k] && Array.isArray(saved[k]) === Array.isArray(f[k])) f[k] = JSON.parse(JSON.stringify(saved[k]));
        if (!Object.prototype.hasOwnProperty.call(SHOTS, f.shot)) f.shot = 'dz_W';
        // 中身の形も見る（鐘が999回鳴る、湯飲みが揃った事になる、を防ぐ）
        const n = fresh(), hour = (k) => { if (!(Number.isInteger(f[k]) && f[k] >= 1 && f[k] <= 12)) f[k] = n[k]; }, uniq = (a, ok) => [...new Set(a.filter(ok))];
        hour('clockLong'); hour('clockShort'); if (![0, 1, 2].includes(f.clockPick)) f.clockPick = 0;
        if (![38, 40, 42, 44, 46].includes(f.lever)) f.lever = 38;
        if (f.valves.length !== 3 || f.valves.some((v) => typeof v !== 'boolean')) f.valves = n.valves;
        f.fudaBack = uniq(f.fudaBack, (x) => Number.isInteger(x) && x >= 1 && x <= 6); f.yunomi = uniq(f.yunomi, (x) => Number.isInteger(x) && x >= 1 && x <= YUNOMI_TOTAL);
        for (const k of ['flags', 'items', 'hints']) f[k] = uniq(f[k], (x) => typeof x === 'string');
      }
    }
    has(x) { return this.s.flags.includes(x); }
    set(x) { if (!this.has(x)) this.s.flags.push(x); }
    unset(x) { this.s.flags = this.s.flags.filter((y) => y !== x); }
    holds(x) { return this.s.items.includes(x); }
    get info() { return SHOTS[this.s.shot]; }
    get flowing() { const v = this.s.valves; return this.has('handleOn') && !v[0] && !v[1] && v[2]; }
    get hot() { return this.has('fireLit') && this.flowing && this.s.lever === 42; }
    get gaugeTemp() { return this.has('fireLit') && this.flowing ? this.s.lever : 30; }
    get fudaSolved() { return this.has('fuda4Hung') && [...this.s.fudaBack].sort().join() === '2,4,5'; }
    get hishakuAtTrough() { return !this.holds('hishaku') && !this.holds('hishaku_full'); }
    get junoInBox() { return !this.holds('juno') && !this.holds('juno_coal'); }
    get ambience() {
      const r = this.info.room;
      return r === B ? (this.s.waterEmpty ? null : 'spring') : r === K ? (this.has('fireLit') ? 'furnace' : null) : null;
    }

    turnLeft() { if (this.info.left) this.s.shot = this.info.left; }
    turnRight() { if (this.info.right) this.s.shot = this.info.right; }
    back() { if (this.info.parent) this.s.shot = this.info.parent; }

    // ---- 絵 ----
    base(shot = this.s.shot) {
      const h = (x) => this.has(x);
      switch (shot) {
        case 'dz_W': return 'dz_W' + (h('mirrorFogged') ? '_fog' : '') + (h('coolboxOpen') ? '_open' : '');
        case 'dz_N': return h('doorNOpen') ? 'dz_N_open' : 'dz_N';
        case 'cu_sink': return h('mirrorFogged') ? 'cu_sink_fog' : 'cu_sink';
        case 'cu_drawers': { const t = (h('drawerLOpen') ? 'L' : '') + (h('drawerROpen') ? 'R' : ''); return 'cu_drawers' + (t ? '_' + t : ''); }
        case 'cu_coolbox': return h('bottleOpened') ? 'cu_coolbox_bottle' : h('coolboxOpen') ? 'cu_coolbox_open' : 'cu_coolbox';
        case 'cu_bench': return h('sleeveOpened') ? 'cu_bench_sleeve' : 'cu_bench';
        case 'yb_N': case 'yb_S': case 'yb_W': case 'cu_tub': return shot + (this.s.waterEmpty ? '_empty' : '');
        case 'cu_stools': return h('stoolsClean') ? 'cu_stools_clean' : 'cu_stools';
        case 'cu_soap': return h('soapLifted') ? 'cu_soap_up' : 'cu_soap';
        case 'cu_fuda': return h('cupboardOpen') ? 'cu_fuda_open' : 'cu_fuda';
        case 'cu_clock': return h('clockRang') ? 'cu_clock_open' : h('clockWound') ? 'cu_clock_run' : 'cu_clock';
        case 'bo_N': return this.hot ? 'bo_N_hot' : h('fireLit') ? 'bo_N_fire' : 'bo_N';
        case 'bo_W': return h('kanteraPlaced') ? 'bo_W_lamp' : 'bo_W';
        case 'cu_bricks': return h('brickPulled') ? 'cu_bricks_out' : h('kanteraPlaced') ? 'cu_bricks_lit' : 'cu_bricks';
        case 'cu_firebox': return h('fireLit') ? 'cu_firebox_fire' : h('coalIn') ? 'cu_firebox_coal' : 'cu_firebox';
        default: return shot;
      }
    }
    visibleItems(shot = this.s.shot) {
      const h = (x) => this.has(x), r = [];
      switch (shot) {
        case 'cu_basket8': if (!h('ironKeyTaken')) r.push('iron_key'); break;
        case 'cu_drawers':
          if (h('drawerLOpen') && !h('kanjoTaken')) r.push('kanjo');
          if (h('drawerLOpen') && !h('futaakeTaken')) r.push('futaake');
          if (h('drawerROpen') && !h('chainKeyTaken')) r.push('chain_key');
          break;
        case 'cu_coolbox': if (h('bottleOpened') && !h('brassKeyTaken')) r.push('brass_key'); break;
        case 'cu_bench': if (h('sleeveOpened') && !h('fuda4Taken')) r.push('fuda4'); break;
        case 'yb_tub_in': if (!h('nejiKeyTaken')) r.push('neji_key'); break;
        case 'cu_oke': if (!h('kakeraCTaken')) r.push('kakera_c'); break;
        case 'cu_kakeyu': if (this.hishakuAtTrough) r.push('hishaku'); break;
        case 'cu_soap': if (h('soapLifted') && !h('kakeraBTaken')) r.push('kakera_b'); break;
        case 'cu_fuda': if (h('cupboardOpen') && !h('kakeraATaken')) r.push('kakera_a'); break;
        case 'bo_W': if (this.junoInBox) r.push('juno'); if (!h('hibasamiTaken')) r.push('hibasami'); break;
        case 'cu_bricks': if (h('brickPulled') && !h('valveHandleTaken')) r.push('valve_handle'); break;
        case 'cu_desk': if (!h('kanteraTaken')) r.push('kantera'); if (!h('kanTaken')) r.push('kan'); break;
      }
      return r;
    }
    layers(shot = this.s.shot) {
      const h = (x) => this.has(x), s = this.s, L = (name, angle = null, lit = false) => ({ name, angle, lit });
      const r = this.visibleItems(shot).map((n) => L(n));
      switch (shot) {
        case 'yb_S': if (this.hishakuAtTrough) r.push(L('hishaku')); break;
        case 'yb_W': case 'yb_N': if (h('kamaDoorOpen')) r.push(L('door')); break;
        case 'cu_tub':
          if (!s.waterEmpty && h('chainUnlocked')) r.push(L('lock'));
          if (!h('nejiKeyTaken')) r.push(L('glint'));
          break;
        case 'cu_fuda':
          for (let n = 1; n <= 6; n++) {
            if (n === 4 && !h('fuda4Hung')) continue;
            if (s.fudaBack.includes(n)) r.push(L(`fuda_${n}_back`)); else if (n === 4) r.push(L('fuda_4_front'));
          }
          break;
        case 'cu_clock':
          r.push(L('hand_short', (s.clockShort % 12) * 30 + (s.clockLong === 12 ? 0 : s.clockLong * 2.5), s.clockPick === 2));
          r.push(L('hand_long', (s.clockLong % 12) * 30, s.clockPick === 1));
          break;
        case 'bo_N': if (h('kanOnKama') && !h('kanOpened')) r.push(L('kan')); break;
        case 'bo_S': if (!h('kanteraTaken')) r.push(L('kantera')); if (!h('kanTaken')) r.push(L('kan')); break;
        case 'cu_firebox': if (!h('coalIn') && h('damperOpen')) r.push(L('damper')); break;
        case 'cu_gauge':
          r.push(L('needle', (this.gaugeTemp - 40) * 12));
          r.push(L('lever', (s.lever - 42) * 10));
          break;
        case 'bo_W': if (h('fireLit')) r.push(L('fire')); break;
        case 'bo_E': case 'cu_valves':
          if (shot === 'bo_E' && h('fireLit')) r.push(L('fire'));
          ['l', 'm', 'r'].forEach((n, i) => { if (i !== 1 || h('handleOn')) r.push(L('valve_' + n, s.valves[i] ? 0 : 90)); });
          break;
      }
      return r;
    }
    hotspots(shot = this.s.shot) {
      const img = this.base(shot), vis = this.visibleItems(shot).map((i) => 'item_' + i);
      return SHOTS[shot].hotspots.filter((h) => {
        if (img === 'cu_coolbox' && h.startsWith('bottle_')) return false;
        if (img !== 'cu_coolbox' && h === 'lid') return false;
        if (img === 'cu_tub' && h === 'bottom') return false;
        if (img === 'cu_tub_empty' && h === 'water') return false;
        if (h.startsWith('item_')) return vis.includes(h);
        if (h === 'glint') return !this.has('nejiKeyTaken');
        if (h === 'padlock') return this.has('chainUnlocked');
        return true;
      });
    }

    // ---- 押す ----
    // その錠の鍵。持っていれば、選ばずに押しても開く（iPhone の次の版の toji-held-key.patch と同じ。時計のねじ巻き鍵は、鍵穴を探すのが謎なので入れない）
    _key(h) {
      return { 'cu_drawers drawer_l': 'iron_key', 'dz_N door': 'brass_key', 'cu_tub lock': 'chain_key', 'cu_tub chain': 'chain_key', 'yb_W irondoor': 'kama_key', 'yb_N irondoor': 'kama_key' }[this.s.shot + ' ' + h];
    }
    tap(h, item = null) {
      if (!this.hotspots().includes(h)) return [];
      if (opt.web) {
        const k = this._key(h); if (k && this.holds(k)) { const r = this._use(k, h); if (r) return this._apply(r[0], r[1]); }
        // ねじ巻き鍵は、時計のどこを押しても鍵穴へ（文字盤の字や針に当たって「合わない」と出ていた）
        if (item === 'neji_key' && this.s.shot === 'cu_clock' && !this.has('clockWound')) h = 'keyhole';
        if (item === 'kantera' && this.holds(item) && this.s.shot === 'cu_bricks' && !this.has('kanteraPlaced')) return this._apply([msg('m.kantera_hold')]);
      }
      if (item && this.holds(item)) { const r = this._use(item, h); if (r) return this._apply(r[0], r[1]); }
      let fx = this._plain(h);
      if (item && !DOC_OF[item] && fx.every((e) => e[0] === 'message')) {
        const c = item === 'hishaku' && (h.startsWith('stool_') || h.startsWith('oke_')) ? 'm.hishaku_empty'
          : item === 'juno' && h === 'firebox' ? 'm.juno_empty' : 'm.cannot_use';
        fx = c === 'm.cannot_use' ? [msg(c), ...fx] : [msg(c)];
      }
      return this._apply(fx);
    }
    submit(l, v) {
      if (l === 'bandaiKeypad') {
        if (this.has('drawerROpen')) return [];
        return v === '475' ? this._apply([snd('drawer'), solved('1-2')], ['drawerROpen']) : [['wrongInput']];
      }
      if (l === 'coolboxSymbols') {
        if (this.has('coolboxOpen')) return [];
        return v === COOLBOX ? this._apply([snd('lid'), solved('1-3')], ['coolboxOpen']) : [['wrongInput']];
      }
      if (this.has('escaped')) return [];
      return BACKDOOR.includes(v) ? this._apply([snd('backdoor'), solved('3-6'), ['roomCleared', K]], ['escaped']) : [['wrongInput']];
    }

    _use(it, h) {
      const s = this.s, at = s.shot, has = (x) => this.has(x), on = (shot, ...hs) => at === shot && hs.includes(h);
      switch (it) {
        case 'iron_key':
          if (on('cu_drawers', 'drawer_l') && !has('drawerLOpen')) return [[use(it), snd('unlock'), solved('1-1')], ['drawerLOpen']];
          if (on('dz_S', 'bandai_drawer_l') && !has('drawerLOpen')) { s.shot = 'cu_drawers'; return [[go('cu_drawers'), use(it), snd('unlock'), solved('1-1')], ['drawerLOpen']]; }
          break;
        case 'futaake':
          if (on('cu_coolbox', 'bottle_key') && has('coolboxOpen') && !has('bottleOpened')) return [[use(it), snd('cap'), msg('m.bottle_opened')], ['bottleOpened']];
          break;
        case 'brass_key':
          if (on('dz_N', 'door') && !has('doorNOpen')) return [[use(it), snd('door'), solved('1-4'), gain('techou1'), read('techou1')], ['doorNOpen']];
          break;
        case 'chain_key':
          if (on('cu_tub', 'lock', 'chain') && !has('chainUnlocked')) return [[use(it), snd('unlock'), msg('m.chain_unlocked')], ['chainUnlocked']];
          break;
        case 'hishaku':
          if (on('cu_kakeyu', 'trough')) return [[use(it), gain('hishaku_full'), snd('scoop'), msg('m.hishaku_filled')], []];
          break;
        case 'hishaku_full':
          if (at === 'cu_stools' && (h.startsWith('stool_') || h.startsWith('oke_'))) {
            if (has('stoolsClean')) return [[msg('m.stools_already')], []];
            return [[use(it), snd('pour'), msg('m.stools_clean'), solved('2-2')], ['stoolsClean']];
          }
          break;
        case 'fuda4':
          if (on('cu_fuda', 'fuda_4') && !has('fuda4Hung')) {
            s.fudaBack = s.fudaBack.filter((n) => n !== 4); this.set('fuda4Hung');
            return [this._checkFuda([use(it), snd('fuda'), msg('m.fuda4_hung')]), []];
          }
          break;
        case 'neji_key':
          if (on('cu_clock', 'keyhole', 'face') && !has('clockWound')) return [[use(it), snd('wind'), msg('m.clock_wound')], ['clockWound']];
          break;
        case 'kama_key': {
          if (has('kamaDoorOpen')) break;
          const fx = [use(it), snd('irondoor'), solved('2-door'), msg('m.irondoor_open')];
          if (on('yb_W', 'irondoor')) return [fx, ['kamaDoorOpen']];
          if (on('yb_N', 'irondoor')) { s.shot = 'yb_W'; return [[go('yb_W'), ...fx], ['kamaDoorOpen']]; }
          break;
        }
        case 'kantera':
          if (has('kanteraPlaced')) break;
          if (on('bo_W', 'bracket')) return [[use(it), snd('lamp'), msg('m.kantera_placed')], ['kanteraPlaced']];
          if (on('bo_W', 'gotoku')) return [[msg('m.kantera_gotoku')], []];
          break;
        case 'juno':
          if (on('bo_W', 'coalbox')) return [[use(it), gain('juno_coal'), snd('coal'), msg('m.juno_coal')], []];
          break;
        case 'juno_coal':
          if (on('bo_W', 'coalbox')) return [[msg('m.juno_full')], []];
          if (on('bo_N', 'firebox') || on('cu_firebox', 'firebox')) {
            if (has('fireLit')) return [[msg('m.fire_enough')], []];
            s.shot = 'cu_firebox'; this.set('coalIn');
            const fx = [go('cu_firebox'), use(it), snd('coal')];
            return has('damperOpen') ? [[...fx, snd('fire'), msg('m.fire_lit'), solved('3-2')], ['fireLit']] : [[...fx, msg('m.smoke_back')], []];
          }
          break;
        case 'kan':
          if (on('bo_N', 'firebox') || on('cu_firebox', 'firebox')) return [[msg('m.kan_firebox')], []];
          if (on('bo_N', 'kama_top') && !has('kanOnKama')) return this.hot ? [[use(it), snd('melt'), msg('m.kan_melt')], ['kanOnKama']] : [[msg('m.kama_cold')], []];
          break;
        case 'hibasami':
          if (on('bo_N', 'kama_top') && has('kanOnKama') && !has('kanOpened')) return [[use(it), snd('can'), solved('3-5'), gain('techou3'), read('techou3')], ['kanOpened']];
          break;
        case 'valve_handle':
          if (on('cu_valves', 'valve_m') && !has('handleOn')) {
            const before = this.flowing; this.set('handleOn');
            return [this._checkFlow(before, [use(it), snd('valve'), msg('m.handle_on')]), []];
          }
          break;
      }
      if (['juno', 'juno_coal', 'hibasami', 'valve_handle'].includes(it) && (on('bo_S', 'toolboard') || on('cu_tools', 'board'))) return [[msg('m.tool_keep')], []];
      return null;
    }

    _plain(h) {
      const s = this.s, at = s.shot, has = (x) => this.has(x);
      const cup = at === 'dz_S' && h === 'teacup' ? 1 : h.startsWith('yunomi_') ? +h.slice(7) : null;
      if (cup) {
        if (!has('postgame')) return [msg(h === 'teacup' ? 'm.teacup' : 'm.yunomi')];
        if (s.yunomi.includes(cup)) return [msg('m.yunomi_again')];
        s.yunomi.push(cup);
        return [snd('yunomi'), ['yunomi', s.yunomi.length]];
      }
      const k = at + ' ' + h;
      switch (k) {
        case 'dz_W faucet': case 'dz_W mirror': return [go('cu_sink')];
        case 'dz_W bench': return [go('cu_bench')];
        case 'dz_W coolbox': return [go('cu_coolbox')];
        case 'dz_W window': return [msg('m.window')];
        case 'dz_W poster': return [msg('m.milk_poster')];
        case 'cu_sink faucet': if (has('mirrorFogged')) return [msg('m.faucet_again')]; this.set('mirrorFogged'); return [snd('water'), msg('m.faucet')];
        case 'cu_sink mirror': return [msg(has('mirrorFogged') ? 'm.mirror_fog' : 'm.mirror')];
        case 'cu_bench yukata_l': return [msg('m.yukata_l')];
        case 'cu_bench yukata_m': return [msg('m.yukata_m')];
        case 'cu_bench yukata_s': if (has('sleeveOpened')) return has('fuda4Taken') ? [msg('m.yukata_s_done')] : [gain('fuda4'), solved('1-5')]; this.set('sleeveOpened'); return [snd('cloth'), msg('m.yukata_s')];
        case 'cu_bench item_fuda4': return [gain('fuda4'), solved('1-5')];
        case 'cu_coolbox lock': return [has('coolboxOpen') ? msg('m.coolbox_open') : lock('coolboxSymbols')];
        case 'cu_coolbox plate': return [msg('m.plate')];
        case 'cu_coolbox lid': return [msg('m.coolbox_closed')];
        case 'cu_coolbox bottle_1': case 'cu_coolbox bottle_2': return [msg(has('coolboxOpen') ? 'm.bottle' : 'm.coolbox_closed')];
        case 'cu_coolbox bottle_key':
          if (!has('coolboxOpen')) return [msg('m.coolbox_closed')];
          if (has('bottleOpened')) return [has('brassKeyTaken') ? msg('m.bottle_empty') : gain('brass_key')];
          return [msg('m.bottle_cap')];
        case 'cu_coolbox item_brass_key': return [gain('brass_key')];
        case 'dz_N door': return has('doorNOpen') ? [snd('step'), go('yb_N')] : [msg('m.door_locked')];
        case 'dz_N scale': return [msg('m.scale')];
        case 'dz_N pricelist': return has('readPricelist') ? [go('cu_pricelist')] : [go('cu_pricelist'), msg('m.pricelist_tap')];
        case 'cu_pricelist pricelist': return [read('pricelist')];
        case 'dz_E fan': return [msg('m.fan')];
        case 'cu_basket8 item_iron_key': return [gain('iron_key')];
        case 'cu_basket8 basket': return [msg(has('ironKeyTaken') ? 'm.basket_cloth' : 'm.basket8')];
        case 'dz_S bandai_drawer_l': case 'dz_S bandai_drawer_r': return [go('cu_drawers')];
        case 'dz_S ledger': return [read('ledger')];
        case 'dz_S bandai_step': return [snd('step'), go('cu_shelf_top')];
        case 'dz_S corridor_door': return [msg('m.corridor')];
        case 'cu_shelf_top towels': return [msg('m.towels')];
        case 'cu_drawers drawer_l':
          if (!has('drawerLOpen')) return [msg('m.drawer_l_locked')];
          if (!has('kanjoTaken')) return [gain('kanjo'), read('kanjo')];
          return [has('futaakeTaken') ? msg('m.drawer_empty') : gain('futaake')];
        case 'cu_drawers drawer_r':
          if (!has('drawerROpen')) return [lock('bandaiKeypad')];
          return [has('chainKeyTaken') ? msg('m.drawer_empty') : gain('chain_key')];
        case 'cu_drawers item_kanjo': return [gain('kanjo'), read('kanjo')];
        case 'cu_drawers item_futaake': return [gain('futaake')];
        case 'cu_drawers item_chain_key': return [gain('chain_key')];
        // 大浴場
        case 'yb_N tub': case 'yb_S tub': case 'yb_W tub': return [go('cu_tub')];
        case 'yb_N clock': return [go('cu_clock')];
        case 'yb_N fuda': case 'yb_N cupboard': return [go('cu_fuda')];
        case 'yb_N kokoroe': return [read('kokoroe')];
        case 'yb_N poster': return [msg('m.poster')];
        case 'yb_N window': return [msg('m.bath_window')];
        case 'yb_N note': case 'yb_N irondoor': return [go('yb_W')];
        case 'yb_E stools': return [go('cu_stools')];
        case 'yb_E okestack': return [go('cu_oke')];
        case 'yb_E faucets': return [msg('m.faucets')];
        case 'yb_E mirrors': return [msg('m.bath_mirrors')];
        case 'yb_S door': return [snd('step'), go('dz_S')];
        case 'yb_S kakeyu': return [go('cu_kakeyu')];
        case 'yb_S soap': return [go('cu_soap')];
        case 'yb_W yuguchi':
          if (s.waterEmpty) { s.waterEmpty = false; return [snd('fill'), ['drain', false], msg('m.tub_filled')]; }
          return [msg(has('chainUnlocked') ? 'm.yuguchi_full' : 'm.yuguchi')];
        case 'yb_W note': return [read('yuguchi')];
        case 'yb_W tempsign': return [msg('m.tempsign')];
        case 'yb_W irondoor': return has('kamaDoorOpen') ? [snd('step'), go('bo_N')] : [msg('m.irondoor_locked')];
        case 'cu_tub water': return [msg(has('nejiKeyTaken') ? 'm.tub_water' : 'm.tub_glint')];
        case 'cu_tub glint': return [s.waterEmpty ? go('yb_tub_in') : msg('m.too_deep')];
        case 'cu_tub bottom': return [go('yb_tub_in')];
        case 'cu_tub lock': case 'cu_tub chain':
          if (!has('chainUnlocked')) return [msg(h === 'lock' ? 'm.lock_closed' : 'm.chain_locked')];
          if (s.waterEmpty) return [msg('m.tub_empty')];
          s.waterEmpty = true; return [snd('drain'), ['drain', true], msg('m.tub_drained')];
        case 'cu_tub padlock': return [msg('m.lock_open')];
        case 'yb_tub_in bottom4': return [msg('m.bottom4')];
        case 'yb_tub_in item_neji_key': return [gain('neji_key'), solved('2-1')];
        case 'cu_oke okestack': return [msg(has('kakeraCTaken') ? 'm.okestack' : 'm.okestack_inside')];
        case 'cu_oke item_kakera_c': return [gain('kakera_c')];
        case 'cu_kakeyu trough': return [msg('m.trough')];
        case 'cu_kakeyu item_hishaku': return [gain('hishaku')];
        case 'cu_soap soap': if (has('soapLifted')) return [msg('m.soap_up')]; this.set('soapLifted'); return [snd('soap'), msg('m.soap_lift')];
        case 'cu_soap basket': return [msg('m.soap_basket')];
        case 'cu_soap item_kakera_b': return [gain('kakera_b')];
        case 'cu_fuda cupboard': return [msg(!has('cupboardOpen') ? 'm.cupboard_stuck' : has('kakeraATaken') ? 'm.cupboard_empty' : 'm.cupboard_open')];
        case 'cu_fuda item_kakera_a': return [gain('kakera_a')];
        case 'cu_clock keyhole': return [msg(has('clockWound') ? 'm.clock_running' : 'm.keyhole')];
        case 'cu_clock pendulum': return [msg(has('clockRang') ? 'm.pendulum_open' : has('clockWound') ? 'm.pendulum_run' : 'm.clock_stopped')];
        case 'cu_clock face': return [msg(has('clockWound') ? 'm.clock_running' : 'm.clock_face')];
        case 'cu_clock hand_long': case 'cu_clock hand_short': {
          if (!has('clockWound')) return [msg('m.clock_stopped')];
          const n = h === 'hand_long' ? 1 : 2; s.clockPick = s.clockPick === n ? 0 : n; return [snd('tick')];
        }
        // ボイラー室
        case 'bo_N firebox': case 'bo_N damper': return [go('cu_firebox')];
        case 'bo_N gauge': return [go('cu_gauge')];
        case 'bo_N kama_top':
          if (has('kanOnKama') && !has('kanOpened')) return [msg('m.kan_hot')];
          return [msg(this.hot ? 'm.kama_top_hot' : 'm.kama_top')];
        case 'bo_N kama_paper': return [read('kama_paper')];
        case 'bo_E valves': case 'bo_E pipes': return [go('cu_valves')];
        case 'bo_S door': return [snd('step'), go('yb_W')];
        case 'bo_S toolboard': return [go('cu_tools')];
        case 'bo_S desk': return [go('cu_desk')];
        case 'bo_W backdoor': return [has('escaped') ? ['roomCleared', K] : lock('backDoor')];
        case 'bo_W chalk': return [msg('m.chalk')];
        case 'bo_W bricks': return [go('cu_bricks')];
        case 'bo_W bracket': return [msg(has('kanteraPlaced') ? 'm.bracket_lit' : 'm.bracket')];
        case 'bo_W coalbox': return [this.junoInBox ? gain('juno') : msg('m.coalbox')];
        case 'bo_W woodpile': return [has('hibasamiTaken') ? msg('m.woodpile') : gain('hibasami')];
        case 'bo_W blackboard': return [read('blackboard')];
        case 'bo_W gotoku': return [msg(has('kanteraPlaced') ? 'm.gotoku_lit' : 'm.gotoku')];
        case 'bo_W item_juno': return [gain('juno')];
        case 'bo_W item_hibasami': return [gain('hibasami')];
        case 'cu_bricks brick':
          if (has('brickPulled')) return [msg('m.brick_out')];
          if (!has('kanteraPlaced')) return [msg('m.bricks_dark')];
          this.set('brickPulled'); return [snd('brick'), msg('m.brick_pulled')];
        case 'cu_bricks wall': return [msg(has('brickPulled') ? 'm.wall_hole' : has('kanteraPlaced') ? 'm.wall_lit' : 'm.bricks_dark')];
        case 'cu_bricks item_valve_handle': return [gain('valve_handle'), solved('3-1')];
        case 'cu_firebox firebox': return [msg(has('fireLit') ? 'm.firebox_fire' : has('coalIn') ? 'm.smoke_back' : 'm.firebox')];
        case 'cu_firebox damper':
          if (has('fireLit')) return [msg('m.damper_hot')];
          if (has('damperOpen')) this.unset('damperOpen'); else this.set('damperOpen');
          if (has('damperOpen') && has('coalIn')) { this.set('fireLit'); return [snd('damper'), snd('fire'), msg('m.fire_lit'), solved('3-2')]; }
          return [snd('damper')];
        case 'cu_gauge thermo': return [msg(this.gaugeTemp === 30 ? 'm.thermo' : this.gaugeTemp === 42 ? 'm.thermo_red' : 'm.thermo_off')];
        case 'cu_valves valve_l': case 'cu_valves valve_m': case 'cu_valves valve_r': {
          const i = 'lmr'.indexOf(h.slice(-1));
          if (i === 1 && !has('handleOn')) return [msg('m.valve_nohandle')];
          const before = this.flowing;
          s.valves[i] = !s.valves[i];
          if (!this.flowing) s.lever = 38;
          return this._checkFlow(before, [snd('valve'), msg(s.valves[i] ? 'm.valve_opened' : 'm.valve_closed')]);
        }
        case 'cu_valves holes': return [msg('m.holes')];
        case 'cu_valves pipes': return [msg('m.pipes')];
        case 'cu_tools poker': case 'cu_tools saw': return [msg('m.tool_stay')];
        case 'cu_tools board': return [msg('m.toolboard')];
        case 'cu_desk desk': return [msg('m.desk')];
        case 'cu_desk item_kantera': return [gain('kantera')];
        case 'cu_desk item_kan': return [gain('kan')];
      }
      const n = +h.slice(h.lastIndexOf('_') + 1);
      if (at === 'dz_E' && h.startsWith('basket_')) return n <= 4 ? [msg('m.basket_high')] : n === 8 ? [go('cu_basket8')] : [msg(n === 6 || n === 11 ? 'm.basket_cloth' : 'm.basket_empty')];
      if (at === 'cu_stools' && h.startsWith('stool_')) return [msg(has('stoolsClean') ? 'm.stool_' + STOOL[n - 1] : 'm.stool_dirty')];
      if (at === 'cu_stools' && h.startsWith('oke_')) return [msg(OKE_DOWN.includes(STOOL[n - 1]) ? 'm.oke_down' : 'm.oke_up')];
      if (at === 'cu_fuda' && h.startsWith('fuda_')) {
        if (n === 4 && !has('fuda4Hung')) return [msg('m.fuda4_missing')];
        s.fudaBack = s.fudaBack.includes(n) ? s.fudaBack.filter((x) => x !== n) : [...s.fudaBack, n];
        return this._checkFuda([snd('fuda')]);
      }
      if (at === 'cu_clock' && h.startsWith('num_')) {
        if (!has('clockWound')) return [msg('m.clock_stopped')];
        if (s.clockPick === 0) return [msg('m.clock_pick')];
        if (s.clockPick === 1) s.clockLong = n; else s.clockShort = n;
        return this._clockMoved();
      }
      if (at === 'cu_gauge' && h.startsWith('notch_')) {
        if (!has('fireLit')) { s.lever = 38; return [snd('lever'), msg('m.lever_nofire')]; }
        if (!this.flowing) { s.lever = 38; return [snd('lever'), msg('m.lever_noflow')]; }
        s.lever = n;
        if (n !== 42) return [snd('lever'), msg('m.lever_not42')];
        const fx = [snd('lever'), snd('boil'), msg('m.boiled')];
        if (!has('boiled')) { this.set('boiled'); fx.push(solved('3-4')); }
        return fx;
      }
      return [];
    }
    _checkFuda(fx) {
      if (!this.fudaSolved || this.has('cupboardOpen')) return fx;
      this.set('cupboardOpen');
      return [...fx, snd('latch'), msg('m.cupboard_opens'), solved('2-3')];
    }
    _checkFlow(before, fx) {
      if (!before && this.flowing) return [...fx, snd('flow'), msg('m.flowing'), solved('3-3')];
      if (before && !this.flowing) return [...fx, msg('m.flow_stopped')];
      return fx;
    }
    turnHand(hand, n) {
      const s = this.s;
      if (s.shot !== 'cu_clock' || !hand || n < 1 || n > 12) return [];
      if (!this.has('clockWound')) return this._apply([msg('m.clock_stopped')]);
      const same = (hand === 1 ? s.clockLong : s.clockShort) === n;
      if (hand === 1) s.clockLong = n; else s.clockShort = n;
      s.clockPick = 0;
      return this._apply(same ? [snd('tick')] : this._clockMoved());
    }
    _clockMoved() {
      const s = this.s;
      if (s.clockLong !== 12) return [snd('tick'), msg('m.clock_no_bell')];
      const fx = [['chime', s.clockShort]];
      if (s.clockShort === 4 && !this.has('clockRang')) {
        this.set('clockRang');
        fx.push(snd('latch'), solved('2-5'), gain('kama_key'), gain('techou2'), read('techou2'));
      }
      return fx;
    }
    _apply(fx, flags = []) {
      const s = this.s, before = this.info.room;
      flags.forEach((f) => this.set(f));
      for (const [t, v] of fx) {
        if (t === 'go') s.shot = v;
        else if (t === 'gain') { if (!this.holds(v)) s.items.push(v); if (TAKEN[v]) this.set(TAKEN[v]); }
        else if (t === 'consume') s.items = s.items.filter((i) => i !== v);
        else if (t === 'read' && READ[v]) this.set(READ[v]);
      }
      switch (s.shot) {
        case 'cu_sink': if (this.has('mirrorFogged')) this.set('sawMirror'); break;
        case 'cu_shelf_top': this.set('sawShelfTop'); break;
        case 'cu_coolbox': this.set('sawLockPlate'); break;
        case 'cu_tub': if (s.waterEmpty) this.set('sawBottom4'); break;
        case 'yb_tub_in': this.set('sawBottom4'); break;
        case 'cu_stools': this.set('sawOke'); break;
        case 'bo_W': this.set('sawChalk'); break;
        case 'cu_tools': this.set('sawToolboard'); break;
      }
      if (s.shot === 'cu_tub' && !this.has('nejiKeyTaken')) this.set('sawGlint');
      const room = this.info.room, out = [...fx];
      if (room !== before) {
        if (room === B && !this.has('enteredBath')) { this.set('enteredBath'); out.push(['roomCleared', D]); }
        else if (room === K && !this.has('enteredBoiler')) { this.set('enteredBoiler'); out.push(['roomCleared', B]); }
      }
      return out;
    }
    readItem(i) { const d = DOC_OF[i]; if (d && READ[d]) this.set(READ[d]); }
    combine(a, b) {
      const F = ['kakera_a', 'kakera_b', 'kakera_c'];
      if (a === b || !this.holds(a) || !this.holds(b)) return [];
      if (F.includes(a) && F.includes(b)) {
        if (!F.every((x) => this.holds(x))) return [msg('m.kakera_missing')];
        return this._apply([...F.map(use), snd('tile'), gain('etile'), solved('2-4'), read('etile')]);
      }
      return [msg('m.combine_none')];
    }
    startPostgame() { this.set('postgame'); this.s.shot = 'dz_W'; }

    // ---- ヒント ----
    solved(p) {
      const f = {
        '1-1': 'ironKeyTaken', '1-2': 'drawerROpen', '1-3': 'coolboxOpen', '1-4': 'brassKeyTaken', '1-5': 'fuda4Taken', '1-door': 'doorNOpen',
        '2-1': 'nejiKeyTaken', '2-2': 'stoolsClean', '2-3': 'cupboardOpen', '2-4': 'etileMade', '2-5': 'clockRang', '2-door': 'kamaDoorOpen',
        '3-1': 'valveHandleTaken', '3-2': 'fireLit', '3-4': 'boiled', '3-5': 'kanOpened', '3-6': 'escaped',
      };
      return p === '3-3' ? this.flowing || this.has('boiled') : this.has(f[p]);
    }
    _open(p) {
      const h = (x) => this.has(x);
      switch (p) {
        case '1-2': return h('drawerLOpen');
        case '1-4': return h('coolboxOpen');
        case '1-door': return h('brassKeyTaken');
        case '2-1': case '2-2': case '2-3': return h('doorNOpen');
        case '2-4': return h('cupboardOpen');
        case '2-5': return h('nejiKeyTaken');
        case '2-door': return h('kamaKeyTaken');
        case '3-1': case '3-2': return h('kamaDoorOpen');
        case '3-3': return h('valveHandleTaken');
        case '3-4': return h('fireLit') && h('handleOn');
        case '3-5': return h('boiled');
        case '3-6': return h('kanOpened');
        default: return true;
      }
    }
    _hintDone(p) {
      if (opt.web && p === '1-1') return this.has('drawerLOpen');   // 鍵を拾っただけでは済まない（使う先を聞きに来る）
      if (p === '3-3') return this.flowing || this.has('kanOnKama');
      if (p === '3-4') return this.hot || this.has('kanOnKama');
      if (['1-5', '2-2', '2-3', '2-4'].includes(p)) return this.has('clockRang') || this.solved(p);
      return this.solved(p);
    }
    get hintPuzzle() { return HINT_ORDER.find((p) => this._open(p) && !this._hintDone(p)) || null; }
    firstHintKey(p) {
      if (opt.web) {   // もう済んだ事を言わない
        const h = (x) => this.has(x);
        if (p === '1-1') { if (h('ironKeyTaken')) return 'h.1-1.1b'; if (h('mirrorFogged')) return 'h.1-1.1c'; }
        if (p === '1-4') { if (h('bottleOpened')) return 'h.1-4.1c'; if (h('futaakeTaken')) return 'h.1-4.1b'; }
        if (p === '2-3' && this.holds('fuda4')) return 'h.2-3.1c';
        if (p === '3-1') { if (h('brickPulled')) return 'h.3-1.1c'; if (h('kanteraPlaced')) return 'h.3-1.1b'; }
        if (p === '3-5' && h('kanOnKama')) return this.holds('hibasami') ? 'h.3-5.1c' : 'h.3-5.1b';
      }
      if (p === '1-5' && this.has('readLedger')) return 'h.1-5.1b';
      if (p === '2-1' && this.has('chainUnlocked')) return this.s.waterEmpty ? 'h.2-1.1c' : 'h.2-1.1b';
      if (p === '2-3' && this.has('fuda4Hung')) return 'h.2-3.1b';
      return `h.${p}.1`;
    }
    revealAnswer(p) { const k = p + '#2'; if (!this.s.hints.includes(k)) this.s.hints.push(k); }
    answerShown(p) { return this.s.hints.includes(p + '#2'); }
  }
  const HINT_ORDER = ['1-1', '1-2', '1-3', '1-4', '1-door', '1-5', '2-1', '2-2', '2-3', '2-4', '2-5', '2-door', '3-1', '3-2', '3-3', '3-4', '3-5', '3-6'];

  // 柱時計の針を指で選ぶ・回す計算（ClockTouch.swift と同じ。軸が原点、下が +y）
  const Clock = {
    dist(x, y, angle, len) {
      const a = angle * Math.PI / 180, ux = Math.sin(a), uy = -Math.cos(a), t = Math.max(0, Math.min(len, x * ux + y * uy));
      return Math.hypot(x - ux * t, y - uy * t);
    },
    hand(x, y, la, sa, ll, sl, reach) {
      const l = Clock.dist(x, y, la, ll), s = Clock.dist(x, y, sa, sl);
      if (Math.min(l, s) > reach) return 0;
      if (Math.abs(l - s) < reach * 0.15) return Math.hypot(x, y) > sl ? 1 : 2;
      return l < s ? 1 : 2;
    },
    angle(x, y) { const a = Math.atan2(x, -y) * 180 / Math.PI; return a < 0 ? a + 360 : a; },
    number(a) { const n = Math.round(a / 30) % 12; return n <= 0 ? n + 12 : n; },
  };

  // 比べるための、状態の1行
  function digest(g, fx) {
    const s = g.s, sorted = (a) => [...a].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)), num = (a) => [...a].sort((x, y) => x - y);
    return [
      s.shot, sorted(s.flags).join(','), s.items.join(','), s.waterEmpty ? 1 : 0, s.clockLong, s.clockShort, s.clockPick, num(s.fudaBack).join(','),
      s.valves.map((v) => (v ? 1 : 0)).join(''), s.lever, num(s.yunomi).join(','), g.base(),
      g.layers().map((l) => l.name + (l.angle === null ? '' : '@' + l.angle.toFixed(1)) + (l.lit ? '*' : '')).join(','), g.hotspots().join(','),
      g.hintPuzzle ? g.firstHintKey(g.hintPuzzle) : '-', g.ambience || '-', fx.map((e) => e.join(':')).join(','),
    ].join('|');
  }
  root.Kit = { opt, Game, SHOTS, allBases, DOC_OF, SYMBOLS, COOLBOX, BACKDOOR, KANA, YUNOMI_TOTAL, HINT_ORDER, Clock, digest };
})(typeof globalThis !== 'undefined' ? globalThis : this);
