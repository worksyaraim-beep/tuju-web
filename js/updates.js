/* Updates page. Scrolling drives the car: each coming version is a sign that grows out of the horizon,
   stops where it can be read, then passes overhead. */
(() => {
  // Expected quarters. The countdown runs to the last day of each one.
  const DUE = ['2027-03-31', '2027-06-30', '2027-09-30', '2027-12-31'].map(d => Date.parse(d + 'T23:59:59+08:00'));
  if (!OUT) DUE.unshift(RELEASE);                                      // the next version has an exact time
  const days = DUE.map(d => Math.max(0, Math.ceil((d - Date.now()) / 864e5)));

  // Until it is released, version 0.5 waits above the history instead of inside it
  const next5 = $('#v05');
  if (!OUT) {
    const box = document.createElement('div'); box.className = 'coming';
    box.innerHTML = '<div class="past-head"><h2 data-en="Up next">Seterusnya</h2></div><div class="rels"></div>'; $('h2', box)._ms = 'Seterusnya';
    next5.removeAttribute('data-s'); $$('[data-g]', next5).forEach(g => g.removeAttribute('data-g'));
    box.lastChild.append(next5); $('.past > .wrap').prepend(box);
  }

  const trip = $('.trip'), pin = $('.trip-pin'), stage = $('.stage', trip), car = $('.car', trip), road = $('.road', trip);
  const gates = $$('.gate'), title = $('.trip-title'), next = $('#tdNext'), START = -.9, END = gates.length - 1 + .12;
  trip.style.setProperty('--trip', `${Math.round(100 + 119.4 * (END - START))}vh`);   // every sign gets the same stretch of road
  let shown = -1, now = START, frame = 0, geo = null;

  function hud(i) {
    shown = i; const g = gates[i];
    $('#tdTitle').textContent = `${$('.gate-v', g).textContent}: ${$('h2', g).textContent}`;
    $('#tdSub').textContent = $('.gate-date', g).textContent;
    next.innerHTML = i < gates.length - 1 || now < i - .3 ? L(['Pandu', 'Drive']) : L(['Versi lepas', 'Past versions']);
  }

  // Roadside posts give the speed
  const posts = $('.posts');
  if (!calm.matches) posts.innerHTML = '<i></i>'.repeat(16);
  const bits = $$('i', posts);

  function measure() {
    const p = pin.getBoundingClientRect(), w = stage.offsetWidth, h = stage.offsetHeight;
    geo = { horizon: stage.offsetTop + h * .6, w, top: Math.min(96, p.height * .13), room: 0 };
    geo.room = geo.horizon - geo.top;                                   // space for a sign between the menu and the horizon
  }

  function draw() {
    const { horizon, w, top, room } = geo;
    gates.forEach((g, i) => {
      const u = now - i, far = Math.max(0, -u - .16) / .84, past = Math.max(0, u - .16) / .84;
      const s = u < 0 ? 1 / (1 + 8.5 * far ** 1.5) : 1 + 2.6 * past ** 1.25;
      const rest = top + g.offsetHeight / 2 + Math.max(0, room - g.offsetHeight) * .35 - horizon;   // centre of the sign, measured from the horizon
      g.style.transform = `translate(-50%,-50%) translateY(${(horizon + rest * s).toFixed(1)}px) scale(${s.toFixed(4)})`;
      g.style.opacity = u < 0 ? Math.min(1, Math.max(0, (1.75 + u) * 2.2)) : Math.max(0, 1 - past * 2.4);
      g.style.visibility = +g.style.opacity ? 'visible' : 'hidden';
      g.style.zIndex = 10 - i;
    });
    const t0 = Math.max(0, 1 - (now - START) / .38);
    title.style.opacity = t0; title.style.transform = `translateY(${(1 - t0) * -50}px)`; title.style.visibility = t0 ? 'visible' : 'hidden';
    bits.forEach((b, k) => {
      const left = k % 2, z = (((k >> 1) / 8 - now * 1.6) % 1 + 1) % 1, d = .42 + z * 7, s = 1 / d;
      b.style.transform = `translate(${(left ? -.2 : .22) * w * s}px,${horizon + .036 * w * s}px) scale(${s.toFixed(3)})`;
      b.style.opacity = Math.min(1, (1 - z) * 4);
    });
    road.style.transform = `scale(${(1 + (now - START) * .035).toFixed(4)})`;
    car.style.rotate = `${(Math.sin(now * 7) * .7).toFixed(2)}deg`; car.style.translate = `${(Math.sin(now * 3.1) * 1.6).toFixed(2)}% 0`;

    const i = Math.min(gates.length - 1, Math.max(0, Math.ceil(now - .3)));
    if (i !== shown) hud(i);
    const from = i ? days[i - 1] : 0, f = Math.min(1, Math.max(0, (now - (i ? i - 1 + .3 : START)) / (i ? .7 : .9)));
    const left = RELEASE - Date.now(), soon = !OUT && !i && left > 0 && left < 864e5, hour = left >= 36e5;   // the last day counts in hours, the last hour in minutes
    const count = soon ? Math.ceil(left / (hour ? 36e5 : 6e4)) : days[i];
    $('#tdDays').textContent = nf(Math.round(from + (count - from) * f)); $('#tdClock').hidden = !count;
    $('#tdClock small').innerHTML = L(!soon ? ['hari lagi', 'days to go'] : hour ? ['jam lagi', 'hours to go'] : ['minit lagi', 'minutes to go']);
    const last = i === gates.length - 1 && now > i - .3; if (last !== next.last) { next.last = last; hud(i); }
  }

  const aim = () => { const r = trip.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (trip.offsetHeight - pin.offsetHeight))); return START + p * (END - START); };
  function step() {
    const to = aim(); now += (to - now) * .14;                          // a little weight, so a flick of the wheel still glides
    if (Math.abs(to - now) < .0008) { now = to; frame = 0; } else frame = requestAnimationFrame(step);
    draw();
  }
  if (!OUT) setInterval(() => { if (live && !frame) draw(); }, 20000);
  const go = () => { if (live && !frame) frame = requestAnimationFrame(step); };

  let glide = 0;
  function drive(y) {
    const from = scrollY, t0 = performance.now(), T = 1900; cancelAnimationFrame(glide);
    const tick = t => { const k = Math.min(1, (t - t0) / T), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; scrollTo({ top: from + (y - from) * e, behavior: 'instant' }); if (k < 1) glide = requestAnimationFrame(tick); };
    glide = requestAnimationFrame(tick);
  }
  ['wheel', 'touchstart'].forEach(n => addEventListener(n, () => cancelAnimationFrame(glide), { passive: true }));

  // Signs stay in a plain list when motion is off or the screen is too short (a phone on its side)
  const flat = matchMedia('(max-height:500px)'); let live = false;
  function mode() {
    if (document.activeElement?.matches('input')) return;             // a keyboard opening is not a short screen
    const on = !calm.matches && !flat.matches; if (on === live) return; live = on;
    trip.classList.toggle('live', on); trip.classList.remove('done');
    if (on) { measure(); now = aim(); draw(); } else [title, ...gates].forEach(e => e.removeAttribute('style'));
  }
  mode(); flat.addEventListener('change', mode); calm.addEventListener('change', mode);
  {
    addEventListener('scroll', go, { passive: true });
    // Unpin once the drive is over, so nothing of it is left at the edge of the screen
    const free = () => trip.classList.toggle('done', live && trip.getBoundingClientRect().bottom < pin.offsetHeight + 22);
    addEventListener('scroll', free, { passive: true }); addEventListener('resize', free); free();
    new ResizeObserver(() => { if (live) { measure(); draw(); } }).observe(pin);
    document.fonts.ready.then(() => { if (live) { measure(); draw(); } });
    next.onclick = () => {
      const to = gates.findIndex((g, i) => i > aim() + .1), top = trip.offsetTop, run = trip.offsetHeight - pin.offsetHeight;
      drive(to < 0 ? $('#sejarah').offsetTop : top + run * (to - START) / (END - START));
    };
    redraw.push(() => { if (live) { hud(Math.max(0, shown)); measure(); draw(); } });
  }

  // The history: the app or the website first, then everything, only new, or only fixed
  const tabs = $('#relTabs'), src = $('#srcTabs'); let kind = 'all', side = 'app';
  const press = (box, on) => { $$('button', box).forEach(x => x.setAttribute('aria-pressed', x === on)); slidePill(box); };
  function sift(moved) {
    tabs.hidden = side === 'web';                                      // the website log lists new features only
    $$('.past [data-s]:not(button)').forEach(r => {
      const was = !r.hidden; r.hidden = r.dataset.s !== side || (r.matches('.rel') && kind !== 'all' && !$(`[data-g=${kind}]`, r));   // an entry with nothing of this kind steps aside
      if (moved && !was && !r.hidden && !calm.matches) { r.classList.remove('pre'); r.animate({ opacity: [0, 1], translate: ['0 34px', '0 0'] }, { duration: 900, easing: window.SPRING || 'ease-out' }); }
    });
    $$('.rel [data-g]').forEach(g => {
      const on = kind === 'all' || g.dataset.g === kind, was = !g.hidden; g.hidden = !on;
      if (on && !was && !calm.matches) g.animate({ opacity: [0, 1], scale: [.9, 1] }, { duration: 900, easing: window.SPRING || 'ease-out' });
    });
  }
  tabs.onclick = e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.f; press(tabs, b); sift(); };
  function pick(to) { if (to === side) return; side = to; kind = 'all'; press(tabs, $('[data-f=all]', tabs)); press(src, $(`[data-s=${to}]`, src)); sift(true); }
  src.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; pick(b.dataset.s);
    history.replaceState(null, '', side === 'web' ? '#laman-web' : '#aplikasi');
  };
  // kemas-kini.html#aplikasi and #laman-web open their own log
  const linked = () => { const to = { '#aplikasi': 'app', '#laman-web': 'web' }[location.hash]; if (to) { pick(to); $('#sejarah').scrollIntoView({ behavior: 'instant' }); } };
  menu.addEventListener('click', e => { if (e.target.closest('a')?.hash === location.hash) linked(); });
  addEventListener('hashchange', linked);
  const boxes = [langList, src, tabs], place = () => boxes.forEach(slidePill);
  boxes.forEach(b => { b.addEventListener('click', () => requestAnimationFrame(() => slidePill(b))); new ResizeObserver(() => slidePill(b)).observe(b); });
  const mark = () => markMenu($$('#menu a[href^="#"]')[$('.trip').getBoundingClientRect().bottom > innerHeight / 2 ? 0 : side === 'web' ? 2 : 1]);
  addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true }); src.addEventListener('click', mark);
  addEventListener('resize', mark); document.fonts.ready.then(() => { mark(); place(); }); redraw.push(mark, place);

  setLang(lang); linked();
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('go')));
})();
