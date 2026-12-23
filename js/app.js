'use strict';
/* Fill these in to show contact buttons in the Status section. Empty ones stay hidden. */
const SITE = {
  instagram: '',   // e.g. 'https://instagram.com/…'
  feedback: '',    // e.g. a Google Form link
  email: ''
};

/* ---------- language ---------- */
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
let lang = 'ms';
try { lang = localStorage.getItem('tuju-lang') || 'ms'; } catch {}
const L = p => p[lang === 'en' ? 1 : 0];                       // p = [Malay, English]
$$('[data-en]').forEach(e => e._ms = e.innerHTML);
const redraw = [];
function setLang(l) {
  lang = l; document.documentElement.lang = l;
  try { localStorage.setItem('tuju-lang', l); } catch {}
  $$('[data-en]').forEach(e => e.innerHTML = l === 'en' ? e.dataset.en : e._ms);
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
  document.title = L(['TuJu: teman perjalanan anda', 'TuJu: your companion on the road']);
  redraw.forEach(f => f());
}
$$('[data-lang]').forEach(b => b.onclick = () => setLang(b.dataset.lang));

const nf = n => n.toLocaleString('en-MY');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let toastT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
async function copy(t, done) {
  try { await navigator.clipboard.writeText(t); }
  catch {
    const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = 0; document.body.append(a); a.select();
    const ok = document.execCommand('copy'); a.remove();
    if (!ok) return toast(L(['Tidak dapat disalin. Cuba lagi.', 'Couldn’t copy. Try again.']));
  }
  toast(done);
}

/* ---------- nav ---------- */
const menu = $('#menu'), menuBtn = $('.menu-btn');
const openMenu = on => { menu.classList.toggle('open', on); menuBtn.setAttribute('aria-expanded', on); };
menuBtn.onclick = () => openMenu(!menu.classList.contains('open'));
menu.onclick = e => { if (e.target.closest('a')) openMenu(false); };
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { openMenu(false); menuBtn.focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.nav')) openMenu(false); });
const links = $$('#menu a'), secs = links.map(a => $(a.getAttribute('href')));
let tick = 0;
function onScroll() {
  tick = 0;
  let cur = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = i; });
  links.forEach((a, i) => i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  const a = links[cur]; menu.classList.toggle('has', !!a);
  if (a) { menu.style.setProperty('--gx', a.offsetLeft + 'px'); menu.style.setProperty('--gw', a.offsetWidth + 'px'); }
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
    s.disabled = state !== 'play';
    $('.tag', s).textContent = live ? L(r.tag) : '';
    $('.face', s).innerHTML = arrow(i) + (live ? `<span>${r.to.join('<br>')}</span>` : '');
    s.setAttribute('aria-label', live ? r.to.join(', ') : L([['Kiri', 'Tengah', 'Kanan'], ['Left', 'Middle', 'Right']])[i]);
    s.classList.toggle('right', (state === 'right' || state === 'wrong') && hit);
    s.classList.toggle('miss', (state === 'right' || state === 'wrong') && !hit);
  });
  const m = Math.round(secs * 25), s = secs.toFixed(1), T = $('#dashTitle'), S = $('#dashSub');
  const metres = L([`Pada kelajuan 90 km/j, kereta anda sudah bergerak ${nf(m)} meter.`, `At 90 km/h, your car has already travelled ${nf(m)} metres.`]);
  if (state === 'idle') { T.textContent = L(['Sepantas mana anda membaca papan tanda?', 'How fast can you read a road sign?']); S.textContent = L(['Satu destinasi, tiga lorong. Masa dikira sebaik anda tekan Mula.', 'One destination, three lanes. The clock starts when you press Start.']); }
  if (state === 'play') { T.textContent = L([`Destinasi anda: ${goal}.`, `You’re going to ${goal}.`]); S.textContent = L(['Tekan papan tanda yang betul.', 'Tap the right sign.']); }
  if (state === 'right') { T.textContent = L([`Betul! ${s} saat.`, `Correct! ${s} seconds.`]); S.textContent = metres; }
  if (state === 'wrong') { const to = ROADS[order[pick]].to.join(' / '); T.textContent = L([`Salah lorong. Lorong itu ke ${to}.`, `Wrong lane. That goes to ${to}.`]); S.textContent = metres; }
  $('.clock').hidden = state !== 'play';
  const b = $('#play'); b.hidden = state === 'play'; b.textContent = state === 'idle' ? L(['Mula', 'Start']) : L(['Cuba lagi', 'Try again']);
  $('#dashNext').hidden = state === 'play' || state === 'idle';
  camera();
}
function clock() {
  if (game.state !== 'play') return;
  $('#clockS').textContent = ((performance.now() - game.t0) / 1000).toFixed(1);
  game.raf = requestAnimationFrame(clock);
}
$('#play').onclick = () => {
  const o = [0, 1, 2]; for (let i = 2; i; i--) { const j = Math.random() * (i + 1) | 0; [o[i], o[j]] = [o[j], o[i]]; }
  const all = ROADS.flatMap(r => r.to).filter(x => x !== game.goal);
  Object.assign(game, { state: 'play', order: o, goal: all[Math.random() * all.length | 0], pick: null, secs: 0 });
  drawGame(); game.t0 = performance.now(); clock(); signs[0].focus({ preventScroll: true });
};
signs.forEach((s, i) => s.onclick = () => {
  if (game.state !== 'play') return;
  game.secs = (performance.now() - game.t0) / 1000; game.pick = i;
  game.state = ROADS[game.order[i]].to.includes(game.goal) ? 'right' : 'wrong';
  cancelAnimationFrame(game.raf); drawGame(); $('#play').focus({ preventScroll: true });
});
addEventListener('resize', camera);
redraw.push(drawGame);

