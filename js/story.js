/* Scroll-led moments: the opening statement, the pinned drive and the growing film. */
(() => {
  const SAY = ['Pada 90 km/j, satu saat bersamaan dengan 25 meter. TuJu menunjukkan lorong anda dari jarak 600 meter.', 'At 90 km/h, one second is 25 metres. TuJu shows your lane from 600 metres away.'];
  const say = $('#say'), beats = $('#beats'), story = $('#story'), pin = $('.pin'), phone = $('.pin .phone'), film = $('#film');
  const reel = $('#reel'), pen = reel.getContext('2d'), FPS = 4, TOTAL = 108, STEPS = DRIVES[0].steps;
  // [scroll position, second in the recording]: gives every distance a fair share of the scroll
  const MAP = [[0, 0], [.08, 0], [.36, 11.5], [.6, 20], [.8, 24.5], [.96, 26.75], [1, 26.75]];
  const frames = []; let drawn = -1, want = 0;

  function draw() {
    let i = want; while (i > 0 && !(frames[i] && frames[i].naturalWidth)) i--;
    if (i !== drawn && frames[i] && frames[i].naturalWidth) { pen.drawImage(frames[i], 0, 0, reel.width, reel.height); drawn = i; }
  }
  // Every 8th frame first, so a fast scroll has something to show. The rest (3 MB) wait until the visitor starts to scroll.
  const pull = list => {
    let n = 0; const next = () => {
      if (n >= list.length) return; const i = list[n++], im = new Image();
      im.onload = () => { frames[i] = im; if (i <= want) draw(); next(); }; im.onerror = next;
      im.src = `img/drive/${String(i + 1).padStart(3, '0')}.webp`;
    };
    for (let k = 0; k < 6; k++) next();
  };
  const all = [...Array(TOTAL).keys()], loaded = new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }));
  const moved = new Promise(r => scrollY > 0 ? r() : addEventListener('scroll', r, { once: true, passive: true }));
  near(story, () => {
    Promise.race([loaded, moved]).then(() => pull(all.filter(i => i % 8 === 0)));
    moved.then(() => pull(all.filter(i => i % 8)));
  });

  const clamp = x => Math.min(1, Math.max(0, x));
  let queued = false;
  function frame() {
    queued = false;
    const vh = innerHeight, words = say.children, top = say.getBoundingClientRect();
    const lit = clamp((vh * .82 - top.top) / (vh * .42 + top.height * .6)) * words.length;
    for (let i = 0; i < words.length; i++) words[i].classList.toggle('lit', i < lit);

    const r = story.getBoundingClientRect(); story.classList.toggle('done', r.bottom < pin.offsetHeight + 22);   // unpin once it is over
    const p = clamp(-r.top / (r.height - vh));
    const k = MAP.findIndex(m => m[0] >= p), [p1, t1] = MAP[Math.max(1, k)], [p0, t0] = MAP[Math.max(1, k) - 1];
    const t = t0 + (t1 - t0) * (p1 > p0 ? (p - p0) / (p1 - p0) : 0);
    want = Math.min(TOTAL - 1, Math.floor(t * FPS + .01)); draw();
    let on = 0; STEPS.forEach((s, i) => { if (t >= s[0] + (i ? .9 : 0)) on = i; });
    [...beats.children].forEach((b, i) => { b.classList.toggle('on', i === on); b.classList.toggle('past', i < on); });
    const enter = clamp((vh - r.top) / vh);
    phone.style.setProperty('--z', (1.08 - .08 * enter).toFixed(3));
    film.parentElement.style.setProperty('--grow', (.92 + .08 * clamp((vh - film.parentElement.getBoundingClientRect().top) / (vh * .75))).toFixed(3));
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { ask(); onScroll(); });

  const render = () => {
    // Chinese has no spaces, so it lights up character by character; a number, a word or a full stop stays whole
    const text = L(SAY), han = /[\u4e00-\u9fff]/.test(text), words = han ? text.match(/[A-Za-z0-9.\/]+|[^，。、]?[，。、]|./g) : text.split(' ');
    say.innerHTML = words.map(w => `<span>${w}</span>`).join(han ? '' : ' ');
    beats.innerHTML = STEPS.map(s => `<div class="beat"><b>${L(s[1])}</b><p>${L(s[2])}</p></div>`).join('');
    reel.setAttribute('aria-label', L(['Panduan TuJu menghampiri susur keluar', 'TuJu guidance approaching an exit']));
    frame(); onScroll();
  };
  redraw.push(render); render();
  document.fonts.ready.then(() => onScroll());
})();
