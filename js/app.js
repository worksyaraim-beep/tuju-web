'use strict';
const links = $$('#menu a[href^="#"]'), secs = links.map(a => $(a.getAttribute('href')));
let tick = 0;
function onScroll() {
  tick = 0;
  let cur = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = i; });
  markMenu(links[cur]);
}
addEventListener('scroll', () => tick || (tick = requestAnimationFrame(onScroll)), { passive: true });

/* ---------- 1. junction test ---------- */
const hero = $('.hero'), signs = $$('.sign'), ARROW = ['M22 42V25a6 6 0 0 0-1.8-4.2L8 8.5M8 21V8h13', 'M24 42V7M13 18 24 7l11 11', 'M26 42V25a6 6 0 0 1 1.8-4.2L40 8.5M40 21V8H27'];
const ROADS = [
  { tag: ['KELUAR 103', 'EXIT 103'], to: ['Shah Alam', 'Klang'] },
  { tag: ['E1', 'E1'], to: ['Kuala Lumpur', 'Ipoh'] },
  { tag: ['E7', 'E7'], to: ['Cheras', 'Kajang'] }
];
const FOCUS = [.13, .5, .8];
const game = { state: 'idle', order: [0, 1, 2], goal: '', t0: 0, secs: 0, pick: null, raf: 0 };
const arrow = i => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${ARROW[i]}"/></svg>`;
function camera() {
  const w = $('.stage').offsetWidth, vw = hero.clientWidth, f = game.pick === null ? .5 : FOCUS[game.pick];
  hero.style.setProperty('--cam', Math.min(0, Math.max(vw - w, vw / 2 - f * w)) + 'px');
}
function drawGame() {
  const { state, order, goal, secs, pick } = game;
  hero.dataset.state = state;
  if (pick === null) delete hero.dataset.lane; else hero.dataset.lane = pick;
  signs.forEach((s, i) => {
    const r = ROADS[order[i]], live = state !== 'idle', hit = live && r.to.includes(goal);
    s.disabled = state === 'right' || state === 'wrong';
    $('.tag', s).textContent = live ? L(r.tag) : '';
    $('.face', s).innerHTML = arrow(i) + (live ? `<span>${r.to.join('<br>')}</span>` : '');
    s.setAttribute('aria-label', live ? r.to.join(', ') : L(['{0}: mula main', '{0}: start playing'], L([['Kiri', 'Left'], ['Tengah', 'Middle'], ['Kanan', 'Right']][i])));
    s.classList.toggle('right', (state === 'right' || state === 'wrong') && hit);
    s.classList.toggle('miss', (state === 'right' || state === 'wrong') && !hit);
  });
  const m = Math.round(secs * 25), s = secs.toFixed(1), T = $('#dashTitle'), S = $('#dashSub');
  const metres = L(['Pada 90 km/j, kereta anda sudah bergerak {0} meter.', 'At 90 km/h, your car has gone {0} metres.'], nf(m));
  if (state === 'idle') { T.textContent = L(['Jom main! Cari lorong anda.', 'Let’s play! Find your lane.']); S.textContent = L(['Seret kereta ke papan tanda yang betul, sepantas yang boleh.', 'Drag the car to the correct sign, as fast as you can.']); }
  if (state === 'play') { T.textContent = L(['Destinasi anda: {0}.', 'You’re going to {0}.'], goal); S.textContent = L(['Seret kereta atau tekan papan tanda yang betul.', 'Drag the car, or tap the correct sign.']); }
  if (state === 'right') { T.textContent = L(['Betul! {0} saat.', 'Correct! {0} seconds.'], s); S.textContent = metres; }
  if (state === 'wrong') { const to = ROADS[order[pick]].to.join(L([' dan ', ' and '])); T.textContent = L(['Salah lorong. Lorong itu ke {0}.', 'Wrong lane. That goes to {0}.'], to); S.textContent = metres; }
  $('.clock').hidden = state !== 'play';
  const b = $('#play'); b.hidden = state === 'play'; b.innerHTML = ico(state === 'idle' ? 'play' : 'repeat') + L(state === 'idle' ? ['Main sekarang', 'Play now'] : ['Main lagi', 'Play again']);
  $('#carTip').textContent = state === 'play' ? L(['Ke {0}', 'To {0}'], goal) : L(['Seret saya ke papan tanda!', 'Drag me to a sign!']);
  $('#dashNext').hidden = state === 'play' || state === 'idle';
  camera();
}
function clock() {
  if (game.state !== 'play') return;
  const s = (performance.now() - game.t0) / 1000; $('#clockS').textContent = s.toFixed(1);
  if ((s | 0) > game.beat) { game.beat = s | 0; if (s < 20) sfx('tock'); }
  game.raf = requestAnimationFrame(clock);
}
// A new round. Focus moves with the round so keyboard and screen reader users stay in it.
function newRound(e) {
  const o = [0, 1, 2]; for (let i = 2; i; i--) { const j = Math.random() * (i + 1) | 0; [o[i], o[j]] = [o[j], o[i]]; }
  const all = ROADS.flatMap(r => r.to).filter(x => x !== game.goal);
  Object.assign(game, { state: 'play', order: o, goal: all[Math.random() * all.length | 0], pick: null, secs: 0, beat: 0 });
  sfx('start');
  drawGame(); game.t0 = performance.now(); clock();
  if (!e) return;
  signs[0].focus({ preventScroll: true, focusVisible: e.detail === 0 });
  // On short screens, bring the signs and the car into view together
  if ($('.dash').getBoundingClientRect().bottom > innerHeight) scrollTo({ top: scrollY + signs[0].getBoundingClientRect().top - 104, behavior: calm.matches ? 'auto' : 'smooth' });
}
function choose(i, e) {
  game.secs = (performance.now() - game.t0) / 1000; game.pick = i;
  game.state = ROADS[game.order[i]].to.includes(game.goal) ? 'right' : 'wrong';
  sfx(game.state); cancelAnimationFrame(game.raf); steer(); drawGame(); $('#play').focus({ preventScroll: true, focusVisible: !!e && e.detail === 0 });
  if (game.state === 'right' && !calm.matches) { const b = signs[i].getBoundingClientRect(); window.sparks?.(b.left + b.width / 2, b.top + b.height / 2); }
}
$('#play').onclick = newRound;
signs.forEach((s, i) => {
  s.onclick = e => { if (game.state === 'play') choose(i, e); else if (game.state === 'idle') newRound(e); };
  // With a mouse, the car leans towards the sign you are pointing at
  s.onpointerenter = e => { if (e.pointerType === 'mouse' && game.state === 'play' && !hold) steer((i - 1) * 26, -10, .96, (i - 1) * 4); };
  s.onpointerleave = () => { if (!hold) steer(); };
});

