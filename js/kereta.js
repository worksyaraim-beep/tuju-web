/* TuJu in the car: choose a situation and the car screen changes with it. */
(() => {
  const SAY = {
    exit: ['Papan tanda, jarak dan lorong anda dalam satu paparan.', 'The sign, the distance and your lane in one view.'],
    risk: ['Laluan bertukar jingga supaya anda sempat beralih lorong.', 'The path turns orange so you have time to change lanes.'],
    fly: ['Ketahui sama ada anda perlu naik jejantas atau kekal di bawah.', 'Know whether to take the flyover or stay below.'],
    rr: ['Lihat hentian di hadapan dan tahap kesesakannya.', 'See the stops ahead and how busy they are.']
  };
  const tabs = $('#carTabs'), view = $('#carView'), shots = $$('[data-shot]', view), say = $('#carSay');
  const EASE = 'cubic-bezier(.4,.05,.12,1)';
  let now = 'exit', top = 1;
  const draw = () => {
    shots.forEach(p => p.setAttribute('aria-hidden', p.dataset.shot !== now));
    say.textContent = L(SAY[now]);
    shots.forEach(p => { $('img', p).alt = $(`[data-show="${p.dataset.shot}"]`, tabs).textContent; });
  };
  // The new picture fades in over the old one, which stays put, so the screen never goes dark in between
  const swap = async to => {
    const p = $(`[data-shot="${to}"]`, view), img = $('img', p); img.loading = 'eager';
    try { await img.decode(); } catch {}
    if (to !== now) return;
    p.style.zIndex = ++top; p.classList.add('on'); draw();
    if (calm.matches) return;
    p.animate({ opacity: [0, 1] }, { duration: 650, easing: EASE });
    img.animate({ scale: [1.06, 1] }, { duration: 1100, easing: EASE });
    say.animate({ opacity: [0, 1], translate: ['0 10px', '0 0'] }, { duration: 650, easing: EASE });
  };
  // The other pictures load as the screen comes near, ready for the first tap
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); $$('img', view).forEach(i => { i.loading = 'eager'; }); } }, { rootMargin: '400px 0px' });
  near.observe(view);
  tabs.addEventListener('click', e => {
    const b = e.target.closest('[data-show]'); if (!b || b.dataset.show === now) return;
    now = b.dataset.show; $$('button', tabs).forEach(x => x.setAttribute('aria-pressed', x === b));
    swap(now); view.scrollTo({ left: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  });
  redraw.push(draw);

  // The home page already looks after its own language list
  const home = $('#duoTel'), boxes = home ? [tabs] : [tabs, $('#langList')], place = () => boxes.forEach(slidePill);
  boxes.forEach(b => { b.addEventListener('click', () => requestAnimationFrame(place)); new ResizeObserver(() => slidePill(b)).observe(b); });
  document.fonts.ready.then(place);
  if (!home) { setLang(lang); place(); return; }
  redraw.push(place); draw(); place();

  // Home page: the app starts inside the phone when it is asked for. On a real phone it opens on its own instead.
  const small = matchMedia('(max-width:900px),(max-height:560px)'), go = $('#duoGo');
  const name = () => go.setAttribute('aria-label', L(['Cuba TuJu', 'Try TuJu'])); redraw.push(name); name();
  go.addEventListener('click', e => {
    if (small.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const f = document.createElement('iframe'); f.src = 'cuba/?bingkai'; f.allow = 'web-share; clipboard-write'; f.title = L(['Aplikasi TuJu', 'The TuJu app']);
    redraw.push(() => { f.title = L(['Aplikasi TuJu', 'The TuJu app']); });
    go.classList.add('wait'); $('.btn span', go).textContent = L(['Membuka…', 'Opening…']);
    f.onload = () => {
      f.focus({ preventScroll: true });
      if (calm.matches) { go.remove(); return; }
      go.style.zIndex = 0; f.animate({ opacity: [0, 1] }, { duration: 700, easing: EASE }).onfinish = () => go.remove();
    };
    home.append(f);
  });
})();
