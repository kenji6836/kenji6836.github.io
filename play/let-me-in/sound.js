// 音。録った音（snd/）と、その場で作る音（掃除機・ゴロゴロ・落ちる音）。画面を離れたら全部止める
window.SND = (() => {
  let C, out, on = true, running = null, buf = {}, unlocked = false; const FILES = ['latch', 'unlock', 'door', 'pick', 'cloth', 'yunomi', 'tile'];
  function ctx() { if (C) return C; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; C = new A(); out = C.createGain(); out.gain.value = on ? .8 : 0; out.connect(C.destination);
    for (const f of FILES) { const a = new Audio('snd/' + f + '.m4a'); a.preload = 'auto'; buf[f] = a; } return C; }
  const g = (v, t0, a, d) => { const n = C.createGain(); n.gain.setValueAtTime(0.0001, t0); n.gain.linearRampToValueAtTime(v, t0 + a); n.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); n.connect(out); return n; };
  function noise(sec) { const b = C.createBuffer(1, C.sampleRate * sec, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = C.createBufferSource(); s.buffer = b; return s; }
  function thud(f = 90, v = .5, when = 0) { const t = C.currentTime + when, o = C.createOscillator(); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + .12); o.connect(g(v, t, .004, .16)); o.start(t); o.stop(t + .3);
    const n = noise(.08), l = C.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 700; n.connect(l); l.connect(g(v * .5, t, .002, .06)); n.start(t); }
  function file(f, v = .8) { const a = buf[f]; if (!a || !on) return; try { a.currentTime = 0; a.volume = v; const p = a.play(); p && p.catch(() => {}); } catch (e) {} }
  const P = {
    hop: () => thud(120, .16), step: () => thud(170, .05), bat: () => thud(210, .14), click: () => thud(420, .06), pick: () => file('pick', .7), latch: () => file('latch'), unlock: () => { file('unlock'); setTimeout(() => file('door'), 600); },
    smash: () => { setTimeout(() => file('yunomi', 1), 260); },
    cloth: () => file('cloth', .7), flop: () => { [0, .09, .2].forEach((d, i) => thud(150 - i * 14, .16, d)); },   // 本が倒れるだけの、小さい音（外には聞こえない）
    vac: (sec = 1.7) => { P.quiet(); const t = C.currentTime, o = C.createOscillator(), n = noise(sec + .3), b = C.createBiquadFilter(), e = C.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(60, t); o.frequency.linearRampToValueAtTime(172, t + .35); o.frequency.setValueAtTime(172, t + sec - .3); o.frequency.linearRampToValueAtTime(50, t + sec);
      b.type = 'bandpass'; b.frequency.value = 900; b.Q.value = .7; e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(.13, t + .25); e.gain.setValueAtTime(.13, t + sec - .3); e.gain.linearRampToValueAtTime(.0001, t + sec); o.connect(b); n.connect(b); b.connect(e); e.connect(out); o.start(t); n.start(t); o.stop(t + sec); n.stop(t + sec); running = e; },
    quiet: () => { if (running && C) { const g0 = running.gain, now = C.currentTime; try { g0.cancelScheduledValues(now); g0.setTargetAtTime(.0001, now, .08); } catch (e) {} } running = null; },
    purr: (sec = 1.6) => { const t = C.currentTime, n = noise(sec), l = C.createBiquadFilter(), m = C.createGain(), o = C.createOscillator(), d = C.createGain(); l.type = 'lowpass'; l.frequency.value = 260; m.gain.value = .32; o.type = 'triangle'; o.frequency.value = 24; d.gain.value = .3; o.connect(d); d.connect(m.gain); n.connect(l); l.connect(m); const e = C.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(2.6, t + .25); e.gain.setValueAtTime(2.6, t + sec - .4); e.gain.linearRampToValueAtTime(.0001, t + sec); m.connect(e); e.connect(out); n.start(t); o.start(t); o.stop(t + sec); }
  };
  return { quiet() { P.quiet(); }, play(n, ...a) { if (!unlocked || !on || !ctx()) return; try { P[n](...a); } catch (e) {} }, unlock() { unlocked = true; const c = ctx(); if (c && c.state === 'suspended') c.resume(); },
    set(v) { on = v; if (out) out.gain.value = v ? .8 : 0; }, sleep(z) { if (!C) return; z ? C.suspend() : C.resume(); } };
})();