/* Driving the car by hand: it follows the pointer, gets smaller up the road, and lights up the sign it is heading for */
const car = $('.hero .car'); let hold = null;
function steer(x, y, size = 1, turn = 0) {
  const c = car.style;
  if (x === undefined) { c.translate = c.scale = c.rotate = ''; car.style.removeProperty('--s'); return; }
  c.translate = `${x}px ${y}px`; c.scale = size; c.rotate = `${turn}deg`; c.setProperty('--s', size);
}
function aimAt(i) {
  if (hold.aim === i) return; hold.aim = i;
  signs.forEach((s, k) => s.classList.toggle('aim', k === i));
  if (i === null) delete hero.dataset.aim; else { hero.dataset.aim = i; sfx('aim', i); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8); }
}
const centre = b => b.left + b.width / 2;
car.onpointerdown = e => {
  if (e.button || hold || (game.state !== 'idle' && game.state !== 'play')) return;
  const c = car.getBoundingClientRect(), s = signs.map(x => x.getBoundingClientRect());
  hold = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, turn: 0, aim: null, on: false, cx: centre(c), lanes: s.map(centre), up: Math.max(60, c.top - s[0].bottom + c.height * .5) };
  car.setPointerCapture(e.pointerId);
};
car.onpointermove = e => {
  if (!hold || e.pointerId !== hold.id) return;
  let x = e.clientX - hold.x, y = e.clientY - hold.y;
  if (!hold.on) { if (Math.hypot(x, y) < 6) return; hold.on = true; hero.classList.add('drag'); if (game.state === 'idle') newRound(); }
  x = Math.min(hero.clientWidth - 36, Math.max(36, hold.cx + x)) - hold.cx; y = Math.min(22, Math.max(-hold.up, y));
  hold.turn = hold.turn * .8 + Math.max(-14, Math.min(14, (e.clientX - hold.last) * 1.6)) * .2; hold.last = e.clientX;
  const far = Math.max(0, -y / hold.up), at_ = hold.cx + x;
  steer(x, y, 1 - .4 * far, hold.turn); sfx.engine(Math.min(1, far * .8 + Math.abs(hold.turn) / 40));
  clearTimeout(hold.rest); hold.rest = setTimeout(() => { if (hold) { hold.turn = 0; car.style.rotate = '0deg'; sfx.engine(0); } }, 90);   // straighten up when the hand stops
  aimAt(far < .3 ? null : hold.lanes.reduce((best, l, i) => Math.abs(l - at_) < Math.abs(hold.lanes[best] - at_) ? i : best, 0));
};
const letGo = keep => e => {
  if (!hold || e.pointerId !== hold.id) return;
  const { on, aim } = hold; aimAt(null); hold = null; hero.classList.remove('drag'); sfx.engine();
  if (keep && on && aim !== null) choose(aim); else { steer(); if (keep && !on && game.state === 'idle') newRound(); }
};
hero.ondragstart = e => e.preventDefault();   // otherwise the browser drags the road picture instead and cancels ours
car.onpointerup = letGo(true); car.onpointercancel = letGo(false);
addEventListener('resize', camera);
redraw.push(drawGame);

