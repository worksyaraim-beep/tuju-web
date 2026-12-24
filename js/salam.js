/* Festive greetings: the blue car from the home page drives a road around the edge of the screen while the message
   sits in the middle. One shows on a first visit and on every refresh, not when moving between pages, and only
   between its two dates. For another festival, add a line to GREETS, its words to js/lang, its colours (.greet.name)
   to the style sheet and its song to js/sound.js. To see one early, open the page with ?salam=natal or ?salam=baharu. */
(() => {
  const DRIVE = ['Ingat memandu, ingat TuJu.', 'Think driving, think TuJu.'];
  const GREETS = {   // both days included, Malaysian time
    natal: { from: '2026-12-24', until: '2026-12-26', sky: 'snow', studs: ['#ffc91f', '#fff', '#ff5a4d', '#3ddc84'],
      title: ['Selamat menyambut Hari Natal 2026!', 'Merry Christmas 2026!'],
      lines: [DRIVE, ['Sentiasa peka di jalan raya.', 'Always stay alert on the road.']] },
    baharu: { from: '2027-01-01', until: '2027-01-31', sky: 'fireworks', studs: ['#ffd84d', '#fff', '#7cc4ff', '#c9a7ff'],
      title: ['Selamat Tahun Baharu 2027!', 'Happy New Year 2027!'],
      lines: [DRIVE, ['Pandu dengan cermat sepanjang tahun.', 'Drive safely all year round.']] }
  };
  const now = Date.now(), day = (d, t) => +new Date(`${d}T${t}+08:00`), asked = new URLSearchParams(location.search).get('salam');
  const key = Object.hasOwn(GREETS, asked || '') ? asked : Object.keys(GREETS).find(k => now >= day(GREETS[k].from, '00:00:00') && now <= day(GREETS[k].until, '23:59:59'));
  if (!key) return;
  const GREET = GREETS[key];
  let been = false; try { been = sessionStorage.getItem('tuju-salam') === key; sessionStorage.setItem('tuju-salam', key); } catch {}
  if (been && key !== asked && performance.getEntriesByType('navigation')[0]?.type !== 'reload') return;

  const still = calm.matches, box = document.createElement('dialog');
  box.className = `greet ${key}`; box.setAttribute('aria-labelledby', 'greetT');
  const flakes = still || GREET.sky !== 'snow' ? '' : Array.from({ length: 30 }, () => { const s = 3 + Math.random() * 6; return `<i style="left:${(Math.random() * 100).toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;animation-duration:${(17 - s + Math.random() * 5).toFixed(1)}s;animation-delay:${(-Math.random() * 18).toFixed(1)}s"></i>`; }).join('');
  box.innerHTML = `<div class="greet-snow" aria-hidden="true">${flakes}</div>${GREET.sky === 'fireworks' && !still ? '<canvas class="greet-fire" aria-hidden="true"></canvas>' : ''}
    <div class="greet-track"><svg class="greet-road" aria-hidden="true"><path class="g-rim"/><path class="g-tar"/><path class="g-dash"/><path class="g-line"/><g></g></svg>
    <button class="greet-car" type="button" aria-label="${L(['Bunyikan hon', 'Honk'])}"><span><img src="img/car.webp" alt="" width="760" height="692" draggable="false"><b>TUJU 1</b></span></button></div>
    <div class="greet-card"><h2 id="greetT">${L(GREET.title)}</h2>${GREET.lines.map(t => `<p>${L(t)}</p>`).join('')}<div class="greet-act"><button class="btn sun" type="button" autofocus>${L(['Teruskan', 'Continue'])}</button></div></div>`;
  document.body.append(box);

  const svg = $('svg', box), [rim, tar, dash, line] = $$('path', svg), car = $('.greet-car', box), studs = $('g', svg);
  let path = [], total = 1, dots = [], d = 0, speed = 0, tilt = 0, frame = 0, prev = 0, top = 300;

  // The road is a rounded rectangle just inside the screen, driven clockwise from the middle of the lower edge
  function lay() {
    const w = box.clientWidth, h = box.clientHeight, small = w < 700 || h < 520, road = small ? 40 : 60, size = small ? 54 : 98;
    // Room between the road and the edges of the screen, more of it where the screen has more to give
    const mx = size / 2 + (small ? Math.min(12, w * .03) + Math.max(0, w - 480) * .06 : w * .05), my = size / 2 + (h < 520 ? 8 : h * (small ? .07 : .05)), r = Math.min(small ? 62 : 120, (h - 2 * my) / 2, (w - 2 * mx) / 2);
    const at = total > 1 ? d / total : 0;
    box.style.setProperty('--road', road + 'px'); box.style.setProperty('--car', size + 'px'); box.style.setProperty('--inx', mx + road / 2 + 'px'); box.style.setProperty('--iny', my + road / 2 + 'px');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const p = `M${w / 2} ${h - my}H${mx + r}A${r} ${r} 0 0 1 ${mx} ${h - my - r}V${my + r}A${r} ${r} 0 0 1 ${mx + r} ${my}H${w - mx - r}A${r} ${r} 0 0 1 ${w - mx} ${my + r}V${h - my - r}A${r} ${r} 0 0 1 ${w - mx - r} ${h - my}Z`;
    [rim, tar, dash, line].forEach(e => e.setAttribute('d', p));
    total = tar.getTotalLength(); d = at * total; top = small ? 210 : 360;
    const n = Math.round(total / 4); path = Array.from({ length: n + 1 }, (_, i) => { const q = tar.getPointAtLength(i / n * total); return [q.x, q.y]; });
    // Road studs along both edges, in the colours of the season
    const k = Math.round(total / (small ? 34 : 46)), off = road / 2 - 5, C = GREET.studs; let out = '';
    for (let i = 0; i < k; i++) { const s = i / k * total, [x, y, a, b] = spot(s); for (const e of [-1, 1]) out += `<circle cx="${(x - b * off * e).toFixed(1)}" cy="${(y + a * off * e).toFixed(1)}" r="${small ? 2.4 : 3.2}" style="--c:${C[i % 4]}"/>`; }
    studs.innerHTML = out; dots = $$('circle', studs).map((e, i) => ({ e, s: (i >> 1) / k * total, on: false }));
    if (fire) { const q = Math.min(2, devicePixelRatio || 1); fire.width = w * q; fire.height = h * q; pen.setTransform(q, 0, 0, q, 0, 0); }
    put();
  }
  // Position and direction, s pixels along the road
  function spot(s) {
    const n = path.length - 1, f = (s / total % 1 + 1) % 1 * n, i = Math.floor(f), t = f - i, a = path[i], b = path[(i + 1) % (n + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  }
  function put(t = 0) {
    const [x, y, a] = spot(d), tail = still ? total : Math.min(d, total * .46);
    tilt += (a * 9 - tilt) * .09;
    car.style.transform = `translate(${x.toFixed(1)}px,${(y - Math.abs(Math.sin(t / 130)) * speed / top * 3).toFixed(1)}px) translate(-50%,-50%) rotate(${still ? 0 : tilt.toFixed(2)}deg)`;
    line.style.strokeDasharray = `${tail} ${total - tail}`; line.style.strokeDashoffset = tail - d;
    for (const q of dots) { const on = still || (d >= q.s && ((d - q.s) % total) < tail); if (on !== q.on) { q.on = on; q.e.classList.toggle('on', on); } }
  }
  // Fireworks for the New Year: a rocket climbs, opens into a ring of sparks, and they fall and fade
  const fire = $('canvas', box), pen = fire?.getContext('2d'); let sparks = [], wait = .2;
  function burn(dt) {
    const w = box.clientWidth, h = box.clientHeight, C = GREET.studs;
    pen.clearRect(0, 0, w, h);
    if ((wait -= dt) < 0) { wait = .55 + Math.random() * .8; const up = h * (.45 + Math.random() * .25); sparks.push({ x: w * (.16 + Math.random() * .68), y: h * .9, vx: 0, vy: -up / .9, life: .9, c: C[Math.floor(Math.random() * C.length)], rocket: true }); }
    const next = [];
    for (const p of sparks) {
      p.life -= dt;
      if (!p.rocket) { p.vy += 70 * dt; const k = 1 - 1.5 * dt; p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      pen.globalAlpha = p.rocket ? .6 : Math.max(0, Math.min(1, p.life * 1.3)); pen.strokeStyle = p.c; pen.lineWidth = p.rocket ? 1.6 : 2.2; pen.lineCap = 'round';
      pen.beginPath(); const tail = p.rocket ? .12 : .16; pen.moveTo(p.x - p.vx * tail, p.y - p.vy * tail); pen.lineTo(p.x, p.y); pen.stroke();
      if (p.life > 0) next.push(p);
      else if (p.rocket) { const n = 44, r = Math.min(w, h) * (.24 + Math.random() * .2); for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = r * (.82 + Math.random() * .3) * (i % 3 ? 1 : .6); next.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 + Math.random() * .6, c: i % 3 ? p.c : '#fff' }); } }
    }
    sparks = next; pen.globalAlpha = 1;
  }
  function drive(t) {
    const dt = Math.min(.05, (t - (prev || t)) / 1000); prev = t;
    speed += (top - speed) * Math.min(1, dt * 1.1); d += speed * dt; put(t); if (fire) burn(dt);
    frame = requestAnimationFrame(drive);
  }

  // The song starts by itself where the browser allows it. Phones hold sound back until the first touch, so there the
  // first touch anywhere starts it. An iPhone on silent stays silent.
  let heard = false, before = false;
  const sing = () => sfx.tune(key, () => { heard = true; });
  ['pointerdown', 'keydown'].forEach(n => box.addEventListener(n, () => { before = heard; }, true));
  const away = () => { if (document.hidden) sfx.tune(); else if (box.open) sing(); };
  document.addEventListener('visibilitychange', away);

  function shut() {
    if (!box.classList.contains('on')) return;
    // If this very press is what allowed the sound, let a little of the song play on over the page
    setTimeout(() => { document.removeEventListener('visibilitychange', away); sfx.tune(); }, before ? 0 : 9000);
    box.classList.remove('on'); box.classList.add('off');   // the road shrinks back behind the message, then everything fades
    setTimeout(() => { cancelAnimationFrame(frame); see.disconnect(); box.close(); box.remove(); }, still ? 0 : 1250);
  }
  const see = new ResizeObserver(lay);
  box.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  box.addEventListener('click', e => {
    // Buttons can redraw their own label first, so look at the press's path, not at where its target is now
    const on = q => e.composedPath().some(n => n.matches?.(q));
    if (on('.greet-car')) {
      sfx('wrong');   // the polite double honk
      if (!still) $('span', car).animate({ scale: ['1 1', '1.16 .84', '.9 1.14', '1 1'], translate: ['0 0', '0 6%', '0 -34%', '0 0'] }, { duration: 760, easing: 'cubic-bezier(.3,.6,.3,1)' });
    } else if (on('.btn.sun') || (!on('.greet-card') && (before || !sfx.on()))) shut();
  });
  // The page behind stays where it is
  ['wheel', 'touchmove'].forEach(n => box.addEventListener(n, e => { if (!e.target.closest('.greet-card')) e.preventDefault(); }, { passive: false }));

  function show() {
    if ($('dialog[open]')) return;
    box.showModal(); lay(); see.observe(box);
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('on')));
    sing();
    if (!still) setTimeout(() => { frame = requestAnimationFrame(drive); }, 1000);
  }
  // Only the car's picture has to be ready; the rest of the page can keep loading behind
  Promise.race([$('img', car).decode().catch(() => {}), new Promise(r => setTimeout(r, 2500))]).then(() => setTimeout(show, 450));
})();
