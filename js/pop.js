/* The playful layer: the sky follows the scroll, things spring into place, buttons squash,
   cards lean towards the pointer, and rewards send coins to the total. */
(() => {
  // Sky for the section in the middle of the screen
  const skies = $$('.sky b'), parts = $$('[data-at]'), clouds = $$('.sky .cl');
  let asked = false;
  const look = () => {
    asked = false;
    const mid_ = innerHeight / 2, now = parts.filter(p => p.getBoundingClientRect().top <= mid_).pop() || parts[0];
    skies.forEach(s => s.classList.toggle('on', s.dataset.sky === now.dataset.at));
    document.documentElement.classList.toggle('low', scrollY > document.body.scrollHeight / 2);   // colour past the top and bottom of the page
    if (!calm.matches) clouds.forEach((c, i) => { c.style.translate = `0 ${-(scrollY * (i ? .16 : .07)) % (i ? 1700 : 1000)}px`; });
  };
  addEventListener('scroll', () => { if (!asked) { asked = true; requestAnimationFrame(look); } }, { passive: true });
  addEventListener('resize', look); look();

  // Phones and tablets: one long sky down the page, from each section's colours into the next
  const TINT = { pagi: ['#b9dcff', '#e3e6ff'], siang: ['#9fd3ff', '#e3f5ff'], petang: ['#a9e6dc', '#eefae4'], biru: ['#93c3ff', '#dbe9ff'], senja: ['#c9c5ff', '#d9e6ff'] };
  const long = matchMedia('(max-width:1080px),(hover:none)'), sky = $('.sky'); let drawn = '';
  const paint = () => {
    const top = document.body.getBoundingClientRect().top;
    const g = long.matches ? 'linear-gradient(180deg,' + parts.flatMap(p => {
      const r = p.getBoundingClientRect(), [a, b] = TINT[p.dataset.at], y = r.top - top;
      return [`${a} ${Math.round(y + r.height * .12)}px`, `${b} ${Math.round(y + r.height * .78)}px`, `${p.dataset.at === 'pagi' ? '#d9d0f7' : '#f7faff'} ${Math.round(y + r.height)}px`];   // a lilac or pale band keeps two hues from mixing to grey
    }).join(',') + ')' : '';
    if (g !== drawn) sky.style.background = drawn = g;
  };
  new ResizeObserver(paint).observe(document.body); long.addEventListener('change', paint);

  // The light inside each glass button sits under the pointer
  const GLASS = '.btn,.slide-ctl>button,.peek-x,.film-snd';
  addEventListener('pointermove', e => {
    const b = e.target.closest?.(GLASS); if (!b) return;
    const r = b.getBoundingClientRect(); b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
  if (calm.matches) return;

  const css = getComputedStyle(document.documentElement), ok = CSS.supports('transition-timing-function', 'linear(0,1)');
  const SOFT = ok ? css.getPropertyValue('--soft-spring').trim() : 'cubic-bezier(.3,1.4,.4,1)', POP = ok ? css.getPropertyValue('--pop-spring').trim() : 'cubic-bezier(.3,1.7,.4,1)';
  const GLIDE = ok ? 'linear(0,0.0363,0.1199,0.2243,0.3331,0.4373,0.532,0.6152,0.6866,0.7468,0.7968,0.8378,0.8713,0.8983,0.9199,0.9373,0.951,0.9619,0.9705,0.9772,0.9825,0.9866,0.9898,0.9923,0.9942,0.9957,0.9969,0.9978,0.9985,0.999,0.9994,0.9998,1)' : 'cubic-bezier(.3,.1,.2,1)';   // starts and stops gently, with no bounce
  window.SPRING = SOFT;

  // Pop in once, the first time each group is seen
  const GROUPS = [
    ['.cards', '.card', { scale: [.86, 1], translate: ['0 70px', '0 0'] }, SOFT, 1200, 110],
    ['.cards', '.bits li', { scale: [0, 1] }, POP, 1100, 45, 350],
    ['#planOut', null, { scale: [.88, 1], rotate: ['2.5deg', '0deg'] }, SOFT, 1200, 0],
    ['#brands', '.rw-logo', { scale: [0, 1] }, POP, 1100, 45],
    ['.car-why', 'li', { scale: [.94, 1], translate: ['0 44px', '0 0'] }, GLIDE, 1300, 130],
    ['.car-why', 'li x-i', { scale: [.5, 1] }, GLIDE, 1300, 130, 180],
    ['.next:not(.car-why *)', 'li', { scale: [.8, 1], translate: ['0 50px', '0 0'] }, SOFT, 1200, 130],
    ['.next', '.nx', { scale: [0, 1], rotate: ['-14deg', '0deg'] }, POP, 1300, 130, 250],
    ['.news', '.news-txt,.news-act', { scale: [.88, 1], translate: ['0 40px', '0 0'] }, SOFT, 1200, 120],
    ['.news', '.ms', { scale: [.6, 1], translate: ['0 34cqw', '0 0'] }, POP, 1500, 150, 300],
    ['.rels', '.rel', { scale: [.9, 1], translate: ['0 60px', '0 0'] }, SOFT, 1200, 90],
    ['.rels', '.rel-sign', { scale: [0, 1], rotate: ['-10deg', '0deg'] }, POP, 1300, 90, 250],
    ['.lanes', '.lane-sign', { scale: [.6, 1], translate: ['0 -60px', '0 0'] }, SOFT, 1300, 110],
    ['.faq', 'details', { translate: ['40px 0', '0 0'] }, SOFT, 1100, 70],
    ['.soon-txt', '.soon-icon,.btn', { scale: [0, 1] }, POP, 1200, 120],
    ['.end-act', '.btn', { scale: [0, 1] }, POP, 1300, 0],
    ['.duo', '.car-tabs,.duo-act .btn', { scale: [.8, 1], translate: ['0 30px', '0 0'] }, SOFT, 1200, 120, 150],
    ['.car-next', '.car-screen', { scale: [.94, 1], translate: ['0 50px', '0 0'] }, GLIDE, 1300, 0]
  ];
  const run = (els, [, , kf, easing, duration, gap, wait = 0]) => els.forEach((e, i) => {
    e.classList.remove('pre');
    if (easing === GLIDE) {   // one layer and one curve for the whole move, so size, place and fade stay together
      e.style.willChange = 'scale, translate, opacity';
      e.animate({ ...kf, opacity: [0, 1] }, { duration, delay: wait + i * gap, easing, fill: 'backwards' }).onfinish = () => { e.style.willChange = ''; };
      return;
    }
    e.animate({ ...kf }, { duration, delay: wait + i * gap, easing, fill: 'backwards' });
    e.animate({ opacity: [0, 1] }, { duration: 260, delay: wait + i * gap, fill: 'backwards' });
  });
  GROUPS.forEach(g => {
    const box = $(g[0]); if (!box) return;
    const pick = () => g[1] ? $$(g[1], box) : [box];
    // Rows below the fold wait their turn, so a tall group pops as it is reached
    const io = new IntersectionObserver(list => {
      const now = list.filter(x => x.isIntersecting).map(x => x.target); if (!now.length) return;
      now.forEach(e => io.unobserve(e)); run(now, g);
    }, { rootMargin: '0px 0px -8% 0px' });
    pick().forEach(e => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('pre'); io.observe(e); } });
  });

  // Try TuJu and In the car open with their screen: everything settles in, one after another
  const first = $$('.cuba-txt>*,.cuba-phone .phone,.kereta .ask-head>*,.kereta .car-screen,.kereta .car-tabs,.kereta .car-say');
  first.forEach((e, i) => {
    const big = e.matches('.phone,.car-screen'), wait = big ? 80 : 60 + i * 60;
    e.animate({ translate: [big ? '0 70px' : '0 26px', '0 0'], scale: [big ? .94 : 1, 1] }, { duration: 1200, delay: wait, easing: SOFT, fill: 'backwards' });
    e.animate({ opacity: [0, 1] }, { duration: 420, delay: wait, fill: 'backwards' });
  });

  // Cards lift under the pointer. One spring moves the card and its icon and keeps its speed,
  // so going in and out halfway turns around smoothly instead of stopping and starting again
  if (matchMedia('(hover:hover)').matches) $$('.next li').forEach(c => {
    const ic = $(':scope > x-i', c); let y = 0, v = 0, to = 0, t = 0, on = 0;
    const put = () => {
      c.style.transform = y ? `translate3d(0,${(-7 * y).toFixed(3)}px,0)` : '';
      if (ic) ic.style.transform = y ? `translate3d(0,${(-4 * y).toFixed(3)}px,0) scale(${(1 + .06 * y).toFixed(4)})` : '';
    };
    const layer = s => [c, ic].forEach(e => { if (e) e.style.willChange = s; });   // its own layer only while moving, so the words stay sharp at rest
    const step = now => {
      let dt = Math.min((now - t) / 1000, .05); t = now;
      for (; dt > 0; dt -= .004) { const h = Math.min(dt, .004); v += ((to - y) * 170 - v * 24) * h; y += v * h; }
      if (Math.abs(to - y) < .001 && Math.abs(v) < .01) { y = to; v = 0; on = 0; put(); layer(''); return; }
      put(); on = requestAnimationFrame(step);
    };
    const go = n => { to = n; if (!on) { layer('transform'); t = performance.now(); on = requestAnimationFrame(step); } };
    c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') go(1); });
    c.addEventListener('pointerleave', () => go(0));
  });

  // Squash and bounce back on press
  document.addEventListener('click', e => {
    const b = e.target.closest('.btn,.slide-ctl>button,.menu-btn,.chips button,.film-tabs button,.rw-logo,.rw-item,.seg label,.lang button,.snd-btn,.next li,.tier-stops button,.stars label,.car-tabs button,.cuba-pick a');
    if (b?.matches('.next li')) b.animate({ scale: [1, .97, 1] }, { duration: 700, easing: 'ease-in-out' });   // a wide card only dips
    else if (b) b.animate({ scale: [.86, 1] }, { duration: 950, easing: POP });
    if (b && b.matches('[data-share],#pCopy')) sparks(e.clientX, e.clientY);
  });

  const drop = (cls, bg) => { const d = document.createElement('i'); d.className = cls; if (bg) d.style.background = bg; document.body.append(d); return d; };
  window.sparks = sparks;
  function sparks(x, y, hues = ['#ffc91f', '#0a7cf0', '#ff5c9d', '#1fb56b', '#fff']) {
    if (!x && !y) return;                       // pressed from the keyboard
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * 6.283 + Math.random() * .4, d = 46 + Math.random() * 60, s = drop('spark', hues[i % hues.length]);
      s.animate([{ transform: `translate(${x}px,${y}px) scale(1)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) scale(1)`, opacity: 1, offset: .6 }, { transform: `translate(${x + Math.cos(a) * d * 1.15}px,${y + Math.sin(a) * d + 26}px) scale(0)`, opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }).onfinish = () => s.remove();
    }
  }

  // Coins hop from the chosen reward to the number of weeks
  $('.rw-stage')?.addEventListener('click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    const a = b.getBoundingClientRect(), t = $('#cWeeks'), z = t.getBoundingClientRect();
    if (z.bottom < 80 || z.top > innerHeight) return;
    const x = a.left + a.width / 2, y = a.top + a.height / 2, X = z.left + Math.min(z.width, 220) / 2, Y = z.top + z.height / 2;
    sfx('coins');
    for (let i = 0; i < 7; i++) {
      const c = drop('coin'), ox = (Math.random() - .5) * 90, up = 70 + Math.random() * 70;
      c.animate([{ transform: `translate(${x}px,${y}px) scale(0)` }, { transform: `translate(${x + ox}px,${y - up}px) scale(1.1)`, offset: .35, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: `translate(${X}px,${Y}px) scale(.5)` }], { duration: 900 + i * 70, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'both' }).onfinish = () => c.remove();
    }
    t.animate({ scale: [1, 1.14, 1] }, { duration: 900, delay: 850, easing: SOFT });
  });

  // Reaching a new tier sets off its colour under the thumb
  if ($('#tier')) {
  let tierSeen = $('#tName').textContent, armed = false;
  $('#tier').addEventListener('pointerdown', () => { armed = true; });
  new MutationObserver(() => {
    const n = $('#tName').textContent; if (n === tierSeen) return; tierSeen = n; if (!armed) return;
    const r = $('#fXp').getBoundingClientRect(), c = getComputedStyle($('#tier')).getPropertyValue('--c').trim();
    sparks(r.left + 14 + (r.width - 28) * $('#fXp').value / 5000, r.top + r.height / 2, [c, '#ffc91f', '#fff', c]);
  }).observe($('#tName'), { childList: true, characterData: true, subtree: true });
  }

  // Cards lean towards the pointer
  if (matchMedia('(hover:hover)').matches) $$('.card').forEach(c => {
    c.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 9}deg`); c.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 7}deg`);
    });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg'); });
  });
})();