/* ---------- 2. drive ---------- */
const DRIVES = [
  { id: 'exit', poster: 'lane', name: ['Keluar di simpang', 'Taking an exit'], text: ['Lorong biru membawa anda ke susur keluar.', 'The blue lane leads you to your exit.'], steps: [
    [0, ['400 m', '400 m'], ['Bersedia untuk menukar lorong.', 'Get ready to change lanes.']],
    [11.5, ['200 m', '200 m'], ['Kekal di lorong kiri.', 'Stay in the left lane.']],
    [20, ['50 m', '50 m'], ['Semak papan tanda pada skrin.', 'Check the sign on screen.']],
    [24.5, ['Keluar', 'Exit'], ['Ikut laluan biru ke susur keluar.', 'Follow the blue path out.']]] },
  { id: 'lane', poster: 'wrong', warn: 1, name: ['Tersalah lorong', 'In the wrong lane'], text: ['Laluan jingga memberi amaran lebih awal.', 'An orange path gives you early warning.'], steps: [
    [0, ['130 m', '130 m'], ['Lorong ini menuju ke Cheras.', 'This lane goes to Cheras.']],
    [6, ['50 m', '50 m'], ['Masuk ke tengah apabila selamat.', 'Move to the middle when safe.']],
    [10, ['Sekarang', 'Now'], ['Anda kembali ke laluan yang betul.', 'You’re back on the right path.']]] },
  { id: 'toll', poster: 'toll', name: ['Menghampiri tol', 'Nearing a toll'], text: ['Lorong tol mengikut cara bayaran anda.', 'The toll lane matches how you pay.'], steps: [
    [0, ['500 m', '500 m'], ['Semak lorong tol lebih awal.', 'Check your toll lane early.']],
    [12, ['300 m', '300 m'], ['RFID? Ikut lorong tengah.', 'RFID? Take the centre lane.']],
    [22, ['150 m', '150 m'], ['Perlahankan kereta dan kekal di lorong.', 'Slow down and stay in lane.']],
    [31, ['Plaza tol', 'Toll plaza'], ['Ikut laluan biru ke plaza tol.', 'Follow the blue path through.']]] },
  { id: 'best', poster: 'simple', name: ['Memandu terus', 'Driving straight on'], text: ['Lorong yang lebih lancar dicadangkan.', 'The smoother lane is suggested for you.'], steps: [
    [0, ['1.5 km', '1.5 km'], ['Teruskan seperti biasa.', 'Carry on as usual.']],
    [8, ['1.4 km', '1.4 km'], ['Lorong kanan kurang sesak.', 'The right lane is clearer.']]] }
];
const rail = $('#slides'), IC = { play: 'M7 4.5v15L19.5 12z', pause: 'M8 5v14M16 5v14', on: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', off: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5' };
let cur = 0, wantPlay = !calm.matches, seen = false, loud = false;
rail.innerHTML = DRIVES.map((d, i) => `<article class="slide s-${d.id}" role="group" aria-roledescription="slide"><div class="slide-in">
  <div class="slide-txt"><h3></h3><p></p></div>
  <div class="phone"><video playsinline muted preload="none" src="video/drive-${d.id}.mp4"></video></div>
  <div class="slide-now"><p aria-live="off"></p><div class="segs">${d.steps.map((s, n) => `<button type="button" data-n="${n}"><i><u></u></i><b></b></button>`).join('')}</div></div>
  <div class="slide-btn"><button type="button" class="b-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button><button type="button" class="b-sound"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button></div>
</div></article>`).join('');
$('#dots').innerHTML = DRIVES.map((d, i) => `<button type="button" data-i="${i}"><i></i></button>`).join('');
const slides = $$('.slide'), vids = slides.map(s => $('video', s));
near(rail, () => DRIVES.forEach((d, i) => { slides[i].style.setProperty('--shot', `url(../img/app/${d.poster}.webp)`); vids[i].poster = `img/app/${d.poster}.webp`; if (!i) vids[i].preload = 'metadata'; }));
const mid = i => slides[i].offsetLeft + slides[i].offsetWidth / 2 - rail.clientWidth / 2;
let railRun = null;
const goTo = i => {
  const to = mid((i + slides.length) % slides.length);
  if (calm.matches || !window.Motion) return rail.scrollTo({ left: to, behavior: 'instant' });
  if (railRun) railRun.stop();
  rail.style.scrollSnapType = 'none';
  railRun = Motion.animate(rail.scrollLeft, to, { duration: 1.1, ease: [.45, .05, .1, 1], onUpdate: x => { rail.scrollLeft = x; }, onComplete: () => { rail.style.scrollSnapType = ''; railRun = null; } });
};
['wheel', 'touchstart', 'pointerdown'].forEach(t => rail.addEventListener(t, () => { if (railRun) { railRun.stop(); railRun = null; rail.style.scrollSnapType = ''; } }, { passive: true }));
const start = v => v.play().catch(() => {});
function mark(i) {                                 // progress segments and the line that goes with them
  const v = vids[i], st = DRIVES[i].steps, t = v.currentTime; let on = 0; st.forEach((s, n) => { if (t >= s[0] - .05) on = n; });
  $$('.segs button', slides[i]).forEach((b, n) => {
    const from = st[n][0], to = n + 1 < st.length ? st[n + 1][0] : v.duration || from + 9;
    b.style.setProperty('--f', Math.min(1, Math.max(0, (t - from) / (to - from))).toFixed(3));
    n === on ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
  });
  const line = $('.slide-now p', slides[i]), text = L(st[on][2]);
  if (line.textContent !== text) { line.textContent = text; if (!calm.matches && line.animate) line.animate([{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 800, easing: 'ease-out' }); }
}
function driveCtl() {
  slides.forEach((s, i) => {
    const v = vids[i], p = $('.b-play', s), q = $('.b-sound', s);
    $('path', p).setAttribute('d', v.paused ? IC.play : IC.pause); p.classList.toggle('is-play', v.paused); p.setAttribute('aria-label', v.paused ? L(['Main', 'Play']) : L(['Jeda', 'Pause']));
    $('path', q).setAttribute('d', loud ? IC.on : IC.off); q.setAttribute('aria-label', loud ? L(['Matikan suara', 'Turn sound off']) : L(['Hidupkan suara', 'Turn sound on']));
  });
}
function focusSlide(i) {
  cur = i;
  slides.forEach((s, n) => { s.inert = n !== i; vids[n].muted = !loud; if (n !== i) { vids[n].pause(); } });
  $$('#dots button').forEach((b, n) => n === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  $('#sPrev').disabled = i === 0; $('#sNext').disabled = i === slides.length - 1;
  if (seen && wantPlay) { if (vids[i].ended) vids[i].currentTime = 0; start(vids[i]); }
  mark(i); driveCtl();
}
let railQ = false;
function rack() {                                  // the further a slide is from the centre, the softer it gets
  railQ = false; const c = rail.scrollLeft + rail.clientWidth / 2; let best = 0, near = 9;
  slides.forEach((s, i) => {
    const d = Math.max(-1, Math.min(1, (s.offsetLeft + s.offsetWidth / 2 - c) / s.offsetWidth)), a = Math.abs(d);
    s.style.setProperty('--d', d.toFixed(3)); s.style.setProperty('--a', a.toFixed(3)); if (a < near) { near = a; best = i; }
  });
  if (best !== cur) focusSlide(best);
}
const askRack = () => { if (!railQ) { railQ = true; requestAnimationFrame(rack); } };
rail.addEventListener('scroll', askRack, { passive: true });
addEventListener('resize', () => { rail.scrollLeft = mid(cur); askRack(); });
$('#sPrev').onclick = () => goTo(Math.max(0, cur - 1)); $('#sNext').onclick = () => goTo(Math.min(slides.length - 1, cur + 1));
$('#dots').onclick = e => { const b = e.target.closest('button'); if (b) goTo(+b.dataset.i); };
rail.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); goTo(Math.min(slides.length - 1, Math.max(0, cur + (e.key === 'ArrowRight' ? 1 : -1)))); } };
let grab = null, slid = false;                     // drag with a mouse; touch and trackpads scroll natively
rail.addEventListener('pointerdown', e => { slid = false; if (e.pointerType === 'mouse' && e.button === 0) grab = { x: e.clientX, left: rail.scrollLeft, i: cur }; });
addEventListener('pointermove', e => { if (!grab) return; const dx = e.clientX - grab.x; if (!slid && Math.abs(dx) < 6) return; slid = true; rail.classList.add('drag'); rail.scrollLeft = grab.left - dx; });
addEventListener('pointerup', e => {
  if (!grab) return; const dx = e.clientX - grab.x, g = grab; grab = null; if (!slid) return;
  goTo(Math.min(slides.length - 1, Math.max(0, g.i + (dx < -60 ? 1 : dx > 60 ? -1 : 0)))); setTimeout(() => rail.classList.remove('drag'), 1200);
});
addEventListener('pointercancel', () => { grab = null; rail.classList.remove('drag'); });
rail.onclick = e => {
  if (slid) { slid = false; return; }
  const v = vids[cur], seg = e.target.closest('.segs button'), r = slides[cur].getBoundingClientRect();
  if (seg) { const go = () => { v.currentTime = DRIVES[cur].steps[+seg.dataset.n][0]; mark(cur); if (wantPlay) start(v); }; v.readyState ? go() : (v.addEventListener('loadedmetadata', go, { once: true }), v.load()); }
  else if (e.target.closest('.b-play')) { wantPlay = v.paused; if (v.ended) v.currentTime = 0; v.paused ? start(v) : v.pause(); }
  else if (e.target.closest('.b-sound')) { loud = !loud; v.muted = !loud; if (loud) { wantPlay = true; start(v); } driveCtl(); }
  else if (e.detail && e.clientX < r.left) goTo(Math.max(0, cur - 1));
  else if (e.detail && e.clientX > r.right) goTo(Math.min(slides.length - 1, cur + 1));
};
vids.forEach((v, i) => {
  v.addEventListener('timeupdate', () => mark(i)); v.addEventListener('loadedmetadata', () => mark(i)); ['play', 'pause'].forEach(n => v.addEventListener(n, driveCtl));
  v.addEventListener('ended', () => { if (i === cur && wantPlay && seen) goTo(i + 1); });
});
new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen ? wantPlay && start(vids[cur]) : vids[cur].pause(); }, { threshold: .4 }).observe(rail);
redraw.push(() => {
  slides.forEach((s, i) => {
    const d = DRIVES[i]; s.setAttribute('aria-label', `${L(d.name)}, ${i + 1} / ${slides.length}`); vids[i].setAttribute('aria-label', L(d.name));
    $('h3', s).textContent = L(d.name); $('.slide-txt p', s).textContent = L(d.text); $$('.segs b', s).forEach((b, n) => b.textContent = L(d.steps[n][1])); mark(i);
  });
  $$('#dots button').forEach((b, i) => b.setAttribute('aria-label', L(DRIVES[i].name)));
  $('#sPrev').setAttribute('aria-label', L(['Sebelumnya', 'Previous'])); $('#sNext').setAttribute('aria-label', L(['Seterusnya', 'Next']));
  focusSlide(cur); rack();
});

