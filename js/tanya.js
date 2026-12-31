/* Tanya TuJu: the button in the corner and its window. The answers come from js/otak.js; nothing leaves the browser.
   The conversation stays in this tab (sessionStorage), so it survives a change of page and ends with the tab. */
(() => {
  const O = window.OTAK, KEY = 'tuju-tanya', touch = matchMedia('(hover:none)'), small = matchMedia('(max-width:600px)');
  const T = {
    name: ['Tanya TuJu', 'Ask TuJu', '问问 TuJu', 'TuJu-விடம் கேளுங்கள்'], note: ['Jawapan automatik. Mesej anda tidak dihantar keluar.', 'Automatic answers. Your messages aren’t sent anywhere.', '自动回答。您的信息不会发送到任何地方。', 'தானியங்கி பதில்கள். உங்கள் செய்திகள் எங்கும் அனுப்பப்படாது.'],
    hi: ['Hai! Tanya apa-apa tentang TuJu. Bahasa pasar pun boleh.', 'Hi! Ask me anything about TuJu, any way you like.', '您好！欢迎询问任何关于 TuJu 的问题，怎么说都可以。', 'வணக்கம்! TuJu பற்றி எதையும், உங்களுக்குப் பிடித்த விதத்தில் கேளுங்கள்.'],
    hint: ['Tulis soalan anda', 'Type your question', '输入您的问题', 'உங்கள் கேள்வியை எழுதுங்கள்'], send: ['Hantar', 'Send', '发送', 'அனுப்பு'], close: ['Tutup', 'Close', '关闭', 'மூடு'], clear: ['Mula semula', 'Start again', '重新开始', 'மீண்டும் தொடங்கு'], you: ['Anda: ', 'You: ', '您：', 'நீங்கள்: '], bot: ['TuJu: ', 'TuJu: ', 'TuJu：', 'TuJu: ']
  }, AT = { ms: 0, en: 1, zh: 2, ta: 3 }, t = k => T[k][AT[lang]];
  let log = [], busy = 0;
  try { log = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter(m => typeof m.q === 'string' || (Array.isArray(m.ids) && m.ids.every(O.has) && m.lang in AT)).slice(-40); } catch {}
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(log.slice(-40))); } catch {} };

  const fab = document.createElement('button'); fab.type = 'button'; fab.className = 'btn tanya-fab'; fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'tanya');
  const box = document.createElement('dialog'); box.id = 'tanya'; box.className = 'tanya'; box.setAttribute('aria-labelledby', 'tanyaT');
  box.innerHTML = `<header><img src="img/car.webp" alt="" width="44" height="44"><div><h2 id="tanyaT" tabindex="-1"></h2><p></p></div><button type="button" class="tanya-x" data-clear>${ico('repeat')}</button><button type="button" class="tanya-x" data-close><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></header>
    <div class="tanya-log" role="log" tabindex="0"></div><form><input type="text" maxlength="300" autocomplete="off" enterkeyhint="send"><button class="btn" type="submit">${ico('send')}</button></form>`;
  document.body.append(fab, box);
  const list = $('.tanya-log', box), form = $('form', box), inp = $('input', form);

  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const pop = e => { if (!calm.matches) e.animate({ opacity: [0, 1], translate: ['0 10px', '0 0'], scale: [.96, 1] }, { duration: 420, easing: window.SPRING || 'ease-out' }); };
  const row = (who, ...parts) => { const r = mk('div', 'tm ' + who); r.append(mk('span', 'vh', t(who === 'me' ? 'you' : 'bot')), ...parts); list.append(r); return r; };
  const tag = l => LANGS[l].tag;
  function offers(ids, l) {
    const w = mk('div', 'tanya-ask'); w.lang = tag(l);
    ids.forEach(id => { const b = mk('button', '', O.ask(id, l)); b.type = 'button'; b.onclick = () => ask(b.textContent, { ids: [id], lang: l }); w.append(b); });
    return w;
  }
  function answer(m) {
    const ids = m.ids.length ? m.ids : [null], parts = ids.map(id => { const p = mk('p', '', O.say(id, m.lang)); p.lang = tag(m.lang); return p; });
    const go = [...new Map(ids.flatMap(id => O.links(id, m.lang)).map(x => [x.k, x])).values()].slice(0, 3);
    if (go.length) { const w = mk('div', 'tanya-go'); go.forEach(x => { const a = mk('a', '', x.text); a.href = x.href; a.lang = tag(m.lang); if (x.href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; } w.append(a); }); parts.push(w); }
    return row('bot', ...parts);
  }
  const lastBot = () => log.findLast?.(m => m.ids) || [...log].reverse().find(m => m.ids);
  function more() { // only the newest answer offers questions
    $$('.tanya-ask', list).forEach(e => e.remove());
    const m = lastBot(), asked = new Set(log.flatMap(x => x.ids || []));
    const ids = m ? [...new Set((m.ids.length ? m.ids : [null]).flatMap(O.next))].filter(id => !asked.has(id) && !m.ids.some(x => O.links(x, m.lang).some(k => k.text === O.ask(id, m.lang)))).slice(0, 3) : ['what', 'download', 'try', 'lane', 'reward'];
    if (ids.length) list.append(offers(ids, m ? m.lang : lang));
  }
  const down = smooth => list.scrollTo({ top: list.scrollHeight, behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
  function draw() {
    fab.innerHTML = ico('message-circle') + `<span>${t('name')}</span>`; fab.setAttribute('aria-label', t('name'));
    $('h2', box).textContent = t('name'); $('header p', box).textContent = t('note'); inp.placeholder = t('hint'); inp.setAttribute('aria-label', t('hint'));
    const n = (s, k) => { const b = $(s, box); b.setAttribute('aria-label', t(k)); b.title = t(k); }; n('[data-close]', 'close'); n('[data-clear]', 'clear'); n('form .btn', 'send'); list.setAttribute('aria-label', t('name'));
    list.textContent = ''; row('bot', mk('p', '', t('hi')));
    log.forEach(m => m.ids ? answer(m) : row('me', mk('p', '', m.q))); more(); $('[data-clear]', box).hidden = !log.length; down();
  }
  // A question goes up, three dots show for a moment, then the answer. A new question waits for the last answer.
  function ask(q, known) {
    q = q.trim(); if (!q || busy) return; busy = 1;
    const b = lastBot(), r = known || O.reply(q, lang, b && b.ids.length ? { id: b.ids[0], lang: b.lang } : {});
    // Numbers that look like an identity card or bank card are never kept or shown
    const safe = q.replace(/\d(?:[\s-]?\d){9,}/g, '••••');
    log.push({ q: safe }); $$('.tanya-ask', list).forEach(e => e.remove()); pop(row('me', mk('p', '', safe))); inp.value = ''; sfx('pick'); $('[data-clear]', box).hidden = false;
    const wait = mk('div', 'tm bot dots'); wait.setAttribute('aria-hidden', 'true'); wait.innerHTML = '<p><i></i><i></i><i></i></p>'; list.append(wait); down(true);
    setTimeout(() => {
      busy = 0; wait.remove(); if (!log.length) return;
      log.push({ ids: r.ids, lang: r.lang }); keep(); const e = answer(log.at(-1)); pop(e); more(); sfx('tick', .4);
      // An answer too long for the window is read from its first line
      const y = e.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop - 18;
      list.scrollHeight - y > list.clientHeight ? list.scrollTo({ top: y, behavior: calm.matches ? 'instant' : 'smooth' }) : down(true);
    }, calm.matches ? 60 : 480);
  }
  form.onsubmit = e => { e.preventDefault(); ask(inp.value); if (!touch.matches) inp.focus(); };

  /* open and close: the window grows out of its button, and can turn back half-way */
  let move = null;
  function show(on) {
    if (on === box.classList.contains('on')) return;
    openMenu(false); openLang(false);
    box.classList.toggle('on', on); fab.classList.toggle('off', on); fab.setAttribute('aria-expanded', on); sfx(on ? 'open' : 'close');
    if (on) { if (!box.open) box.show(); fit(); down(); if (!touch.matches) inp.focus({ preventScroll: true }); else $('h2', box).focus({ preventScroll: true }); }
    const now = getComputedStyle(box), from = { opacity: move ? now.opacity : on ? 0 : 1, scale: move ? now.scale : on ? .86 : 1, translate: move ? now.translate : on ? '0 24px' : '0 0' };
    move?.cancel();
    const end = () => { move = null; if (!on) { box.close(); if (!document.activeElement || document.activeElement === document.body) fab.focus({ preventScroll: true }); } };
    if (calm.matches) return end();
    const a = move = box.animate([from, on ? { opacity: 1, scale: 1, translate: '0 0' } : { opacity: 0, scale: .9, translate: '0 16px' }], { duration: on ? 420 : 200, easing: on ? 'cubic-bezier(.22,1,.36,1)' : 'ease-in', fill: 'forwards' });
    const done = () => { if (move === a) { end(); a.cancel(); } };
    a.onfinish = done; setTimeout(done, on ? 600 : 300);   // closes even where the browser has paused animations
  }
  fab.onclick = () => show(true);
  $('[data-close]', box).onclick = () => show(false);
  $('[data-clear]', box).onclick = () => { log = []; keep(); draw(); if (!touch.matches) inp.focus(); sfx('tap'); };
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); show(false); } });
  list.addEventListener('click', e => { const a = e.target.closest('.tanya-go a'); if (a && small.matches && !a.target) show(false); });
  document.addEventListener('click', e => { if (e.target.closest('[data-tanya]')) { e.preventDefault(); show(true); } });

  // On a phone the window stays above the keyboard
  const vv = window.visualViewport;
  function fit() { if (!vv || !box.open) return; const k = small.matches ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; box.style.setProperty('--kb', k + 'px'); box.style.setProperty('--vh', vv.height + 'px'); if (k > 80) down(); }
  vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);

  // The button steps aside for whatever needs its corner: the driving panels and the app on the Try TuJu page
  const seen = new Set(), room = () => fab.classList.toggle('away', innerWidth < 1290 && seen.size > 0);
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); room(); }, { rootMargin: '-88% 0px 0px 0px' });
  $$('.dash,.trip-dash,#tel').forEach(e => io.observe(e)); addEventListener('resize', room);

  redraw.push(draw); draw();
  if (location.hash === '#tanya') show(true);   // last: the window needs everything above
})();
