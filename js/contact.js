/* Contact page. Three lanes, one form: the chosen sign sets the questions, and the car drives under it.
   Nothing is sent from here. The finished message is copied, and the visitor sends it on Instagram. */
(() => {
  const LANES = {
    hubungi: { name: ['Pertanyaan', 'Question'], title: ['Apa yang boleh kami bantu?', 'How can we help?'], hint: ['Tulis soalan anda di sini', 'Write your question here'], ask: ['Topik', 'Topic'],
      picks: [['circle-help', 'Soalan umum', 'General question'], ['users', 'Kerjasama', 'Partnership'], ['ellipsis', 'Lain-lain', 'Something else']] },
    lapor: { name: ['Laporan', 'Report'], title: ['Apa masalahnya?', 'What went wrong?'], hint: ['Apa yang berlaku, dan di mana?', 'What happened, and where?'], ask: ['Masalah pada', 'The problem is with'],
      picks: [['route', 'Laluan atau peta', 'Route or map'], ['smartphone', 'Aplikasi', 'App'], ['globe', 'Laman web', 'Website']] },
    pendapat: { name: ['Maklum balas', 'Feedback'], title: ['Bagaimanakah pengalaman anda?', 'How was your experience?'], hint: ['Apa yang anda suka? Apa yang boleh kami baiki?', 'What do you like? What can we improve?'], ask: ['Penilaian anda', 'Your rating'] }
  };
  const KEYS = Object.keys(LANES), form = $('#askF'), box = $('#askPick'), msg = $('#askM'), err = $('#askE'), done = $('#askD'), lanes = $('.lanes');
  const kept = {}; let lane = 'hubungi';                                // the choice made in each lane survives a change of lane or language

  function draw() {
    const l = LANES[lane], at = kept[lane] ?? (l.picks ? 0 : -1);
    $('#askT').textContent = L(l.title); msg.placeholder = L(l.hint); $('#askS').hidden = lane !== 'lapor';
    box.className = l.picks ? 'seg' : 'stars'; box.pill = null;
    box.setAttribute('aria-label', L(l.ask));
    box.innerHTML = (l.picks
      ? l.picks.map((p, i) => `<label><input type="radio" name="pick" value="${i}"${i === at ? ' checked' : ''}><span>${ico(p[0])}${L([p[1], p[2]])}</span></label>`).join('')
      : [1, 2, 3, 4, 5].map(n => `<label class="${n <= at ? 'on' : ''}"><input type="radio" name="pick" value="${n}"${n === at ? ' checked' : ''} aria-label="${L(['{0} daripada 5 bintang', '{0} out of 5 stars'], n)}">${ico('star')}</label>`).join(''));
    if (l.picks) requestAnimationFrame(() => slidePill(box));
    err.textContent = ''; msg.removeAttribute('aria-invalid');
  }
  function go(to, move) {
    if (!LANES[to] || (to === lane && !move)) return;
    lane = to; lanes.style.setProperty('--l', KEYS.indexOf(to));
    $$('.lane-sign').forEach(b => b.setAttribute('aria-pressed', b.dataset.lane === to));
    back(); draw(); markMenu($(`#menu a[href="#${to}"]`));
    if (move && !calm.matches) {
      form.animate({ opacity: [0, 1], translate: ['0 18px', '0 0'] }, { duration: 800, easing: window.SPRING || 'ease-out' });
      const car = $('.lane-car img'); car.animate({ rotate: ['0deg', '-3deg', '1.4deg', '0deg'] }, { duration: 1000, easing: 'ease-in-out' });
    }
  }
  const back = () => { done.hidden = true; form.hidden = false; };
  lanes.onclick = e => { const b = e.target.closest('.lane-sign'); if (!b || b.dataset.lane === lane) return; go(b.dataset.lane, true); history.replaceState(null, '', '#' + lane); };
  box.onchange = e => {
    kept[lane] = +e.target.value; err.textContent = '';
    if (LANES[lane].picks) slidePill(box); else $$('label', box).forEach((x, i) => x.classList.toggle('on', i < kept[lane]));
  };
  msg.oninput = () => { if (msg.hasAttribute('aria-invalid')) { msg.removeAttribute('aria-invalid'); err.textContent = ''; } };

  const text = () => {
    const l = LANES[lane], n = kept[lane] ?? 0, p = l.picks?.[n];
    return `TuJu, ${L(l.name)}: ${p ? L([p[1], p[2]]) : n + '/5'}${msg.value.trim() ? '\n\n' + msg.value.trim() : ''}`;
  };
  const put = async t => {
    try { await navigator.clipboard.writeText(t); return true; }
    catch {
      const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select();
      const ok = document.execCommand('copy'); a.remove(); return ok;
    }
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const rate = !LANES[lane].picks, bad = rate ? !kept[lane] : !msg.value.trim();
    if (bad) {
      err.innerHTML = `<span>${L(rate ? ['Pilih bintang dahulu.', 'Choose your stars first.'] : ['Tulis mesej anda dahulu.', 'Write your message first.'])}</span>`;
      if (rate) $('input', box).focus(); else { msg.setAttribute('aria-invalid', true); msg.focus(); }
      sfx('error'); if (!calm.matches) err.animate({ translate: ['0', '-9px', '7px', '-4px', '0'] }, { duration: 420 });
      return;
    }
    const t = text(), ok = await put(t); $('#askP').textContent = t;
    done.copied = ok; $('#askDT').textContent = title();
    form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); sfx('post');
    // once the phone keyboard has gone, bring the whole answer into view, clear of the menu
    setTimeout(() => { const r = done.getBoundingClientRect(); if (r.top < 110 || r.bottom > innerHeight) done.scrollIntoView({ block: 'start', behavior: calm.matches ? 'instant' : 'smooth' }); }, 380);
    if (!calm.matches) {
      done.animate({ opacity: [0, 1], scale: [.94, 1] }, { duration: 900, easing: window.SPRING || 'ease-out' });
      const r = $('.ask-tick').getBoundingClientRect(); window.sparks?.(r.left + r.width / 2, r.top + r.height / 2);
    }
  };
  const title = () => L(done.copied ? ['Mesej anda sudah disalin', 'Your message is copied'] : ['Mesej anda sudah sedia', 'Your message is ready']);
  $('#askC').onclick = () => copy($('#askP').textContent, L(['Mesej disalin', 'Message copied']));
  $('.ask-act a').addEventListener('click', () => { put($('#askP').textContent); });   // still on the clipboard if something else was copied since
  $('#askB').onclick = () => { back(); msg.focus(); };

  const mark = () => markMenu($(`#menu a[href="#${lane}"]`));
  const place = () => { slidePill(langList); if (box.matches('.seg')) slidePill(box); };
  langList.addEventListener('click', () => requestAnimationFrame(place)); new ResizeObserver(place).observe(box); new ResizeObserver(() => slidePill(langList)).observe(langList);
  addEventListener('resize', mark); document.fonts.ready.then(() => { mark(); place(); });
  redraw.push(mark, draw, () => { if (!done.hidden) { $('#askP').textContent = text(); $('#askDT').textContent = title(); } });
  addEventListener('hashchange', () => go(location.hash.slice(1), true));
  go(location.hash.slice(1));
  setLang(lang);
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('go')));
})();