/* ---------- 3. planner (sample trip) ---------- */
const ROUTES = [
  { road: 'LDP', km: 55, mins: 72, toll: 9.6, water: 32, at: 18, path: 'M70 250H190V150H330V92H560' },
  { road: 'MEX', km: 63, mins: 85, toll: 2.2, water: 10, at: 21, path: 'M70 250H270V196H430V92H560' },
  { road: 'MRR2', km: 76, mins: 105, toll: 0, water: 0, at: 0, path: 'M70 250V292H510V160H560V92' }
];
const VEH = [{ i: 'motorbike', n: ['Motosikal', 'Motorcycle'], max: 8, free: 1 }, { i: 'car', n: ['Kereta', 'Car'], max: 15 }, { i: 'van', n: ['SUV / MPV', 'SUV / MPV'], max: 25 }, { i: 'truck', n: ['Pikap', 'Pickup'], max: 40 }];
const PREF = [{ i: 'gauge', n: ['Cepat', 'Fast'], o: [0, 1, 2] }, { i: 'less-toll', n: ['Kurang tol', 'Less toll'], o: [1, 2, 0] }, { i: 'ban', n: ['Tanpa tol', 'No toll'], o: [2, 1, 0] }];
const PRAY = [['Subuh', 355], ['Zohor', 793], ['Asar', 996], ['Maghrib', 1149], ['Isyak', 1224]];
const plan = { v: 1, p: 0, leave: 1110, trips: 44, rain: false };
const hm = m => m < 60 ? L(['{0} minit', '{0} min'], m) : m % 60 ? L(['{0} jam {1} minit', '{0} h {1} min'], m / 60 | 0, m % 60) : L(['{0} jam', '{0} h'], m / 60 | 0);
const DAY = [['pagi', 'AM|morning'], ['tengah hari', 'PM|noon'], ['petang', 'PM|afternoon'], ['malam', 'PM|night']];
const at = m => { m = (m + 1440) % 1440; const h = m / 60 | 0; return L(['{0}.{1} {2}', '{0}:{1} {2}'], h % 12 || 12, String(m % 60).padStart(2, '0'), L(DAY[h < 12 ? 0 : h < 14 ? 1 : h < 19 ? 2 : 3])); };
const rm = x => 'RM' + x.toFixed(2);
const I = { why: 'check', moon: 'moon', rain: 'umbrella', stop: 'square-parking', coin: 'coins' };
const fact = (i, t) => `<li>${ico(I[i])}<span>${t}</span></li>`;
function solve() {
  const v = VEH[plan.v], toll = r => v.free ? 0 : r.toll, wet = r => plan.rain && r.water > v.max;
  const order = v.free ? PREF[0].o : PREF[plan.p].o, best = ROUTES[order.find(i => !wet(ROUTES[i]))], want = ROUTES[order[0]];
  const why = best !== want ? L(['{0} dielakkan kerana paras air {1} cm.', '{0} avoided because of {1} cm of water.'], want.road, want.water)
    : best === ROUTES[0] ? L(['Laluan paling cepat untuk anda.', 'The fastest route for you.'])
    : best === ROUTES[1] ? L(['Tol lebih rendah, masa yang munasabah.', 'A lower toll and a reasonable time.']) : L(['Tiada tol di laluan ini.', 'No tolls on this route.']);
  const pr = PRAY.filter(p => p[1] >= plan.leave && p[1] <= plan.leave + best.mins).map(p => ({ name: p[0], t: p[1], km: Math.max(1, Math.round(best.km * (p[1] - plan.leave) / best.mins)) }));
  // monthly trade-off against the fastest route, or the cheapest one if this is the fastest
  const other = best === ROUTES[0] ? ROUTES.filter(r => !wet(r)).sort((a, b) => toll(a) - toll(b) || a.mins - b.mins)[0] : ROUTES[0];
  const money = Math.abs(toll(best) - toll(other)) * plan.trips, hours = Math.abs(best.mins - other.mins) * plan.trips / 60, h = hours.toFixed(1).replace('.0', '');
  let month = '';
  if (v.free) month = L(['Tiada tol untuk motosikal.', 'No toll for motorcycles.']);
  else if (other !== best && money) month = best === ROUTES[0]
    ? L(['{0} menjimatkan {1} sebulan, tetapi masa bertambah {2} jam.', '{0} saves {1} a month but adds {2} hours.'], other.road, rm(money), h)
    : L(['Menjimatkan {0} sebulan, tetapi masa bertambah {1} jam.', 'Saves {0} a month but adds {1} hours.'], rm(money), h);
  return { v, toll, wet, best, why, pr, month };
}
function planText() {
  const { best, toll, why, pr, month } = solve();
  return [L(['Rancangan TuJu ke One Utama', 'TuJu plan to One Utama']), `${best.road}: ${hm(best.mins)}, ${best.km} km, ${toll(best) ? rm(toll(best)) : L(['tanpa tol', 'no toll'])}`,
    L(['Bertolak {0}, tiba {1}', 'Leave {0}, arrive {1}'], at(plan.leave), at(plan.leave + best.mins)), why, ...pr.map(p => L(['{0} {1}, sekitar km {2}', '{0} {1}, around km {2}'], p.name, at(p.t), p.km)), month,
    L(['(Angka ialah ilustrasi)', '(Illustrative figures)'])].filter(Boolean).join('\n');
}
function drawPlan() {
  const { v, toll, wet, best, why, pr, month } = solve(), rows = [...ROUTES].sort((a, b) => (a === best) - (b === best));
  $('#oLeave').textContent = at(plan.leave); $('#oTrips').textContent = plan.trips;
  const facts = [fact('why', why)];
  if (pr.length) pr.forEach(p => facts.push(fact('moon', L(['{0} {1}, sekitar km\u00a0{2}.', '{0} {1}, around km\u00a0{2}.'], p.name, at(p.t), p.km))));
  else facts.push(fact('moon', L(['Tiada waktu solat dalam perjalanan.', 'No prayer time on this drive.'])));
  if (plan.rain && v.free) facts.push(fact('rain', L(['Berteduh di hentian yang bertanda.', 'Wait out the rain at a marked stop.'])));
  facts.push(fact('stop', L(['R&R USJ ada 42 petak kosong.', 'R&R USJ has 42 free spaces.'])));
  if (month) facts.push(fact('coin', month));
  $('#planOut').innerHTML = `
  <svg class="map" viewBox="0 14 640 292" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${L(['Peta laluan, {0} dipilih', 'Route map, {0} selected'], best.road)}">
    <g class="st"><path d="M0 48H640M0 120H640M0 224H640M130 0V340M240 0V340M390 0V340M480 0V340M600 0V340"/></g><path d="M-10 320C120 300 180 330 300 322S520 250 650 270" fill="none" stroke="#b4d8f5" stroke-width="26"/>
    ${rows.map(r => `<path class="rt${r === best ? ' on' : ''}${wet(r) ? ' bad' : ''}" d="${r.path}"/>`).join('')}
    <circle cx="70" cy="250" r="13" fill="#fff" stroke="#0862cf" stroke-width="7"/><path d="M560 98c-22-26-25-34-25-44a25 25 0 0 1 50 0c0 10-3 18-25 44z" fill="#0d2c54"/><circle cx="560" cy="54" r="9" fill="#fff"/>
    <text x="70" y="222" text-anchor="middle">${L(['Anda', 'You'])}</text><text x="528" y="46" text-anchor="end">One Utama</text></svg>
  <div class="pbody"><div class="pick"><div><h3>${L(['Ikut {0}', 'Take the {0}'], best.road)}</h3><p>${best.km} km, ${toll(best) ? L(['tol {0}', '{0} toll'], rm(toll(best))) : L(['tanpa tol', 'no toll'])}</p></div>
    <div class="big">${hm(best.mins)}<small>${L(['tiba {0}', 'arrive {0}'], at(plan.leave + best.mins))}</small></div></div>
  <ul class="opts">${ROUTES.map(r => `<li><b>${r.road}</b><span>${hm(r.mins)}</span><span>${toll(r) ? rm(toll(r)) : L(['Tanpa tol', 'No toll'])}</span><span class="${r === best ? 'on' : wet(r) ? 'no' : ''}">${r === best ? L(['Dicadangkan', 'Suggested']) : wet(r) ? L(['Air {0} cm', '{0} cm deep'], r.water) : plan.rain && !r.water ? L(['Tiada air', 'No water']) : ''}</span></li>`).join('')}</ul>
  <ul class="facts">${facts.join('')}</ul>
  <div class="pact"><button class="btn small" type="button" id="pCopy">${ico('copy')}${L(['Salin', 'Copy'])}</button><a class="btn small line" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(planText())}"><svg class="wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>WhatsApp</a></div>
  <p class="sample">${L(['Angka ialah ilustrasi. Semak keadaan jalan sebelum bertolak.', 'Figures are illustrative. Check road conditions before you leave.'])}</p></div>`;
  $('#planOut').dataset.road = best.road; if (window.drawRoute) drawRoute(best.road);
  $('#pCopy').onclick = () => copy(planText(), L(['Rancangan disalin', 'Plan copied']));
}
const radios = (box, name, list, key) => { $(box).innerHTML = list.map((x, i) => `<label><input type="radio" name="${name}" value="${i}"${plan[key] === i ? ' checked' : ''}><span>${ico(x.i)}${L(x.n)}</span></label>`).join(''); };
const fillRange = r => r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%');
$('#planForm').onsubmit = e => e.preventDefault();
$('#planForm').oninput = e => {
  const t = e.target;
  if (t.name === 'veh') plan.v = +t.value; if (t.name === 'pref') plan.p = +t.value;
  if (t.id === 'fLeave') plan.leave = +t.value; if (t.id === 'fTrips') plan.trips = +t.value; if (t.id === 'fRain') plan.rain = t.checked;
  if (t.type === 'range') fillRange(t); drawPlan();
};
redraw.push(() => { radios('#fVeh', 'veh', VEH, 'v'); radios('#fPref', 'pref', PREF, 'p'); $('#fLeave').value = plan.leave; $('#fTrips').value = plan.trips; $('#fRain').checked = plan.rain; $$('.range input').forEach(fillRange); drawPlan(); });

