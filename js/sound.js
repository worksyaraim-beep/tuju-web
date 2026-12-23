'use strict';
/* Sound effects, made on the spot with Web Audio, so there are no files to load.
   Nothing plays until the visitor presses something, and the speaker button turns it all off. */
const sfx = (() => {
  const AC = window.AudioContext || window.webkitAudioContext, btn = $('#snd');
  let ctx = null, out, grain, on = true, motor = null; const last = {};
  try { on = localStorage.getItem('tuju-sound') !== 'off'; } catch {}

  // Browsers allow sound only after a real press
  function wake() {
    if (!on || !AC || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return false;
    if (!ctx) {
      ctx = new AC(); out = ctx.createGain(); out.gain.value = 1.15;
      const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -16; soft.ratio.value = 5; out.connect(soft).connect(ctx.destination);
      grain = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = grain.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return true;
  }
  ['pointerup', 'keydown', 'click'].forEach(t => addEventListener(t, wake, { capture: true, passive: true }));
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') wake(); }, { capture: true, passive: true });

  // One note: starts at f, slides to `to`, fades over d seconds
  function note(f, { to = f, d = .1, v = .12, w = 'sine', at = 0, low = 0 } = {}) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = w;
    o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    let end = g; if (low) { end = ctx.createBiquadFilter(); end.frequency.value = low; g.connect(end); }
    o.connect(g); end.connect(out); o.start(t); o.stop(t + d + .02);
  }
  // Air, paper and rain: filtered noise
  function air({ f = 1000, to = f, d = .2, v = .08, q = .8, type = 'bandpass', at = 0, rise = .3 } = {}) {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = grain; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * rise); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .02);
  }
  const bell = (f, at = 0, v = .11, d = .55) => { note(f, { d, v, at }); note(f * 2.76, { d: d * .35, v: v * .22, at }); };

  const SOUNDS = {
    tap: () => { note(640, { to: 430, d: .08, v: .15 }); note(1900, { d: .03, v: .035 }); },
    pick: () => note(760, { to: 940, d: .07, v: .1, w: 'triangle' }),
    tick: (p = .5) => note(820 + 820 * p, { d: .03, v: .05, w: 'triangle' }),
    tock: () => note(1150, { to: 900, d: .035, v: .03, w: 'triangle' }),
    open: () => note(420, { to: 780, d: .13, v: .12 }),
    close: () => note(700, { to: 380, d: .12, v: .1 }),
    on: () => { note(620, { d: .09, v: .1 }); note(930, { d: .14, v: .1, at: .07 }); },
    off: () => { note(930, { d: .08, v: .09 }); note(560, { d: .14, v: .1, at: .07 }); },
    whoosh: () => air({ f: 380, to: 1500, d: .34, v: .2 }),
    done: () => { bell(880, .05, .08, .3); bell(1319, .13, .08, .45); },
    error: () => { note(233, { to: 196, d: .1, v: .16, w: 'triangle' }); note(208, { to: 165, d: .16, v: .16, w: 'triangle', at: .12 }); },
    // the junction
    start: () => { note(46, { to: 118, d: .5, v: .22, w: 'sawtooth', low: 420 }); note(70, { to: 172, d: .5, v: .1, w: 'square', low: 360 }); air({ f: 180, to: 520, d: .45, v: .1, type: 'lowpass' }); bell(784, .3, .07, .35); },
    aim: (i = 1) => note([659, 784, 988][i], { d: .1, v: .09, w: 'triangle' }),
    right: () => { [523, 659, 784, 1047].forEach((f, i) => bell(f, i * .085, .12)); air({ f: 5000, to: 9000, d: .5, v: .02, type: 'highpass', at: .2 }); },
    wrong: () => [0, .17].forEach(at => { note(392, { d: .13, v: .1, w: 'square', low: 1300, at }); note(494, { d: .13, v: .09, w: 'square', low: 1300, at }); }),   // a polite double honk
    // the rest of the page
    coins: () => [0, 1, 2, 3, 4, 5, 6].forEach(i => { note(1319 + i * 60, { d: .16, v: .05, w: 'triangle', at: .82 + i * .07 }); note(1976 + i * 60, { d: .1, v: .02, at: .84 + i * .07 }); }),
    level: () => [392, 523, 659, 784].forEach((f, i) => bell(f, i * .07, .1, .5)),
    rain: () => { air({ f: 1500, to: 900, d: 1.5, v: .1, type: 'lowpass', rise: .25 }); [.1, .32, .5, .78, .95].forEach((at, i) => note(1500 + i * 170, { to: 1000 + i * 120, d: .05, v: .03, at })); },
    post: () => { air({ f: 2600, to: 900, d: .4, v: .09 }); air({ f: 1200, to: 2800, d: .25, v: .06, at: .75 }); note(150, { to: 55, d: .2, v: .4, at: 1.6 }); bell(784, 1.68, .09, .4); bell(1175, 1.78, .09, .6); }
  };

  function play(name, arg) {
    const now = performance.now(); if (now - (last[name] || 0) < 38 || !wake()) return;
    last[name] = now;
    if (ctx.state === 'running') SOUNDS[name](arg);
    else ctx.resume().then(() => { if (performance.now() - now < 250) SOUNDS[name](arg); }).catch(() => {});   // too late is worse than silent
  }
  // The engine note while the car is in your hand: k runs from 0 (start line) to 1 (at the signs)
  play.engine = k => {
    if (k === undefined) { if (motor) { const m = motor; motor = null; m.g.gain.setTargetAtTime(0, ctx.currentTime, .06); m.o.forEach(o => o.stop(ctx.currentTime + .4)); } return; }
    if (!motor) {
      if (!wake() || ctx.state !== 'running') return;
      const g = ctx.createGain(), low = ctx.createBiquadFilter(); g.gain.value = 0; low.frequency.value = 520; low.connect(g).connect(out);
      motor = { g, low, o: [['sawtooth', 1], ['square', .5]].map(([w, m]) => { const o = ctx.createOscillator(); o.type = w; o.m = m; o.frequency.value = 74 * m; o.connect(low); o.start(); return o; }) };
    }
    const t = ctx.currentTime; motor.g.gain.setTargetAtTime(.06 + .035 * k, t, .05); motor.low.frequency.setTargetAtTime(520 + 620 * k, t, .08); motor.o.forEach(o => o.frequency.setTargetAtTime((74 + 92 * k) * o.m, t, .08));
  };

  // What each press sounds like. The first match wins; '' means the thing makes its own sound.
  const PRESS = [
    ['#play,.sign,.car,#snd,#newsF button,#newsF input', ''],
    ['#tdNext', 'start'],
    ['.lang-btn,.menu-btn', e => e.getAttribute('aria-expanded') === 'true' ? 'open' : 'close'],
    ['dialog.peek', 'close'], ['[data-peek]', 'open'],
    ['.slide-ctl button,[data-slide]', 'whoosh'],
    ['#fRain', e => e.checked ? 'rain' : 'off'],
    ['.seg input,.chips button,.film-tabs button,.tier-stops button,[data-lang],.flist button,.rw-logo,.rw-item,.segs button,summary', 'pick'],
    ['button,a[href]', 'tap']
  ];
  document.addEventListener('click', e => {
    if (!e.isTrusted) return;   // the page pressing its own buttons stays quiet
    for (const [q, s] of PRESS) { const el = e.target.closest(q); if (el) { const n = typeof s === 'function' ? s(el) : s; if (n) play(n); return; } }
  });
  document.addEventListener('input', e => { const r = e.target; if (r.type === 'range') play('tick', (r.value - r.min) / (r.max - r.min)); });

  const show = () => { btn.innerHTML = ico(on ? 'volume-2' : 'volume-x'); btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', L(['Kesan bunyi', 'Sound effects'])); btn.title = on ? L(['Matikan kesan bunyi', 'Turn off sound effects']) : L(['Hidupkan kesan bunyi', 'Turn on sound effects']); };
  btn.onclick = () => {
    if (on) { play('off'); on = false; } else { on = true; play('on'); }
    try { localStorage.setItem('tuju-sound', on ? 'on' : 'off'); } catch {}
    show();
  };
  redraw.push(show);
  return play;
})();