/* ---------- 2. drive ---------- */
const DRIVES = [
  { id: 'exit', poster: 'lane', name: ['Keluar di simpang', 'Taking an exit'], text: ['Lorong yang betul bertanda biru, dan papan tanda sebenar dipaparkan pada skrin.', 'The right lane turns blue, and the real road sign appears on screen.'], steps: [
    [0, ['400 m', '400 m'], ['Bersedia untuk menukar lorong. TuJu beritahu susur kiri ke Shah Alam.', 'Get ready to change lanes. The voice tells you to exit left to Shah Alam.']],
    [11.5, ['200 m', '200 m'], ['Kekal di lorong kiri untuk susur keluar 103.', 'Stay in the left lane for exit 103.']],
    [20, ['50 m', '50 m'], ['Papan tanda pada skrin sama dengan papan tanda di jalan.', 'The sign on screen matches the one above the road.']],
    [24.5, ['Keluar', 'Exit'], ['Ikut laluan biru hingga ke susur keluar.', 'The blue path carries on up the ramp.']]] },
  { id: 'lane', poster: 'wrong', warn: 1, name: ['Tersalah lorong', 'In the wrong lane'], text: ['Laluan bertukar jingga sebelum terlambat, dan TuJu beritahu arah lorong itu.', 'The path turns orange before it’s too late, and TuJu says where your lane is heading.'], steps: [
    [0, ['130 m', '130 m'], ['Amaran jingga: lorong kanan menuju ke Cheras dan Kajang.', 'Orange warning: the right lane goes to Cheras and Kajang.']],
    [6, ['50 m', '50 m'], ['Masuk ke lorong tengah apabila selamat.', 'Move to the middle lane when it’s safe.']],
    [10, ['Sekarang', 'Now'], ['Laluan kembali biru. Naik jejambat ke arah LDP.', 'Blue again. Go up the flyover towards the LDP.']]] },
  { id: 'toll', poster: 'toll', name: ['Menghampiri plaza tol', 'Coming to a toll plaza'], text: ['TuJu cadangkan lorong tol mengikut cara pembayaran anda.', 'TuJu matches the toll lane to the way you pay.'], steps: [
    [0, ['500 m', '500 m'], ['Lihat lorong bagi setiap cara pembayaran lebih awal.', 'See which lane takes which payment, early.']],
    [12, ['300 m', '300 m'], ['Bayar dengan RFID? Ikut lorong tengah.', 'Paying by RFID? Take the centre lane.']],
    [22, ['150 m', '150 m'], ['Perlahankan kereta dan kekal di lorong.', 'Slow down and stay in lane.']],
    [31, ['Plaza tol', 'Toll plaza'], ['Laluan biru membawa anda terus ke lorong yang betul.', 'The blue path leads right to your lane.']]] },
  { id: 'best', poster: 'simple', name: ['Memandu terus', 'Driving straight on'], text: ['TuJu cadangkan lorong yang lebih lancar, walaupun tiada simpang.', 'TuJu suggests the smoother lane, even with no junction ahead.'], steps: [
    [0, ['1.5 km', '1.5 km'], ['Teruskan perjalanan seperti biasa.', 'Carry on. Nothing to do yet.']],
    [8, ['1.4 km', '1.4 km'], ['Lorong kanan kurang sesak, jadi TuJu cadangkan lorong itu.', 'The right lane has less traffic, so TuJu suggests it.']]] }
];
const rail = $('#slides'), IC = { play: 'M7 4.5v15L19.5 12z', pause: 'M8 5v14M16 5v14', on: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', off: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5' };
let cur = 0, wantPlay = !calm.matches, seen = false, loud = false;
rail.innerHTML = DRIVES.map((d, i) => `<article class="slide s-${d.id}" role="group" aria-roledescription="slide" style="--shot:url(../img/app/${d.poster}.webp)"><div class="slide-in">
  <div class="slide-txt"><h3></h3><p></p></div>
  <div class="phone"><video playsinline muted preload="${i ? 'none' : 'metadata'}" poster="img/app/${d.poster}.webp" src="video/drive-${d.id}.mp4"></video></div>
  <div class="slide-now"><p aria-live="off"></p><div class="segs">${d.steps.map((s, n) => `<button type="button" data-n="${n}"><i><u></u></i><b></b></button>`).join('')}</div></div>
  <div class="slide-btn"><button type="button" class="b-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button><button type="button" class="b-sound"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button></div>
</div></article>`).join('');
$('#dots').innerHTML = DRIVES.map((d, i) => `<button type="button" data-i="${i}"><i></i></button>`).join('');
const slides = $$('.slide'), vids = slides.map(s => $('video', s));
const mid = i => slides[i].offsetLeft + slides[i].offsetWidth / 2 - rail.clientWidth / 2;
const goTo = i => rail.scrollTo({ left: mid((i + slides.length) % slides.length), behavior: calm.matches ? 'instant' : 'smooth' });
const start = v => v.play().catch(() => {});
function mark(i) {                                 // progress segments and the line that goes with them
  const v = vids[i], st = DRIVES[i].steps, t = v.currentTime; let on = 0; st.forEach((s, n) => { if (t >= s[0] - .05) on = n; });
  $$('.segs button', slides[i]).forEach((b, n) => {
    const from = st[n][0], to = n + 1 < st.length ? st[n + 1][0] : v.duration || from + 9;
    b.style.setProperty('--f', Math.min(1, Math.max(0, (t - from) / (to - from))).toFixed(3));
    n === on ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
  });
  const line = $('.slide-now p', slides[i]), text = L(st[on][2]);
  if (line.textContent !== text) { line.textContent = text; if (!calm.matches && line.animate) line.animate([{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 450, easing: 'ease-out' }); }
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
  goTo(Math.min(slides.length - 1, Math.max(0, g.i + (dx < -60 ? 1 : dx > 60 ? -1 : 0)))); setTimeout(() => rail.classList.remove('drag'), 650);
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
const VEH = [{ n: ['Motosikal', 'Motorcycle'], max: 8, free: 1 }, { n: ['Kereta', 'Car'], max: 15 }, { n: ['SUV atau MPV', 'SUV or MPV'], max: 25 }, { n: ['Pikap 4×4', '4×4 pickup'], max: 40 }];
const PREF = [{ n: ['Cepat sampai', 'Getting there fast'], o: [0, 1, 2] }, { n: ['Kurang tol', 'Paying less toll'], o: [1, 2, 0] }, { n: ['Tanpa tol', 'No toll'], o: [2, 1, 0] }];
const PRAY = [['Subuh', 355], ['Zohor', 793], ['Asar', 996], ['Maghrib', 1149], ['Isyak', 1224]];
const plan = { v: 1, p: 0, leave: 1110, trips: 44, rain: false };
const hm = m => m < 60 ? L([`${m} minit`, `${m} min`]) : L([`${m / 60 | 0} jam${m % 60 ? ` ${m % 60} minit` : ''}`, `${m / 60 | 0} h${m % 60 ? ` ${m % 60} min` : ''}`]);
const at = m => { m = (m + 1440) % 1440; const h = m / 60 | 0; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${L([h < 12 ? 'pagi' : h < 14 ? 'tengah hari' : h < 19 ? 'petang' : 'malam', h < 12 ? 'AM' : 'PM'])}`; };
const rm = x => 'RM' + x.toFixed(2);
const I = {
  why: 'M20 6 9 17l-5-5', moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z', rain: 'M7 15a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.5 1.5A3.3 3.3 0 0 1 17.5 15M8 18l-1 3M12.5 18l-1 3M17 18l-1 3',
  stop: 'M5 21V4h8a4.5 4.5 0 0 1 0 9H5', coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M15 9.5c-1-1.3-5.5-1.5-5.5.6 0 2.3 5.5 1.3 5.5 3.7 0 2.2-4.8 2-6 .4'
};
const fact = (i, t) => `<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[i]}"/></svg><span>${t}</span></li>`;
function solve() {
  const v = VEH[plan.v], toll = r => v.free ? 0 : r.toll, wet = r => plan.rain && r.water > v.max;
  const order = v.free ? PREF[0].o : PREF[plan.p].o, best = ROUTES[order.find(i => !wet(ROUTES[i]))], want = ROUTES[order[0]];
  const why = best !== want ? L([`${want.road} tidak sesuai: air sedalam ${want.water} cm terlalu dalam untuk ${L(v.n).replace(/^[A-Z][a-z]/, x => x.toLowerCase())} anda.`, `${want.road} skipped: ${want.water} cm of water is too deep for your ${L(v.n).replace(/^[A-Z][a-z]/, x => x.toLowerCase())}.`])
    : best === ROUTES[0] ? L(['Laluan paling cepat untuk pilihan anda.', 'The fastest route for your choices.'])
    : best === ROUTES[1] ? L(['Tol lebih rendah tanpa banyak tambahan masa.', 'Much lower toll without adding too much time.']) : L(['Tiada tol di sepanjang laluan ini.', 'No toll plazas at all.']);
  const pr = PRAY.filter(p => p[1] >= plan.leave && p[1] <= plan.leave + best.mins).map(p => ({ name: p[0], t: p[1], km: Math.max(1, Math.round(best.km * (p[1] - plan.leave) / best.mins)) }));
  // monthly trade-off against the fastest route, or the cheapest one if this is the fastest
  const other = best === ROUTES[0] ? ROUTES.filter(r => !wet(r)).sort((a, b) => toll(a) - toll(b) || a.mins - b.mins)[0] : ROUTES[0];
  const money = Math.abs(toll(best) - toll(other)) * plan.trips, hours = Math.abs(best.mins - other.mins) * plan.trips / 60, h = hours.toFixed(1).replace('.0', '');
  let month = '';
  if (v.free) month = L(['Motosikal tidak dikenakan tol dalam contoh ini, jadi pilih laluan yang paling cepat.', 'Motorcycles pay no toll on these sample routes, so the fastest one wins.']);
  else if (other !== best && money) month = best === ROUTES[0]
    ? L([`Dengan ${plan.trips} perjalanan sebulan, ${other.road} menjimatkan ${rm(money)} tetapi menambah ${h} jam memandu.`, `Over ${plan.trips} trips a month, ${other.road} would save ${rm(money)} but add ${h} hours of driving.`])
    : L([`Dengan ${plan.trips} perjalanan sebulan, anda jimat ${rm(money)} berbanding LDP, dengan tambahan ${h} jam memandu.`, `Over ${plan.trips} trips a month, you save ${rm(money)} compared with the LDP, for ${h} more hours of driving.`]);
  return { v, toll, wet, best, why, pr, month };
}
function planText() {
  const { best, toll, why, pr, month } = solve();
  return [L(['Rancangan TuJu ke One Utama', 'TuJu plan to One Utama']), `${best.road}: ${hm(best.mins)}, ${best.km} km, ${toll(best) ? rm(toll(best)) : L(['tanpa tol', 'no toll'])}`,
    L([`Bertolak ${at(plan.leave)}, tiba ${at(plan.leave + best.mins)}`, `Leave ${at(plan.leave)}, arrive ${at(plan.leave + best.mins)}`]), why, ...pr.map(p => L([`${p.name} ${at(p.t)}, sekitar km ${p.km}`, `${p.name} ${at(p.t)}, around km ${p.km}`])), month,
    L(['(Data contoh)', '(Sample data)'])].filter(Boolean).join('\n');
}
function drawPlan() {
  const { v, toll, wet, best, why, pr, month } = solve(), rows = [...ROUTES].sort((a, b) => (a === best) - (b === best));
  $('#oLeave').textContent = at(plan.leave); $('#oTrips').textContent = plan.trips;
  const facts = [fact('why', why)];
  if (pr.length) pr.forEach(p => facts.push(fact('moon', L([`${p.name} masuk pada ${at(p.t)}, ketika anda di sekitar km ${p.km}. Rancang hentian yang ada surau.`, `${p.name} is at ${at(p.t)}, when you’re around km ${p.km}. Plan a stop with a surau.`]))));
  else facts.push(fact('moon', L(['Tiada waktu solat masuk sepanjang perjalanan ini.', 'No prayer time falls during this drive.'])));
  if (plan.rain && v.free) facts.push(fact('rain', L(['Berteduh di stesen minyak atau tempat berteduh yang bertanda, bukan di lorong kecemasan.', 'Wait out the rain at a petrol station or marked shelter, never on the emergency lane.'])));
  facts.push(fact('stop', L(['Singgah di R&R USJ menambah 5 minit. Terdapat 42 petak kosong daripada 100.', 'R&R USJ adds 5 minutes, with 42 of 100 spaces free.'])));
  if (month) facts.push(fact('coin', month));
  $('#planOut').innerHTML = `
  <svg class="map" viewBox="0 0 640 340" role="img" aria-label="${L([`Peta contoh, laluan ${best.road} dipilih`, `Sample map, ${best.road} selected`])}">
    <g class="st"><path d="M0 48H640M0 120H640M0 224H640M130 0V340M240 0V340M390 0V340M480 0V340M600 0V340"/></g><path d="M-10 320C120 300 180 330 300 322S520 250 650 270" fill="none" stroke="#b4d8f5" stroke-width="26"/>
    ${rows.map(r => `<path class="rt${r === best ? ' on' : ''}${wet(r) ? ' bad' : ''}" d="${r.path}"/>`).join('')}
    <circle cx="70" cy="250" r="13" fill="#fff" stroke="#0862cf" stroke-width="7"/><path d="M560 98c-22-26-25-34-25-44a25 25 0 0 1 50 0c0 10-3 18-25 44z" fill="#0d2c54"/><circle cx="560" cy="54" r="9" fill="#fff"/>
    <text x="70" y="222" text-anchor="middle">${L(['Anda', 'You'])}</text><text x="528" y="46" text-anchor="end">One Utama</text></svg>
  <div class="pbody"><div class="pick"><div><h3>${L([`Ikut ${best.road}`, `Take the ${best.road}`])}</h3><p>${best.km} km, ${toll(best) ? L([`tol ${rm(toll(best))}`, `${rm(toll(best))} toll`]) : L(['tanpa tol', 'no toll'])}</p></div>
    <div class="big">${hm(best.mins)}<small>${L([`tiba ${at(plan.leave + best.mins)}`, `arrive ${at(plan.leave + best.mins)}`])}</small></div></div>
  <ul class="opts">${ROUTES.map(r => `<li><b>${r.road}</b><span>${hm(r.mins)}, ${toll(r) ? rm(toll(r)) : L(['tanpa tol', 'no toll'])}</span><span class="${r === best ? 'on' : wet(r) ? 'no' : ''}">${r === best ? L(['Dicadangkan', 'Suggested']) : wet(r) ? L([`Air ${r.water} cm`, `${r.water} cm of water`]) : plan.rain && !r.water ? L(['Tiada air', 'No water']) : ''}</span></li>`).join('')}</ul>
  <ul class="facts">${facts.join('')}</ul>
  <div class="pact"><button class="btn small" type="button" id="pCopy">${L(['Salin rancangan', 'Copy plan'])}</button><a class="btn small line" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(planText())}">${L(['Hantar melalui WhatsApp', 'Send on WhatsApp'])}</a></div>
  <p class="sample">${L(['Data contoh sahaja. Jangan gunakannya untuk perjalanan sebenar.', 'Sample data only. Don’t use it for a real trip.'])}</p></div>`;
  $('#planOut').dataset.road = best.road; if (window.drawRoute) drawRoute(best.road);
  $('#pCopy').onclick = () => copy(planText(), L(['Rancangan disalin', 'Plan copied']));
}
const radios = (box, name, list, key) => { $(box).innerHTML = list.map((x, i) => `<label><input type="radio" name="${name}" value="${i}"${plan[key] === i ? ' checked' : ''}><span>${L(x.n)}</span></label>`).join(''); };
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
const WHEN = [['Laluan dan tol', 'Routes and tolls'], ['Panduan lorong', 'Lane guidance'], ['Keselamatan', 'Safety'], ['Hentian dan R&R', 'Stops and R&R'], ['Tanpa memandu', 'Not driving'], ['Peribadi', 'Personal']];
const BETA = ['Beta', 'Beta'], SOON = ['Akan datang', 'Coming soon'];
const FEATS = [
  [1, 'lane', ['Panduan lorong 3D', '3D lane guidance'], ['Lorong anda bertanda biru di atas jalan, dengan kiraan jarak dari 600 m.', 'Your lane is painted blue on the road, with a countdown from 600 m.']],
  [1, 'signs', ['Papan tanda sebenar', 'Real road signs'], ['Papan tanda hijau yang sama seperti di lebuh raya dipaparkan pada skrin.', 'The same green sign you see above the highway appears on screen.']],
  [1, 'wrong', ['Amaran salah lorong', 'Wrong lane alert'], ['Laluan bertukar jingga dan TuJu beritahu arah lorong itu.', 'The path turns orange and TuJu tells you where that lane goes.']],
  [1, 'level', ['Jejambat atau jalan bawah', 'Flyover or road below'], ['Jalan bertingkat? Sahkan aras anda dan TuJu ikut laluan yang betul.', 'Stacked roads? Confirm your level and TuJu follows the right one.']],
  [0, 'toll', ['Lorong tol ikut cara bayar', 'Toll lane by payment'], ['Touch ’n Go, RFID atau kad: ketahui lorong anda sebelum sampai di plaza tol.', 'Touch ’n Go, RFID or card: know your lane before the plaza.']],
  [1, 'simple', ['Mod Ringkas', 'Simple Mode'], ['Paparan yang lebih ringkas dengan maklumat penting sahaja.', 'A calmer screen with only the essentials.']],
  [2, 'alerts', ['Amaran jalan di hadapan', 'Alerts for the road ahead'], ['Bonggol, haiwan liar, kemalangan dan kamera, sebelum anda sampai.', 'Speed bumps, wild animals, accidents and cameras, before you reach them.']],
  [2, 'report', ['Lapor kejadian', 'Report an incident'], ['Sembilan butang besar. Satu ketikan sudah cukup.', 'Nine big buttons. One tap is enough.']],
  [0, 'event', ['Penutupan jalan', 'Roads closed for events'], ['Lihat jalan yang ditutup semasa maraton, waktu dibuka semula dan laluan alternatif.', 'See what’s closed for a marathon, when it reopens and the detour.']],
  [0, 'routes', ['Bandingkan laluan dan tol', 'Compare routes and tolls'], ['Masa, jarak dan kadar tol bagi tiga laluan dalam satu skrin.', 'Time, distance and toll for three routes on one screen.']],
  [0, 'flood', ['Laluan selamat daripada banjir', 'Flood-safe routes'], ['Pilih jenis kenderaan dan lihat laluan yang sesuai untuknya.', 'Choose your vehicle type and see which routes suit it.']],
  [3, 'prayer', ['Waktu solat dan berbuka', 'Prayer and iftar times'], ['Ketahui lokasi anda apabila masuk waktu, dan surau yang kurang sesak.', 'Know where you’ll be at prayer time, and which surau isn’t busy.']],
  [2, 'shelter', ['Tempat berteduh motosikal', 'Rain shelter for motorcycles'], ['Tempat berhenti yang bertanda sebelum kawasan hujan.', 'Marked places to stop before the rain.']],
  [0, 'cameras', ['Kamera AES dan CCTV', 'AES cameras and CCTV'], ['Semak kamera had laju dan keadaan trafik di laluan anda.', 'Check speed cameras and traffic along your route.']],
  [2, 'assist', ['Bantuan kereta rosak', 'Breakdown assist'], ['Akan datang: cari peronda lebuh raya terdekat apabila kereta anda rosak.', 'Planned: find the nearest highway patrol when your car stops.'], SOON],
  [3, 'stops', ['Tempat letak kereta R&R', 'R&R parking'], ['Semak petak kosong sebelum anda singgah.', 'See free spaces and crowds before you pull in.']],
  [3, 'rnr', ['Kemudahan R&R', 'R&R facilities'], ['Surau, tandas, makanan, minyak dan pengecas EV di setiap R&R.', 'Surau, toilets, food, fuel and EV charging at each stop.']],
  [3, 'ev', ['Kadar pengecasan EV', 'EV charging rates'], ['Bandingkan harga DC dan AC berserta anggaran kos.', 'Compare DC and AC prices with an estimated cost.']],
  [3, 'explore', ['Teroka tempat menarik', 'Explore places'], ['Cari tempat makan, tarikan dan penginapan, lengkap dengan ulasan.', 'Find food, sights and stays, with reviews.']],
  [3, 'parking', ['Lokasi letak kereta', 'Saved parking'], ['Simpan aras dan nombor petak, kemudian ikut arah kembali ke kereta.', 'Save the level and bay, then follow the way back to your car.']],
  [4, 'rides', ['Bandingkan tambang e-hailing', 'Compare e-hailing fares'], ['Lihat anggaran tambang beberapa penyedia sebelum menempah.', 'See estimated fares from several providers before you book.']],
  [4, 'driver', ['Jejak dan mesej pemandu', 'Track and message your driver'], ['Lihat lokasi pemandu dan hantar mesej terus dari TuJu.', 'See your driver on the way and message them from TuJu.']],
  [4, 'mrt', ['MRT berdekatan', 'MRT near you'], ['Tren seterusnya, kedudukannya dan tempat letak kereta di stesen.', 'The next trains, where they are, and station parking.'], BETA],
  [5, 'rewards', ['TuJu Rewards', 'TuJu Rewards'], ['Kumpul mata, naik peringkat dan tebus baucar atau cenderamata.', 'Earn points, move up tiers and redeem vouchers or merchandise.']],
  [5, 'voice', ['Suara Bahasa Melayu', 'Malay voice guidance'], ['Pilih Bahasa Melayu atau Inggeris, dan kekerapan panduan suara.', 'Choose Malay or English, and how much TuJu says.']],
  [5, 'night', ['Peta siang dan malam', 'Day and night maps'], ['Tukar tema, gaya peta dan ikon kenderaan.', 'Change the theme, map style and vehicle icon.']],
  [5, 'places', ['Sejarah lokasi', 'Location history'], ['Lihat tempat yang pernah anda kunjungi. Jeda atau padam pada bila-bila masa.', 'See where you’ve been. Pause it or delete it any time.']],
  [5, 'feedback', ['Hantar maklum balas', 'Send feedback'], ['Beri bintang, tulis cadangan dan lampirkan gambar atau video.', 'Rate it, write a suggestion and attach photos or videos.']],
  [5, 'themes', ['Tema aplikasi', 'App themes'], ['Warna baharu seperti Rainforest dan Batik Gold.', 'New colours such as Rainforest and Batik Gold.'], SOON]
];
let fWhen = 0, fSel = 0; const narrow = matchMedia('(max-width: 860px)'), fview = $('#fview'), board = $('.board');
function drawFeats() {
  board.append(fview);                       // keep it out of the list while the list is rebuilt
  $('#chips').innerHTML = WHEN.map((w, i) => `<button type="button" data-i="${i}" aria-pressed="${i === fWhen}">${L(w)}</button>`).join('');
  const list = FEATS.map((f, i) => [f, i]).filter(([f]) => f[0] === fWhen);
  if (!list.some(([, i]) => i === fSel)) fSel = list[0][1];
  $('#flist').innerHTML = list.map(([f, i]) => `<li><button type="button" data-i="${i}" aria-pressed="${i === fSel}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4l8 8-8 8"/></svg>${L(f[2])}${f[4] ? `<em>${L(f[4])}</em>` : ''}</button><p>${L(f[3])}</p></li>`).join('');
  showFeat();
}
function showFeat() {
  const f = FEATS[fSel];
  $$('#flist button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === fSel));
  $('#fImg').src = `img/app/${f[1]}.webp`; $('#fImg').alt = L([`Skrin TuJu: ${f[2][0]}`, `TuJu screen: ${f[2][1]}`]);
  if (narrow.matches) $(`#flist [data-i="${fSel}"]`).parentElement.append(fview); else board.append(fview);
}
$('#chips').onclick = e => { const b = e.target.closest('button'); if (b) { fWhen = +b.dataset.i; fSel = -1; drawFeats(); $(`#chips [data-i="${fWhen}"]`).focus({ preventScroll: true }); } };
$('#flist').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; fSel = +b.dataset.i;
  const y = b.getBoundingClientRect().top; showFeat(); scrollBy({ top: b.getBoundingClientRect().top - y, behavior: 'instant' });   // the tapped row stays put
};
narrow.addEventListener('change', showFeat);
redraw.push(drawFeats);

/* ---------- 5. rewards ---------- */
const GIFTS = [
  { id: 'BTL', n: ['Botol air TuJu', 'TuJu water bottle'], c: 3500 }, { id: 'TOT', n: ['Beg tote TuJu', 'TuJu tote bag'], c: 2000 }, { id: 'BDG', n: ['Lencana TuJu', 'TuJu badge'], c: 300 }, { id: 'LYD', n: ['Lanyard TuJu', 'TuJu lanyard'], c: 800 }, { id: 'PLN', n: ['Planner 2027', '2027 planner'], c: 2500 },
  { n: ['Latte', 'Latte'], c: 200 }, { n: ['Baucar makan R&R RM5', 'RM5 R&R meal voucher'], c: 500 }, { n: ['Kredit tol RM15', 'RM15 toll credit'], c: 1500 }, { n: ['Baucar minyak RM20', 'RM20 fuel voucher'], c: 2000 }
];
let gift = 1;
const gb = (g, i) => g.id ? `<button type="button" data-i="${i}" aria-pressed="${i === gift}"><img src="img/merch/${g.id}.webp" alt="" loading="lazy" width="696" height="696"><span>${L(g.n)}<small>${nf(g.c)} ${L(['mata', 'points'])}</small></span></button>` : `<button type="button" data-i="${i}" aria-pressed="${i === gift}">${L(g.n)}, ${nf(g.c)} ${L(['mata', 'points'])}</button>`;
function drawCalc() {
  const g = GIFTS[gift], t = +$('#fWeek').value, r = $('#fReport').checked, km = +$('#fKm').value, per = t * km + (r ? 10 : 0), w = Math.ceil(g.c / per);
  $('#oWeek').textContent = t; $('#oKm').textContent = `${km} km`; $('#cName').textContent = L(g.n);
  const wk = L([`${w} minggu`, `${w} week${w > 1 ? 's' : ''}`]); window.rollNumber ? rollNumber($('#cWeeks'), wk) : $('#cWeeks').textContent = wk;
  $('#cMath').textContent = L([`${nf(g.c)} mata, pada kadar ${nf(per)} mata seminggu`, `${nf(g.c)} points, at ${nf(per)} points a week`]);
  $$('#merch button, #vouchers button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === gift));
}
$('#ganjaran').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { gift = +b.dataset.i; drawCalc(); if (narrow.matches && b.closest('#merch')) toast(L(GIFTS[gift].n)); } };
$('#fWeek').oninput = $('#fKm').oninput = e => { fillRange(e.target); drawCalc(); }; $('#fReport').onchange = drawCalc;
redraw.push(() => { $('#merch').innerHTML = GIFTS.map((g, i) => g.id ? gb(g, i) : '').join(''); $('#vouchers').innerHTML = GIFTS.map((g, i) => g.id ? '' : gb(g, i)).join(''); drawCalc(); });

/* ---------- 6. film: plays by itself, muted, while it is on screen ---------- */
const film = $('#film'), filmSnd = $('#filmSnd'); let reel = 'film', filmSeen = false, filmStop = calm.matches;
const filmPlay = () => { if (filmSeen && !filmStop) film.play().catch(() => {}); };
function loadFilm() {
  const k = `${reel}-${lang}`; film.pause(); film.poster = `img/${reel}.webp`; film.src = `video/${k}.mp4`;
  [...film.textTracks].forEach(t => t.mode = 'disabled');
  let t = [...film.textTracks].find(t => t.label === k);          // captions are added from data so they also work from a folder
  if (!t) { t = film.addTextTrack('captions', k, lang); CAPTIONS[k].forEach(c => t.addCue(new VTTCue(...c))); }
  t.mode = 'showing';
  $$('[data-film]').forEach(b => b.setAttribute('aria-pressed', b.dataset.film === reel));
  filmSnd.textContent = L(['Tonton dengan suara', 'Watch with sound']); filmPlay();
}
$$('[data-film]').forEach(b => b.onclick = () => { reel = b.dataset.film; filmStop = false; loadFilm(); });
filmSnd.onclick = () => { film.muted = false; film.currentTime = 0; filmStop = false; film.play().catch(() => {}); };
film.addEventListener('volumechange', () => { filmSnd.hidden = !film.muted; });
film.addEventListener('click', () => { filmStop = !film.paused; });   // pressing pause means stay paused
new IntersectionObserver(([e]) => { if (!e.isIntersecting && filmSeen) filmStop = film.paused; filmSeen = e.isIntersecting; filmSeen ? filmPlay() : film.pause(); }, { threshold: .35 }).observe(film);
redraw.push(loadFilm);

/* ---------- links that open a slide or a feature category ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-slide],[data-cat]'); if (!a) return;
  if (a.dataset.slide) goTo(+a.dataset.slide); else { fWhen = +a.dataset.cat; fSel = -1; drawFeats(); }
});

/* ---------- end ---------- */
$$('[data-share]').forEach(b => b.onclick = async () => {
  const d = { title: document.title, text: L(['Kiri ke kanan eh? Uji diri anda dengan TuJu.', 'Left or right? Test yourself with TuJu.']), url: location.href.split('#')[0] };
  if (navigator.share && d.url.startsWith('http')) { try { await navigator.share(d); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copy(`${d.text} ${d.url}`, L(['Pautan disalin', 'Link copied']));
});
redraw.push(() => {
  const c = [[SITE.feedback, ['Beri maklum balas', 'Give feedback']], [SITE.instagram, ['Instagram', 'Instagram']], [SITE.email && 'mailto:' + SITE.email, ['E-mel', 'Email']]].filter(x => x[0]);
  $('#contact').hidden = !c.length; $('#contact').innerHTML = c.map(([h, n]) => `<li><a href="${h}"${h.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${L(n)}</a></li>`).join('');
});

setLang(lang); onScroll();