/* ---------- 4. features ---------- */
const WHEN = [['Laluan', 'Routes', 'route'], ['Lorong', 'Lanes', 'split'], ['Keselamatan', 'Safety', 'shield-check'], ['Hentian', 'Stops', 'square-parking'], ['Tanpa memandu', 'Not driving', 'car-taxi-front'], ['Peribadi', 'Personal', 'user-round']];
const BETA = ['Beta', 'Beta'], SOON = ['Akan datang', 'Soon'], WHEN5 = ['28 Dis', '28 Dec'];
const TRY = OUT ? BETA : WHEN5, NEW = OUT ? ['Baharu', 'New'] : WHEN5;      // version 0.5: the date first, then what it is
const FEATS = [   // category, screen, name, one line, badge, icon
  [0, 'toll', ['Lorong tol', 'Toll lanes'], ['Lorong dipilih mengikut cara bayaran anda.', 'The lane matches the way you pay.'], 0, 'ticket'],
  [0, 'routes', ['Bandingkan laluan', 'Compare routes'], ['Masa, jarak dan tol bagi tiga laluan.', 'Time, distance and toll for three routes.'], 0, 'route'],
  [0, 'flood', ['Elakkan banjir', 'Flood-safe routes'], ['Laluan yang sesuai dengan kenderaan anda.', 'Routes that suit the vehicle you drive.'], 0, 'waves'],
  [0, 'event', ['Penutupan jalan', 'Road closures'], ['Lihat jalan yang ditutup dan laluan alternatif.', 'See closed roads and the way around.'], 0, 'traffic-cone'],
  [0, 'cameras', ['Kamera dan CCTV', 'Cameras and CCTV'], ['Semak kamera AES dan keadaan trafik.', 'Check AES cameras and live traffic views.'], 0, 'cctv'],
  [0, 'plan', ['Rancang perjalanan', 'Plan your trip'], ['Pilih tarikh dan waktu, sehala atau pergi balik.', 'Pick a date and time, one way or round trip.'], TRY, 'calendar-days'],
  [0, 'aitrip', ['Perancang AI', 'AI trip planner'], ['Tulis satu ayat dan dapatkan rancangan penuh.', 'Write one sentence and get a full plan.'], TRY, 'sparkles'],
  [1, 'lane', ['Panduan lorong 3D', '3D lane guidance'], ['Lorong anda bertanda biru dari jarak 600 meter.', 'Your lane turns blue from 600 metres.'], 0, 'split'],
  [1, 'signs', ['Papan tanda sebenar', 'Real road signs'], ['Papan tanda lebuh raya muncul pada skrin.', 'The highway sign appears on your screen.'], 0, 'signpost'],
  [1, 'wrong', ['Amaran salah lorong', 'Wrong-lane alert'], ['Laluan bertukar jingga sebagai amaran.', 'The path turns orange to warn you.'], 0, 'triangle-alert'],
  [1, 'level', ['Jalan bertingkat', 'Stacked roads'], ['Pilih jejambat atau jalan di bawahnya.', 'Choose the flyover or the road below.'], 0, 'layers-2'],
  [1, 'simple', ['Mod Ringkas', 'Simple Mode'], ['Hanya maklumat penting pada skrin.', 'Only the essentials stay on screen.'], 0, 'feather'],
  [1, 'island', ['Dynamic Island', 'Dynamic Island'], ['Arah seterusnya kekal kelihatan di luar aplikasi.', 'The next turn stays in view outside the app.'], TRY, 'smartphone'],
  [2, 'alerts', ['Amaran di hadapan', 'Alerts ahead'], ['Bonggol, haiwan, kemalangan dan kamera.', 'Speed bumps, animals, accidents and cameras.'], 0, 'bell-ring'],
  [2, 'report', ['Laporkan kejadian', 'Report an incident'], ['Sembilan butang besar, satu ketikan sahaja.', 'Nine big buttons, just one tap.'], 0, 'megaphone'],
  [2, 'shelter', ['Tempat berteduh', 'Rain shelter'], ['Hentian motosikal sebelum kawasan hujan.', 'Motorcycle stops before the rain starts.'], 0, 'umbrella'],
  [2, 'share-eta', ['Kongsi masa tiba', 'Share your ETA'], ['Beritahu keluarga waktu anda dijangka tiba.', 'Let your family know when you should arrive.'], NEW, 'share-2'],
  [2, 'assist', ['Bantuan kereta rosak', 'Breakdown assist'], ['Cari peronda lebuh raya yang terdekat.', 'Find the nearest highway patrol.'], SOON, 'wrench'],
  [3, 'stops', ['Parkir R&R', 'R&R parking'], ['Semak petak kosong sebelum anda singgah.', 'Check free spaces before you pull in.'], 0, 'square-parking'],
  [3, 'rnr', ['Kemudahan R&R', 'R&R facilities'], ['Surau, tandas, makanan dan minyak.', 'Surau, toilets, food and fuel.'], 0, 'utensils'],
  [3, 'finder', ['R&R ikut keperluan', 'R&R by your needs'], ['Pilihan halal, jenama kegemaran, minyak dan EV.', 'Halal options, favourite brands, fuel and EV.'], TRY, 'signpost'],
  [3, 'ev', ['Pengecasan EV', 'EV charging'], ['Bandingkan harga DC, AC dan anggaran kos.', 'Compare DC, AC and estimated cost.'], 0, 'plug-zap'],
  [3, 'prayer', ['Waktu solat', 'Prayer times'], ['Rancang hentian untuk solat dan berbuka puasa.', 'Plan your stop for prayer and iftar.'], 0, 'moon'],
  [3, 'parking', ['Lokasi parkir', 'Saved parking'], ['Simpan aras dan nombor petak kereta.', 'Save your level and bay number.'], 0, 'map-pin'],
  [3, 'explore', ['Teroka tempat', 'Explore places'], ['Tempat makan, tarikan dan penginapan.', 'Places to eat, see and stay.'], 0, 'compass'],
  [4, 'rides', ['Tambang e-hailing', 'E-hailing fares'], ['Bandingkan anggaran sebelum menempah.', 'Compare estimates before you book.'], 0, 'car-taxi-front'],
  [4, 'driver', ['Jejak pemandu', 'Track your driver'], ['Lihat lokasi dan hantar mesej.', 'See where they are and message them.'], 0, 'message-circle'],
  [4, 'mrt', ['MRT berdekatan', 'MRT near you'], ['Tren seterusnya dan parkir di stesen.', 'Next trains and station parking.'], BETA, 'train-front'],
  [5, 'rewards', ['TuJu Rewards', 'TuJu Rewards'], ['Kumpul mata dan tebus ganjaran.', 'Collect points and redeem rewards.'], 0, 'gift'],
  [5, 'contributions', ['Sumbangan pemandu', 'Contributions'], ['Ganjaran dan kedudukan harian serta mingguan.', 'Daily and weekly rewards and ranking.'], TRY, 'chart-no-axes-column'],
  [5, 'voice', ['Panduan suara', 'Voice guidance'], ['Pilih Bahasa Melayu, Inggeris atau Cina.', 'Choose Malay, English or Chinese.'], 0, 'audio-lines'],
  [5, 'night', ['Siang dan malam', 'Day and night'], ['Tukar paparan dan gaya peta.', 'Change the look and the map style.'], 0, 'sun-moon'],
  [5, 'vehicle', ['Ikon kenderaan', 'Vehicle icon'], ['Pilih kereta dan warna yang anda suka.', 'Choose the car and colour you like.'], TRY, 'car'],
  [5, 'places', ['Sejarah lokasi', 'Location history'], ['Lihat, jeda atau padam bila-bila masa.', 'View, pause or delete it any time.'], 0, 'history'],
  [5, 'feedback', ['Maklum balas', 'Feedback'], ['Hantar cadangan, gambar atau video.', 'Send ideas, photos or videos.'], 0, 'star'],
  [5, 'appthemes', ['Tema aplikasi', 'App themes'], ['Langit yang sama dengan laman web ini.', 'The same skies as this website.'], NEW, 'palette']
];
let fWhen = 0, fSel = 0, chipsLang = ''; const narrow = matchMedia('(max-width: 860px)'), fview = $('#fview'), board = $('.board');
function drawFeats() {
  board.append(fview);                       // keep it out of the list while the list is rebuilt
  const sameLang = chipsLang === lang; chipsLang = lang;
  if (sameLang) $$('#chips button').forEach((b, i) => b.setAttribute('aria-pressed', i === fWhen));
  else $('#chips').innerHTML = WHEN.map((w, i) => `<button type="button" data-i="${i}" aria-pressed="${i === fWhen}">${ico(w[2])}${L([w[0], w[1]])}</button>`).join('');
  const list = FEATS.map((f, i) => [f, i]).filter(([f]) => f[0] === fWhen);
  if (!list.some(([, i]) => i === fSel)) fSel = list[0][1];
  $('#flist').innerHTML = list.map(([f, i], k) => `<li style="--i:${k}"><button type="button" data-i="${i}" aria-pressed="${i === fSel}">${ico(f[5])}<span>${L(f[2])}</span>${f[4] ? `<em>${L(f[4])}</em>` : ''}</button><div class="fold"><div><p>${L(f[3])}</p></div></div></li>`).join('');
  $('#flist').classList.toggle('swap', sameLang && !calm.matches);
  showFeat();
}
function showFeat() {
  const f = FEATS[fSel];
  $$('#flist button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === fSel));
  $('#fImg').src = `img/app/${f[1]}.webp`; $('#fImg').alt = L(['Skrin TuJu: {0}', 'TuJu screen: {0}'], L(f[2]));
  if (narrow.matches) $(`#flist [data-i="${fSel}"]`).parentElement.append(fview); else board.append(fview);
}
$('#chips').onclick = e => { const b = e.target.closest('button'); if (b) { fWhen = +b.dataset.i; fSel = -1; drawFeats(); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } };
$('#flist').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; fSel = +b.dataset.i;
  const y = b.getBoundingClientRect().top; showFeat(); scrollBy({ top: b.getBoundingClientRect().top - y, behavior: 'instant' });   // the tapped row stays put
};
narrow.addEventListener('change', showFeat);
redraw.push(drawFeats);

