// 画面。規則は kit.js、文と絵の表は data.js（tools/build.py が作る）。
(function () {
  'use strict';
  const { Game, SHOTS, allBases, DOC_OF, SYMBOLS, COOLBOX, BACKDOOR, KANA, YUNOMI_TOTAL, Clock } = window.Kit;
  const DATA = window.TOJI_DATA, root = document.getElementById('app'), KEY = 'toji-inn-1';
  const RATIO = 2556 / 1179;                       // 元の絵の縦横（縦が長い）
  const SHARDS = ['kakera_a', 'kakera_b', 'kakera_c'];
  const LANGS = { en: 'English', ja: '日本語', ko: '한국어', 'zh-Hans': '简体中文', 'zh-Hant': '繁體中文' };

  // ---- 保存と言葉 ----
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
    put(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 保存できない所でも遊べる */ } },
  };
  function guessLang() {
    for (const l of navigator.languages || [navigator.language || 'en']) {
      const x = l.toLowerCase();
      if (x.startsWith('ja')) return 'ja';
      if (x.startsWith('ko')) return 'ko';
      if (x.startsWith('zh')) return /tw|hk|mo|hant/.test(x) ? 'zh-Hant' : 'zh-Hans';
      if (x.startsWith('en')) return 'en';
    }
    return 'en';
  }
  const saved = store.get();
  let game = new Game(saved.game), hasSave = !!saved.game;
  const opt = Object.assign({ lang: guessLang(), sound: true, selectShown: 0 }, saved.opt);
  const ui = { screen: 'title', sheet: null, msg: null, sel: null, tiles: [0, 0, 0, 0], kana: [3, 2, 4, 1], digits: '', wrong: false, picking: false, result: null, looking: false, chimes: 0 };
  const T = (k) => { const e = DATA.strings[k]; return e ? e[opt.lang] || e.en || k : k; };
  const F = (k, ...a) => { let i = 0; return T(k).replace(/%(\d\$)?(lld|@)/g, (_, p) => a[p ? parseInt(p, 10) - 1 : i++]); };
  const save = () => store.put({ game: hasSave ? game.s : null, opt });

  // ---- 部品 ----
  function el(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'on') e.addEventListener('click', v); else if (k === 'id') e.dataset.id = v; else if (k in e && k !== 'style') e[k] = v; else e.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
    return e;
  }
  const ICON = {
    left: 'M15 4l-8 8 8 8', right: 'M9 4l8 8-8 8', down: 'M4 9l8 8 8-8', close: 'M5 5l14 14M19 5L5 19',
    gear: 'M12 9a3 3 0 100 6 3 3 0 000-6M10.3 3h3.4l.5 2.6 1.7 1 2.5-.9 1.7 3-2 1.7v2l2 1.7-1.7 3-2.5-.9-1.7 1-.5 2.6h-3.4l-.5-2.6-1.7-1-2.5.9-1.7-3 2-1.7v-2l-2-1.7 1.7-3 2.5.9 1.7-1z',
  };
  const icon = (n) => { const s = document.createElement('span'); s.style.display = 'contents'; s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICON[n]}"/></svg>`; return s; };
  const btn = (text, id, on, cls = '') => el('button', { className: 'btn ' + cls, id, on }, text);
  const tool = (pic, id, text) => el('button', { className: 'tool', id, on: () => { openSheet(id); draw(); } }, el('img', { src: `ui/icon_${pic}.png`, alt: '' }), text);
  const art = (n) => 'art/' + n + (DATA.png.includes(n) ? '.png' : '.jpg');

  // ---- 音 ----
  const clips = {}; let hum = null, humName = null;
  function sound(n) {
    if (!opt.sound) return;
    const a = clips[n] || (clips[n] = new Audio('snd/' + n + '.m4a'));
    try { a.currentTime = 0; } catch (e) { /* まだ読めていない */ }
    const p = a.play(); if (p) p.catch(() => {});
  }
  function syncHum() {
    const want = opt.sound && ui.screen === 'room' && !document.hidden ? game.ambience : null;
    if (want === humName) return;
    if (hum) hum.pause();
    hum = null; humName = want;
    if (want) { hum = new Audio('snd/' + want + '.m4a'); hum.loop = true; hum.volume = 0.5; const p = hum.play(); if (p) p.catch(() => { humName = null; }); }
  }
  document.addEventListener('visibilitychange', syncHum);

  // ---- 遊びの進み ----
  let chimeTimer = 0;
  function chime(n) {
    clearInterval(chimeTimer); ui.chimes = 0;
    const step = () => {
      if (ui.chimes >= n) { clearInterval(chimeTimer); chimeTimer = setTimeout(() => { ui.chimes = 0; drawChimes(); }, 1200); return; }
      ui.chimes++; sound('chime'); drawChimes();
    };
    step(); chimeTimer = setInterval(step, 900);
  }
  function handle(fx) {
    const got = []; let join = false, last = '';
    for (const [t, v] of fx) {
      if (t === 'message') { ui.msg = join ? T(last) + '\n' + T(v) : T(v); join = ['m.cannot_use', 'm.valve_opened', 'm.valve_closed'].includes(v); last = v; }
      else if (t === 'gain') { sound('pick'); showGot(v); got.push(F('ui.got', T('item.' + v))); ui.msg = got.join(/^(ja|zh)/.test(opt.lang) ? '' : ' '); }
      else if (t === 'consume') { if (ui.sel === v) ui.sel = null; if (ui.msg === T('ui.selected_hint')) ui.msg = null; }
      else if (t === 'openLock') openSheet('lock', v);
      else if (t === 'read') { sound('page'); openSheet('doc', v); }
      else if (t === 'sound') sound(v);
      else if (t === 'roomCleared') leave(v);
      else if (t === 'chime') chime(v);
      else if (t === 'yunomi') ui.msg = v >= YUNOMI_TOTAL ? T('m.yunomi_all') : F('m.yunomi_found', v, YUNOMI_TOTAL);
    }
    save();
  }
  function leave(room) {
    ui.sel = null;
    if (room === 'boiler') {
      // 外の絵が用意できてから部屋を替える（読み込みが遅いと、一番の場面が真っ黒だった）
      ui.msg = null;
      const show = () => {
        if (ui.screen !== 'room') return;
        ui.screen = 'clear'; ui.looking = true; draw();
        setTimeout(() => { ui.looking = false; const c = root.querySelector('.cover'); if (c) c.classList.remove('look'); }, 2400);
      };
      outside.decode().catch(() => {}).then(show);
      return;
    }
    ui.msg = T(room === 'datsuijo' ? 'm.enter_bath' : 'm.enter_boiler');
    const c = el('div', { className: 'curtain' }, T(room === 'datsuijo' ? 'room.bath' : 'room.boiler'));
    c.addEventListener('pointerdown', () => c.remove()); setTimeout(() => c.remove(), 1500);
    pending.push(() => root.append(c));
  }
  const outside = new Image();   // 終わりの絵。ボイラー室に入ったら読み始める
  const pending = [];     // 描き直した後に載せる物
  function showGot(i) {
    pending.push(() => {
      const s = root.querySelector('.scene'); if (!s) return;
      const g = el('div', { className: 'got' }, el('img', { src: art('item_' + i), alt: '' }), T('item.' + i));
      s.querySelectorAll('.got').forEach((x) => x.remove()); s.append(g); setTimeout(() => g.remove(), 1550);
    });
  }

  function tap(h) {
    const item = ui.sel, fx = game.tap(h, item);
    if (item && (!game.holds(item) || fx.some((e) => e[0] === 'consume'))) ui.sel = null;
    if (fx.some((e) => e[0] === 'go')) ui.msg = null;
    handle(fx); draw();
  }
  function move(f) { game[f](); ui.msg = null; save(); draw(); }
  function openSheet(kind, id) { ui.sheet = { kind, id }; ui.digits = ''; ui.wrong = false; ui.picking = false; ui.result = null; }
  function closeSheet() {
    if (ui.sheet && ui.sheet.kind === 'item') { if (ui.sel === ui.sheet.id) ui.sel = null; if ([T('ui.selected_hint'), T('ui.selected_shard')].includes(ui.msg)) ui.msg = null; }
    ui.sheet = null; draw();
  }
  function select(i) {
    if (DOC_OF[i]) { game.readItem(i); save(); sound('page'); openSheet('doc', DOC_OF[i]); draw(); return; }
    if (ui.sel === i) { openSheet('item', i); draw(); return; }
    ui.sel = i;
    if (SHARDS.includes(i) && SHARDS.every((x) => game.holds(x))) ui.msg = T('ui.selected_shard');
    else if (opt.selectShown < 2) { opt.selectShown++; ui.msg = T('ui.selected_hint'); save(); } else ui.msg = null;
    draw();
  }
  let opening = false;
  function submit(l, v) {
    if (opening) return;
    const fx = game.submit(l, v);
    if (fx.some((e) => e[0] === 'wrongInput')) { sound('wrong'); ui.wrong = true; ui.digits = ''; draw(); return; }
    // 開いたと分かるように、枠を光らせてから板を閉じる
    opening = true; save(); draw();
    setTimeout(() => { opening = false; ui.sheet = null; handle(fx); draw(); }, 350);
  }
  function newGame() {
    game = new Game(); hasSave = true;
    Object.assign(ui, { screen: 'room', sheet: null, sel: null, msg: T('m.intro'), tiles: [0, 0, 0, 0], kana: [3, 2, 4, 1] });
    save(); draw();
  }

  // ---- 絵のどこを見せるか ----
  // 元の絵は縦長で、上は天井、下は床。押せる所のある高さを必ず入れ（向きの画面の大きい物は真ん中だけ）、残りは画面の形に合わせて切る。
  const [C0, C1] = DATA.crop, ranges = {};
  function range(shot) {
    if (ranges[shot]) return ranges[shot];
    let a = 1, b = 0;
    const whole = SHOTS[shot].parent;   // 寄った画面は、手がかりの絵なので全部を入れる（鏡の上の扇風機が切れて、籠の場所が分からなくなった）
    for (const base of allBases(shot)) for (const [id, r] of Object.entries(DATA.hotspots[base] || {})) { const m = r[1] + r[3] / 2, h = whole && id !== 'pendulum' ? r[3] / 2 : Math.min(r[3] / 2, 0.09); a = Math.min(a, m - h); b = Math.max(b, m + h); }
    if (a > b) { a = 0.3; b = 0.6; }
    return (ranges[shot] = [Math.max(C0, a - 0.03), Math.min(C1, b + 0.03)]);
  }
  function windowFor(shot, W, H) {
    const [a, b] = range(shot), full = C1 - C0;
    let w = W, f = H / (w * RATIO);
    if (f < b - a) { f = b - a; w = H / (f * RATIO); }
    let h = H;
    if (f > full) { f = full; h = f * w * RATIO; }
    const y0 = Math.min(C1 - f, Math.max(C0, (a + b) / 2 - f / 2));
    return { w, h, y0, f };
  }

  // ---- 描く ----
  let view = null;       // 今の絵の大きさ
  function draw() {
    const wide = innerWidth > innerHeight * 1.05;
    root.className = (wide ? 'wide ' : 'tall ') + ui.screen;
    const oldScene = root.querySelector('.scene'), oldKey = oldScene && oldScene.dataset.key;
    root.replaceChildren(ui.screen === 'title' ? drawTitle() : ui.screen === 'clear' ? drawClear() : drawRoom(wide));
    if (ui.screen === 'room') { fitShelf(wide); layoutScene(oldScene, oldKey); }
    if (ui.sheet) { root.append(drawSheet()); if (ui.sheet.kind === 'lock') placeLock(); }
    pending.splice(0).forEach((f) => f());
    syncHum();
  }
  function drawRoom(wide) {
    const info = game.info;
    const title = el('h2', {}, T(info.titleKey)), gear = el('button', { className: 'ic', id: 'settings', title: T('ui.settings'), on: () => { openSheet('settings'); draw(); } }, icon('gear'));
    const m = el('div', { className: 'msg' + (ui.msg ? '' : ' none'), id: 'message' }, ui.msg || '');
    const items = el('div', { className: 'items shelf', title: game.s.items.length ? '' : T('ui.items_empty') }, game.s.items.map((i) => el('button', { className: 'item' + (ui.sel === i ? ' on' : ''), id: 'item.' + i, title: T('item.' + i), on: () => select(i) }, el('img', { src: art('item_' + i), alt: T('item.' + i) }))));
    const row = el('div', { className: 'row' }, tool('lantern', 'hint', T('ui.hint')), tool('memo', 'memo', T('ui.memo')), el('i', { style: 'flex:1' }), !wide && gear);
    const nav = [
      info.left && el('button', { className: 'nav l', id: 'left', title: T('ui.turn_left'), on: () => move('turnLeft') }, icon('left')),
      info.parent && el('button', { className: 'nav b', id: 'back', title: T('ui.back'), on: () => move('back') }, icon('down')),
      info.right && el('button', { className: 'nav r', id: 'right', title: T('ui.turn_right'), on: () => move('turnRight') }, icon('right')),
    ];
    const stage = el('div', { className: 'stage' }, el('div', { className: 'scene' }, nav));
    return el('div', { className: 'room' }, stage, el('div', { className: 'side' }, wide && el('div', { className: 'head' }, title, gear), m, items, row));
  }
  // 棚の列の数: 横の画面では、言葉の枠と下のボタンを押し出さない一番少ない列（物が大きく見える）。長い文で足りなければ、空きの段を減らす
  function fitShelf(wide) {
    const box = root.querySelector('.shelf'), m = root.querySelector('.msg'), t = root.querySelector('.tool'), n = game.s.items.length, w = box.clientWidth - 12;
    const set = (cols, rows) => { box.style.setProperty('--c', cols); box.querySelectorAll('.none').forEach((x) => x.remove()); for (let k = n; k < cols * rows; k++) box.append(el('i', { className: 'item none' })); };
    if (!wide) { const c = Math.max(5, Math.floor((innerWidth - 20) / 54)); set(c, Math.max(1, Math.ceil(n / c))); return; }
    const ok = () => m.scrollHeight <= m.clientHeight + 2 && t.getBoundingClientRect().bottom <= innerHeight;
    for (const least of [2, 1]) for (let c = 3; c < 7 && (c === 3 || w / c >= 30); c++) { set(c, Math.max(least === 2 && c === 3 ? 3 : least, Math.ceil(n / c))); if (ok()) return; }
  }
  const layerKey = (base, shot, n) => [base + '__' + n, shot + '__' + n, ...allBases(shot).map((b) => b + '__' + n), n].find((k) => DATA.overlays[k]);

  function layoutScene(old, oldKey) {
    const stage = root.querySelector('.stage'), scene = stage.firstChild, shot = game.s.shot, base = game.base();
    const v = windowFor(shot, stage.clientWidth, stage.clientHeight);
    const H = v.w * RATIO, X = (x) => x * v.w, Y = (y) => (y - v.y0) * H;
    scene.style.width = v.w + 'px'; scene.style.height = v.h + 'px'; scene.dataset.key = base;
    const put = (src, x, y, w, h) => { const i = el('img', { src, alt: '', draggable: false }); i.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; return i; };
    const pics = [put(art(base), 0, Y(C0), v.w, (C1 - C0) * H)], hands = {};
    for (const l of game.layers()) {
      const k = layerKey(base, shot, l.name); if (!k) continue;
      const r = DATA.overlays[k], i = put(art('ov_' + k), X(r[0]), Y(r[1]), r[2] * v.w, r[3] * H);
      if (l.angle !== null) { i.style.transform = `rotate(${l.angle}deg)`; i.className = 'turn' + (l.lit ? ' lit' : ''); }
      if (l.name.startsWith('hand_')) hands[l.name] = { i, x: X(r[0] + r[2] / 2), y: Y(r[1] + r[3] / 2), w: r[2] * v.w, a: l.angle };
      pics.push(i);
    }
    scene.prepend(...pics);
    stage.style.setProperty('--back', `url(${art(base)})`); stage.classList.toggle('gap', v.w < stage.clientWidth - 2 || v.h < stage.clientHeight - 2);
    if (old && oldKey !== base) {
      const g = el('div', { className: 'old', style: 'position:absolute;inset:0;overflow:hidden;pointer-events:none' });
      [...old.children].filter((c) => c.tagName === 'IMG').forEach((c) => g.append(c)); scene.append(g); setTimeout(() => g.remove(), 240);
    }
    // 押せる所。重なっていたら、物を先に、次に小さい所
    const list = game.hotspots().map((id) => [id, (DATA.hotspots[base] || {})[id]]).filter((x) => x[1])
      .sort((a, b) => b[0].startsWith('item_') - a[0].startsWith('item_') || a[1][2] * a[1][3] - b[1][2] * b[1][3]);
    const min = matchMedia('(pointer:coarse)').matches ? 40 : 30;
    const hand = (px, py) => {
      const l = hands.hand_long, s = hands.hand_short; if (!l || !s || !game.has('clockWound')) return 0;
      return Clock.hand(px - l.x, py - l.y, l.a, s.a, l.w * 0.49, s.w * 0.48, 22);
    };
    const at = (px, py) => {
      const f = list.find(([, r]) => { const w = Math.max(r[2] * v.w + 8, min), h = Math.max(r[3] * H + 8, min); return Math.abs(px - X(r[0] + r[2] / 2)) <= w / 2 && Math.abs(py - Y(r[1] + r[3] / 2)) <= h / 2; });
      const id = f && f[0], hd = hand(px, py);
      return hd && !(game.s.clockPick && id && id.startsWith('num_')) ? (hd === 1 ? 'hand_long' : 'hand_short') : id;
    };
    const pos = (e) => { const b = scene.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    let drag = null;
    scene.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const [x, y] = pos(e); drag = { x, y, hand: shot === 'cu_clock' ? hand(x, y) : 0, moved: false };
      try { scene.setPointerCapture(e.pointerId); } catch (err) { /* 試しの押し */ }
    });
    scene.addEventListener('pointermove', (e) => {
      const [x, y] = pos(e);
      if (!drag) { scene.classList.toggle('hot', !!at(x, y) && !e.target.closest('button')); return; }
      if (Math.hypot(x - drag.x, y - drag.y) > 8) drag.moved = true;
      if (drag.moved && drag.hand) {
        const h = hands[drag.hand === 1 ? 'hand_long' : 'hand_short'];
        drag.a = Clock.angle(x - h.x, y - h.y); h.i.classList.remove('turn'); h.i.classList.add('lit'); h.i.style.transform = `rotate(${drag.a}deg)`;
      }
    });
    scene.addEventListener('pointercancel', () => { if (drag && drag.hand) draw(); drag = null; });
    scene.addEventListener('pointerup', () => {
      const d = drag; drag = null; if (!d) return;
      if (d.hand && d.moved) { handle(game.turnHand(d.hand, Clock.number(d.a))); draw(); return; }
      const id = at(d.x, d.y);
      if (id) tap(id); else if (ui.msg) { ui.msg = null; draw(); }
    });
    view = { v, list, X, Y, at };
    drawChimes(); preload();
  }
  function drawChimes() {
    const s = root.querySelector('.scene'); if (!s) return;
    s.querySelectorAll('.chimes').forEach((x) => x.remove());
    if (!ui.chimes) return;
    const c = el('div', { className: 'chimes' });
    c.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2a6 6 0 00-6 6v5l-2 4h16l-2-4V8a6 6 0 00-6-6zM9.5 19a2.5 2.5 0 005 0z"/></svg>'.repeat(ui.chimes); s.append(c);
  }
  const loaded = new Set();
  function preload() {
    const i = game.info, next = [i.left, i.right, i.parent, ...Object.keys(SHOTS).filter((k) => SHOTS[k].parent === game.s.shot)].filter(Boolean);
    if (i.room === 'boiler' && !outside.src) outside.src = art('ext_out');
    for (const n of next) { const b = game.base(n); if (!loaded.has(b)) { loaded.add(b); new Image().src = art(b); } }
  }

  function drawTitle() {
    const c = el('div', { className: 'cover' }, el('div', { className: 'kind' }, T('ui.app_kind')), el('h1', {}, T('ui.app_title')),
      el('div', { className: 'btns' }, hasSave && btn(T('ui.continue'), 'continue', () => { ui.screen = game.has('escaped') && !game.has('postgame') ? 'clear' : 'room'; draw(); }),
        btn(T('ui.new_game'), 'newGame', () => { if (hasSave) { openSheet('restart'); draw(); } else newGame(); }, hasSave ? 'sub' : ''),
        el('button', { id: 'settings', on: () => { openSheet('settings'); draw(); } }, T('ui.settings'))));
    c.style.backgroundImage = `url(${art('dz_N')})`; return c;
  }
  function drawClear() {
    const n = game.s.yunomi.length;
    const c = el('div', { className: 'cover' + (ui.looking ? ' look' : '') },
      el('div', { className: 'paper' }, el('h1', {}, T('clear.title')), !game.s.hints.length && el('div', { className: 'best' }, T('clear.no_answer')), T(game.has('kanOpened') ? 'clear.body' : 'clear.body_missed'), el('div', { style: 'color:var(--faded);font-size:14px;margin-top:8px' }, F('clear.yunomi', n, YUNOMI_TOTAL))),
      el('div', { className: 'btns', style: 'margin:0' }, btn(T('ui.read_journal'), 'readJournal', () => { openSheet('doc', 'techou3'); draw(); }),
        n < YUNOMI_TOTAL && btn(T('clear.postgame'), 'postgame', () => { game.startPostgame(); ui.screen = 'room'; ui.msg = T('m.postgame_start'); save(); draw(); }, 'sub'),
        btn(T('clear.to_title'), 'toTitle', () => { ui.screen = 'title'; ui.msg = null; draw(); }, 'sub')));
    if (!outside.src) outside.src = art('ext_out');
    outside.className = 'back'; outside.alt = ''; c.prepend(outside); return c;
  }

  // 錠の大写しは、絵の中の本物の錠の上に重ねる（2つ並んで見えない・上の札を隠さない）
  let lockAt = '';   // 開いた瞬間は、絵が替わっても板を動かさない
  function placeLock() {
    const w = root.querySelector('.sheet.lock'), p = w.querySelector('.panel'), plate = w.querySelector('.plate'), s = root.querySelector('.scene');
    if (opening) { p.style.transform = lockAt; return; }
    lockAt = ''; const h = view && view.list.find((x) => ['lock', 'drawer_r', 'backdoor'].includes(x[0])); if (!h || !s) return;
    const b = s.getBoundingClientRect(), a = (root.classList.contains('wide') ? root.querySelector('.stage') : w).getBoundingClientRect(), q = p.getBoundingClientRect(), t = plate.getBoundingClientRect(), [x, y, rw, rh] = h[1];
    const fit = (want, lo, hi) => (lo > hi ? 0 : Math.min(hi, Math.max(lo, want)));
    const dx = fit(b.left + view.X(x + rw / 2) - (t.left + t.width / 2), a.left + 6 - q.left, a.right - 6 - q.right), dy = fit(b.top + view.Y(y + rh / 2) - (t.top + t.height / 2), a.top + 4 - q.top, a.bottom - 4 - q.bottom);
    p.style.transform = lockAt = `translate(${Math.round(dx)}px,${Math.round(dy)}px)`;
  }
  function drawSheet() {
    const { kind, id } = ui.sheet, p = el('div', { className: 'panel' });
    const head = (t) => p.append(el('div', { className: 'head' }, el('h2', {}, t), el('button', { className: 'ic', id: 'close', title: T('ui.close'), on: closeSheet }, icon('close'))));
    if (kind === 'doc') {
      head(T(`doc.${id}.title`));
      p.append(el('div', { className: 'paper', id: 'docText' }, id === 'etile' && el('img', { src: art('item_etile'), alt: '' }), T('doc.' + id)));
    } else if (kind === 'item') {
      head(T('item.' + id));
      p.append(el('img', { className: 'zoom', src: art('item_' + id), alt: '' }), el('div', { className: 'note' }, T(`item.${id}.d`)));
      if (ui.result) p.append(el('div', { className: 'note', id: 'combineResult' }, ui.result));
      if (ui.picking) p.append(el('div', { className: 'note' }, T('ui.combine_pick')), el('div', { className: 'items', style: 'flex:none' }, game.s.items.filter((x) => x !== id).map((o) => el('button', { className: 'item', id: 'with.' + o, title: T('item.' + o), on: () => combine(id, o) }, el('img', { src: art('item_' + o), alt: T('item.' + o) })))));
      if (game.s.items.length > 1) p.append(btn(T('ui.combine'), 'combine', () => { ui.picking = !ui.picking; ui.result = null; draw(); const b = root.querySelector('.panel'); b.scrollTop = b.scrollHeight; }, 'sub'));
    } else if (kind === 'lock') drawLock(p, head, id);
    else if (kind === 'hint') {
      head(T('ui.hint_title'));
      const h = game.hintPuzzle;
      if (!h) p.append(el('div', { className: 'paper' }, game.has('postgame') ? F('ui.no_hint_postgame', game.s.yunomi.length, YUNOMI_TOTAL) : T('ui.no_hint')));
      else {
        p.append(el('div', { className: 'paper', id: 'hint1' }, T(game.firstHintKey(h))));
        if (game.answerShown(h)) p.append(el('b', {}, T('ui.answer_title')), el('div', { className: 'paper', id: 'hint2' }, T(`h.${h}.2`)));
        else p.append(btn(T('ui.show_answer'), 'showAnswer', () => { game.revealAnswer(h); save(); draw(); }));
      }
    } else if (kind === 'memo') {
      head(T('ui.memo'));
      const t = el('textarea', { value: game.s.memo, placeholder: T('ui.memo_placeholder') }); t.addEventListener('input', () => { game.s.memo = t.value; save(); }); p.append(t);
    } else if (kind === 'restart') {
      head(T('ui.start_over'));
      p.append(el('div', { className: 'note' }, T('ui.start_over_note')), btn(T('ui.start_over'), 'restartYes', newGame), btn(T('ui.cancel'), 'cancel', closeSheet, 'sub'));
    } else {
      head(T('ui.settings'));
      const s = el('input', { type: 'checkbox', checked: opt.sound }); s.addEventListener('change', () => { opt.sound = s.checked; save(); syncHum(); });
      const l = el('select', {}, Object.entries(LANGS).map(([k, n]) => el('option', { value: k, selected: k === opt.lang }, n)));
      l.addEventListener('change', () => { opt.lang = l.value; document.documentElement.lang = opt.lang; ui.msg = null; save(); draw(); });
      p.append(el('label', {}, T('ui.sound'), s), l);
      if (ui.screen === 'room') p.append(btn(T('clear.to_title'), 'toTitle', () => { ui.screen = 'title'; ui.sheet = null; ui.msg = null; ui.sel = null; draw(); }, 'sub'));
    }
    const w = el('div', { className: 'sheet' + (kind === 'lock' ? ' lock' : ' k-' + kind) }, p);
    w.addEventListener('click', (e) => { if (e.target === w) closeSheet(); });
    return w;
  }
  function combine(a, b) {
    handle(game.combine(a, b)); ui.picking = false;
    if (ui.sheet && ui.sheet.kind === 'item') { ui.result = ui.msg; ui.msg = null; }
    draw();
  }
  function drawLock(p, head, id) {
    const glow = opening ? ' open' : '';
    if (id === 'coolboxSymbols') {
      head(T('lock.symbols.title'));
      p.append(el('div', { className: 'plate tiles' + glow }, ui.tiles.map((t, i) => el('button', { className: 't', id: 'tile.' + (i + 1), on: () => {
        if (opening) return;
        ui.tiles[i] = (ui.tiles[i] + 1) % 4; sound('step'); const v = ui.tiles.map((x) => SYMBOLS[x]).join(''); if (v === COOLBOX) submit(id, v); else draw();
      } }, SYMBOLS[t]))), el('div', { className: 'note' }, T('lock.symbols.note')));
      p.classList.add('low');
    } else if (id === 'backDoor' && opt.lang === 'ja') {
      head(T('lock.kana.title'));
      const turn = (i, d) => () => { if (opening) return; ui.kana[i] = (ui.kana[i] + d + 6) % 6; sound('step'); const v = ui.kana.map((k, j) => KANA[j][k]).join(''); if (BACKDOOR.includes(v)) submit(id, v); else draw(); };
      p.append(el('div', { className: 'note' }, T('lock.kana.note')), el('div', { className: 'plate tiles' + glow }, ui.kana.map((k, i) => el('div', { className: 'ring' }, el('button', { id: `ringUp.${i + 1}`, on: turn(i, -1) }, '▲'), el('b', {}, KANA[i][k]), el('button', { id: `ring.${i + 1}`, on: turn(i, 1) }, '▼')))));
    } else {
      const k = id === 'backDoor' ? 'lock.backdoor_num' : 'lock.keypad';
      head(T(k + '.title'));
      // 絵の引き出しに付いている板と同じ並び（三つずつと、下の真ん中に〇）
      const num = '〇一二三四五六七八九';
      p.append(el('div', { className: 'note' }, T(k + '.note')), el('div', { className: 'plate' + glow },
        el('div', { className: 'digits' + (ui.wrong ? ' shake' : ''), id: 'digits' }, [0, 1, 2].map((i) => el('b', {}, ui.digits[i] || ''))),
        el('div', { className: 'wrong' }, ui.wrong ? T('ui.wrong') : ''),
        el('div', { className: 'keys' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0'].map((d) => el('button', { className: d === 'C' ? 'c' : '', id: 'key.' + d, on: () => key(d) }, d === 'C' ? T('ui.clear_input') : [d, el('small', {}, num[d])])))));
    }
  }
  function key(d) {
    if (opening) return;
    sound('step'); ui.wrong = false;
    if (d === 'C') ui.digits = ''; else if (ui.digits.length < 3) ui.digits += d;
    if (ui.digits.length === 3) submit(ui.sheet.id, ui.digits); else draw();
  }
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'TEXTAREA') { if (e.key === 'Escape') closeSheet(); return; }
    if (ui.sheet) {
      if (e.key === 'Escape') closeSheet();
      else if (ui.sheet.kind === 'lock' && root.querySelector('.keys')) { if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('C'); }
      return;
    }
    if (ui.screen !== 'room') return;
    if (e.key === 'ArrowLeft' && game.info.left) move('turnLeft');
    else if (e.key === 'ArrowRight' && game.info.right) move('turnRight');
    else if ((e.key === 'ArrowDown' || e.key === 'Escape') && game.info.parent) move('back');
    else return;
    e.preventDefault();
  });
  let sizing = 0;
  addEventListener('resize', () => { clearTimeout(sizing); sizing = setTimeout(draw, 30); });
  addEventListener('contextmenu', (e) => e.preventDefault());
  document.documentElement.lang = opt.lang;

  // 確かめの道具（tools/web.swift）が使う入口
  window.Toji = {
    dump: () => JSON.stringify({ game: game.s, ui, opt, hasSave }),
    restore(j) { const o = JSON.parse(j); game = new Game(o.game); Object.assign(ui, o.ui, { looking: false, chimes: 0 }); Object.assign(opt, o.opt); hasSave = o.hasSave; draw(); },
    game: () => game, view: () => view,
  };
  draw();
})();