/* ---------- 5. rewards ---------- */
const GIFTS = [
  { id: 'BTL', h: 96, at: 'low', n: ['Botol air TuJu', 'TuJu water bottle'], c: 3500 }, { id: 'TOT', h: 88, n: ['Beg tote TuJu', 'TuJu tote bag'], c: 2000 }, { id: 'BDG', h: 72, n: ['Lencana TuJu', 'TuJu badge'], c: 300 }, { id: 'LYD', h: 92, at: 'top', n: ['Lanyard TuJu', 'TuJu lanyard'], c: 800 }, { id: 'PLN', h: 82, n: ['Perancang 2027', '2027 planner'], c: 2500 },
  { b: 'ZUS', w: 68, brand: 'ZUS Coffee', n: ['Latte', 'Latte'], c: 200 },
  { b: 'TEA', w: 127, brand: 'Tealive', n: ['Teh susu', 'Milk tea'], c: 600 },
  { b: 'SBX', w: 67, brand: 'Starbucks', n: ['Grande', 'Grande'], c: 1200 },
  { b: 'MCD', w: 65, brand: 'McDonald’s', n: ['Big Mac', 'Big Mac'], c: 1500 },
  { b: 'KFC', w: 70, brand: 'KFC', n: ['Kombo', 'Combo'], c: 1600 },
  { b: 'FMT', w: 132, brand: 'FamilyMart', n: ['RM10', 'RM10'], c: 1000 },
  { b: 'PET', w: 69, brand: 'PETRONAS', n: ['RM20', 'RM20'], c: 2000 },
  { b: 'SHL', w: 68, brand: 'Shell', n: ['RM20', 'RM20'], c: 2000 },
  { b: 'TNG', w: 86, brand: 'Touch ’n Go', n: ['RM15', 'RM15'], c: 1500 },
  { b: 'GRB', w: 101, brand: 'Grab', n: ['RM10', 'RM10'], c: 1000 },
  { b: 'WTS', w: 129, brand: 'Watsons', n: ['RM20', 'RM20'], c: 2000 },
  { b: 'UNQ', w: 55, brand: 'UNIQLO', n: ['RM50', 'RM50'], c: 5000 },
];
let gift = GIFTS.findIndex(g => g.b === 'PET');
const pts = g => L(['{0} mata', '{0} points'], nf(g.c));
const gb = (g, i) => g.id ? `<button class="rw-item" type="button" data-i="${i}" aria-label="${L(g.n)}, ${pts(g)}"><img src="img/gifts/${g.id}.webp" alt="" loading="lazy"${g.id === 'BDG' ? ' style="--s:.72"' : ''}></button>`
  : `<button class="rw-logo" type="button" data-i="${i}" aria-label="${g.brand}, ${L(g.n)}, ${pts(g)}"><img src="img/brands/${g.b}.webp" alt="" style="--w:${g.w}px"></button>`;
const showTab = k => {
  $$('#rwTabs button').forEach((b, i) => b.setAttribute('aria-pressed', i === k));
  $('#brands').inert = k !== 0; $('#merch').inert = k !== 1;
};
function drawCalc() {
  const g = GIFTS[gift], t = +$('#fWeek').value, km = +$('#fKm').value, per = t * km, w = Math.ceil(g.c / per);
  $('#oWeek').textContent = t; $('#oKm').textContent = `${km} km`; $('#cName').textContent = g.brand ? `${g.brand}, ${L(g.n)}` : L(g.n);
  const wk = L(['{0} minggu', w > 1 ? '{0} weeks' : '{0} week'], w); window.rollNumber ? rollNumber($('#cWeeks'), wk) : $('#cWeeks').textContent = wk;
  $('#cMath').textContent = L(['{0}, {1} seminggu', '{0}, {1} a week'], pts(g), nf(per));
  $$('#gifts button, #brands button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === gift));
  if (g.id) $$('#show img').forEach(m => m.classList.toggle('on', +m.dataset.k === gift));
}
$('.rw-stage').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { gift = +b.dataset.i; drawCalc(); if ($('.rw-out').getBoundingClientRect().bottom < 90) toast(`${$('#cName').textContent}: ${$('#cWeeks').dataset.to || $('#cWeeks').textContent}`); } };
$('#rwTabs').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const k = +b.dataset.tab; showTab(k); gift = GIFTS.findIndex(g => k ? g.id === 'TOT' : g.b === 'PET'); drawCalc(); slidePill($(k ? '#gifts' : '#brands'));
};

/* the tier line */
const TIERS = [
  { n: 'Explorer', xp: 0, c: '#0862cf', p: [['coins', 'Mata bagi setiap perjalanan', 'Points for every trip'], ['megaphone', 'Mata bagi laporan R&R', 'Points for R&R updates'], ['ticket', 'Tebus baucar dan barangan', 'Redeem vouchers and gifts']] },
  { n: 'Navigator', xp: 2000, c: '#6543ac', need: [100, 20], p: [['clock', 'Akses awal kepada ganjaran', 'Early access to rewards'], ['coins', 'Kempen mata bonus', 'Bonus point campaigns'], ['check', 'Semua manfaat Explorer', 'Every Explorer perk']] },
  { n: 'Trailblazer', xp: 5000, c: '#895019', need: [500, 50], p: [['gift', 'Ganjaran eksklusif', 'Exclusive rewards'], ['star', 'Keutamaan untuk menebus', 'First chance to redeem'], ['check', 'Semua manfaat Navigator', 'Every Navigator perk']] }
];
const xpIn = $('#fXp'), tierBox = $('#tier'); let tierNow = -1, xpRun = null;
function drawTier() {
  const xp = Math.round(+xpIn.value), k = TIERS.findLastIndex(t => xp >= t.xp), t = TIERS[k], next = TIERS[k + 1];
  tierBox.style.setProperty('--p', xp / 5000);
  xpIn.setAttribute('aria-valuetext', `${nf(xp)} XP, ${t.n}`);
  $('#tLeft').textContent = next ? L(['{0} XP lagi ke {1}', '{0} XP to {1}'], nf(next.xp - xp), next.n) : L(['Tahap tertinggi', 'Top tier']);
  if (k === tierNow) return;
  const first = tierNow < 0; if (!first) sfx(k > tierNow ? 'level' : 'close'); tierNow = k; tierBox.style.setProperty('--c', t.c);
  $('#tName').textContent = t.n;
  $$('#tStops button').forEach((b, i) => b.setAttribute('aria-pressed', i === k));
  $('#tPerks').innerHTML = t.p.map(p => `<li>${ico(p[0])}<span>${L([p[1], p[2]])}</span></li>`).join('');
  const w = (next || t), n = w.need;
  $('#tNeed').textContent = L(['{0} juga memerlukan {1} sumbangan dan {2} penebusan.', '{0} also needs {1} contributions and {2} redemptions.'], w.n, n[0], n[1]);
  if (!first && !calm.matches) [...$$('#tPerks li'), $('#tName')].forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: (i % 3) * 90, easing: 'cubic-bezier(.4,.05,.12,1)', fill: 'backwards' }));
}
function xpTo(v) {
  if (xpRun) xpRun.stop();
  if (calm.matches || !window.Motion) { xpIn.value = v; drawTier(); return; }
  xpIn.step = 'any';
  xpRun = Motion.animate(+xpIn.value, v, { duration: 1.5, ease: [.45, .05, .1, 1], onUpdate: x => { xpIn.value = x; drawTier(); }, onComplete: () => { xpIn.step = 50; } });
}
xpIn.oninput = () => { if (xpRun) { xpRun.stop(); xpRun = null; } xpIn.step = 50; drawTier(); };
$('#tStops').onclick = e => { const b = e.target.closest('button'); if (b) xpTo(+b.dataset.xp); };
if (!calm.matches && window.Motion) { xpIn.value = 0; new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); xpTo(1200); } }, { threshold: .4 }).observe(tierBox); }
redraw.push(() => { tierNow = -1; drawTier(); });
$('#fWeek').oninput = $('#fKm').oninput = e => { fillRange(e.target); drawCalc(); };
$('#show').innerHTML = GIFTS.map((g, i) => g.id ? `<img class="${g.at || ''}" data-k="${i}" src="img/gifts/${g.id}.webp" alt="" loading="lazy" style="--h:${g.h}%">` : '').join('');
redraw.push(() => { $('#gifts').innerHTML = GIFTS.map((g, i) => g.id ? gb(g, i) : '').join(''); $('#brands').innerHTML = GIFTS.map((g, i) => g.id ? '' : gb(g, i)).join(''); drawCalc(); });

/* ---------- 6. film: plays by itself, muted, while it is on screen ---------- */
const film = $('#film'), filmSnd = $('#filmSnd'); let reel = 'film', filmNear = false, filmSeen = false, filmStop = calm.matches;
const filmPlay = () => { if (filmSeen && !filmStop) film.play().catch(() => {}); };
function loadFilm() {
  const k = `${reel}-${lang}`, voice = CAPTIONS[k] ? k : `${reel}-en`;   // a language without its own film gets the English one
  film.pause(); if (filmNear) film.poster = `img/${reel}.webp`; film.src = `video/${voice}.mp4`;
  [...film.textTracks].forEach(t => t.mode = 'disabled');
  let t = [...film.textTracks].find(t => t.label === k);          // captions are added from data so they also work from a folder
  if (!t) { t = film.addTextTrack('captions', k, LANGS[lang].tag); CAPTIONS[voice].forEach(c => t.addCue(new VTTCue(...c))); }
  t.mode = 'showing';
  $$('[data-film]').forEach(b => b.setAttribute('aria-pressed', b.dataset.film === reel));
  filmSnd.innerHTML = ico('volume-2') + L(['Hidupkan suara', 'Turn on sound']); filmPlay();
}
$$('[data-film]').forEach(b => b.onclick = () => { reel = b.dataset.film; filmStop = false; loadFilm(); });
filmSnd.onclick = () => { film.muted = false; film.currentTime = 0; filmStop = false; film.play().catch(() => {}); };
film.addEventListener('volumechange', () => { filmSnd.hidden = !film.muted; });
film.addEventListener('click', () => { filmStop = !film.paused; });   // pressing pause means stay paused
new IntersectionObserver(([e]) => { if (!e.isIntersecting && filmSeen) filmStop = film.paused; filmSeen = e.isIntersecting; filmSeen ? filmPlay() : film.pause(); }, { threshold: .35 }).observe(film);
near(film, () => { filmNear = true; film.poster = `img/${reel}.webp`; });
redraw.push(loadFilm);

/* ---------- links that open a slide or a feature category ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-slide],[data-cat]'); if (!a) return;
  if (a.dataset.slide) goTo(+a.dataset.slide); else { fWhen = +a.dataset.cat; fSel = -1; drawFeats(); }
});

/* ---------- end ---------- */
/* ---------- the highlight slides to the choice you make ---------- */
const pills = ['.lang-list', '#chips', '.kempen .film-tabs', '#fVeh', '#fPref', '#rwTabs', '#brands', '#gifts'].map(q => $(q));
const slidePills = () => pills.forEach(slidePill);
pills.forEach(b => { ['click', 'change'].forEach(t => b.addEventListener(t, () => requestAnimationFrame(() => slidePill(b)))); new ResizeObserver(() => slidePill(b)).observe(b); });
document.addEventListener('click', e => { if (e.target.closest('[data-cat]')) slidePills(); });
document.fonts.ready.then(slidePills); redraw.push(slidePills);

/* ---------- questions open and close smoothly, one at a time ---------- */
$$('.faq details').forEach(d => {
  const fold = open => {
    const from = d.offsetHeight; d.classList.toggle('shut', !open); if (open) d.open = true;
    if (d.run) d.run.cancel();
    const to = open ? d.scrollHeight : $('summary', d).offsetHeight + 1;
    d.run = d.animate({ height: [from + 'px', to + 'px'] }, { duration: 800, easing: 'cubic-bezier(.45,.05,.1,1)' });
    $('p', d).animate({ opacity: open ? [0, 1] : [1, 0] }, { duration: open ? 800 : 450, fill: 'none' });
    d.run.onfinish = () => { d.run = null; if (!open) { d.open = false; d.classList.remove('shut'); } };
  };
  d.fold = fold;
  $('summary', d).addEventListener('click', e => {
    if (calm.matches) return; e.preventDefault();
    const open = !d.open || d.classList.contains('shut');
    if (open) $$('.faq details[open]:not(.shut)').forEach(o => o !== d && o.fold(false));
    fold(open);
  });
});

setLang(lang); onScroll();
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('go')));   // no transitions while the page first draws
